"""벤치마크 실행 인프라.

- 벤치 설정 읽기: 루트 .env의 BENCH_* 값(없으면 로컬 전용 기본값)
- docker compose `bench` 프로필 제어: db-bench(MySQL), backend-bench(Spring Boot)
- 실험 DB 초기화 및 실행 조율: 벤치 전용 스키마를 재생성하고 MySQL 잠금으로 실행을 조율
- 백엔드 준비 대기, root 계정 DB 연결

벤치 전용 서비스만 다루며 개발 DB(db, carbon_bridge)는 건드리지 않는다.
"""
from __future__ import annotations

import os
import subprocess
import time
from contextlib import contextmanager
from dataclasses import dataclass
from pathlib import Path

import pymysql
import requests

REPO_ROOT = Path(__file__).resolve().parents[2]
BENCH_DIR = REPO_ROOT / "benchmarks"

DB_SERVICE = "db-bench"
APP_SERVICE = "backend-bench"
ADMIN_BENCH_DATABASE = "carbon_bridge_bench"
CONSENT_BENCH_DATABASE = "carbon_bridge_concurrency_bench"
EXPERIMENT_LOCK = "carbon_bridge_bench_experiment"


def _read_dotenv(path: Path) -> dict[str, str]:
    """루트 .env를 KEY=VALUE 형식으로 읽는다(따옴표 제거)."""
    values: dict[str, str] = {}
    if not path.exists():
        return values
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in "'\"":
            value = value[1:-1]
        values[key.strip()] = value
    return values


@dataclass(frozen=True)
class BenchSettings:
    """벤치 DB·백엔드 접속 정보. 비밀번호는 결과 파일에 쓰지 않도록 secrets()로 따로 넘긴다."""
    db_name: str
    db_host: str
    db_port: int
    root_password: str
    app_user: str
    app_password: str
    backend_url: str
    java_opts: str
    dev_db_port: int

    @classmethod
    def load(cls) -> "BenchSettings":
        env = _read_dotenv(REPO_ROOT / ".env")
        env.update({k: v for k, v in os.environ.items() if k.startswith(("BENCH_", "DB_HOST_PORT"))})
        settings = cls(
            db_name=ADMIN_BENCH_DATABASE,
            db_host="127.0.0.1",
            db_port=int(env.get("BENCH_DB_HOST_PORT", "3308")),
            root_password=env.get("BENCH_DB_ROOT_PASSWORD", "bench-root-local-only"),
            app_user=env.get("BENCH_DB_APP_USERNAME", "cb_bench_app"),
            app_password=env.get("BENCH_DB_APP_PASSWORD", "bench-app-local-only"),
            backend_url=f"http://127.0.0.1:{env.get('BENCH_BACKEND_HOST_PORT', '8081')}",
            java_opts=env.get("BENCH_JAVA_OPTS", "-Xms512m -Xmx512m"),
            dev_db_port=int(env.get("DB_HOST_PORT", "3307")),
        )
        # 안전장치: 개발 DB를 벤치 대상으로 잘못 지정하면 바로 중단한다.
        if settings.db_port == settings.dev_db_port:
            raise SystemExit("BENCH_DB_HOST_PORT must differ from the dev DB_HOST_PORT")
        return settings

    def secrets(self) -> list[str]:
        return [self.root_password, self.app_password]


def compose(*args: str, capture: bool = False, check: bool = True) -> str:
    """`docker compose --profile bench ...`를 프로젝트 루트에서 실행한다."""
    cmd = ["docker", "compose", "--profile", "bench", *args]
    result = subprocess.run(
        cmd, cwd=REPO_ROOT, check=False, text=True, encoding="utf-8", errors="replace",
        stdout=subprocess.PIPE if capture else None,
        stderr=subprocess.STDOUT if capture else None,
    )
    if check and result.returncode != 0:
        raise RuntimeError(f"command failed ({result.returncode}): {' '.join(cmd)}\n{result.stdout or ''}")
    return result.stdout or ""


def run_cmd(cmd: list[str]) -> str:
    """보조 명령(git, docker info 등)을 실행하고 실패하면 빈 문자열을 돌려준다."""
    try:
        result = subprocess.run(cmd, cwd=REPO_ROOT, check=False, text=True, encoding="utf-8",
                                errors="replace", stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        return result.stdout.strip() if result.returncode == 0 else ""
    except FileNotFoundError:
        return ""


def root_connection(settings: BenchSettings, database: str | None = None) -> pymysql.Connection:
    """측정용 root 연결. 앱 계정(cb_bench_app)과 분리되어 SQL 집계에 섞이지 않는다."""
    return pymysql.connect(
        host=settings.db_host, port=settings.db_port, user="root",
        password=settings.root_password, database=database,
        autocommit=True, charset="utf8mb4", connect_timeout=5,
    )


def start_db(settings: BenchSettings, timeout: float = 180) -> None:
    """db-bench를 띄우고 접속될 때까지 기다린다."""
    compose("up", "-d", "--no-recreate", DB_SERVICE)
    published = compose("port", DB_SERVICE, "3306", capture=True).strip()
    if published != f"{settings.db_host}:{settings.db_port}":
        raise RuntimeError("db-bench does not publish the configured loopback port")
    deadline = time.monotonic() + timeout
    while True:
        try:
            root_connection(settings).close()
            return
        except pymysql.MySQLError:
            if time.monotonic() > deadline:
                raise RuntimeError("db-bench did not become ready")
            time.sleep(2)


def build_backend() -> None:
    """현재 작업 트리 코드로 backend-bench 이미지를 빌드한다(개선 전/후 코드 반영)."""
    compose("build", APP_SERVICE)


@contextmanager
def experiment_lock(settings: BenchSettings):
    """Keep a dedicated MySQL session open for the full experiment."""
    with root_connection(settings) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT GET_LOCK(%s, 0), CONNECTION_ID()", (EXPERIMENT_LOCK,))
            acquired, owner = cur.fetchone()
            if acquired != 1:
                raise RuntimeError("Another Carbon Bridge experiment is using db-bench")
        yield owner


def reset_schema(settings: BenchSettings, database: str) -> None:
    """Reset only a disposable experiment schema and grant its app account access."""
    if database not in {ADMIN_BENCH_DATABASE, CONSENT_BENCH_DATABASE}:
        raise ValueError("Only the designated benchmark schemas can be reset")
    if settings.db_host != "127.0.0.1" or settings.db_port == settings.dev_db_port:
        raise ValueError("The benchmark database must use its dedicated loopback port")

    with root_connection(settings) as conn:
        with conn.cursor() as cur:
            cur.execute(f"DROP DATABASE IF EXISTS `{database}`")
            cur.execute(f"CREATE DATABASE `{database}`")
            cur.execute(f"GRANT ALL PRIVILEGES ON `{database}`.* TO %s@'%%'", (settings.app_user,))


def reset_database(settings: BenchSettings) -> None:
    """벤치 백엔드 중지 → 벤치 스키마 삭제·재생성 → 백엔드 시작(Flyway가 마이그레이션 적용)."""
    compose("stop", APP_SERVICE)
    reset_schema(settings, settings.db_name)
    compose("up", "-d", "--no-build", APP_SERVICE)


def wait_backend(settings: BenchSettings, timeout: float = 240) -> None:
    """/api/auth/csrf가 200을 줄 때까지 기다린다. 실패하면 백엔드 로그 일부를 함께 보여준다."""
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        try:
            if requests.get(f"{settings.backend_url}/api/auth/csrf", timeout=3).status_code == 200:
                return
        except requests.RequestException:
            pass
        time.sleep(2)
    logs = compose("logs", "--tail", "80", APP_SERVICE, capture=True, check=False)
    raise RuntimeError(f"backend-bench did not become ready\n{logs}")
