"""측정 로직.

세 가지 측정을 서로 분리해서 실행한다.
1. SQL 수 측정: Performance Schema events_statements_history_long에서 앱 계정이 실행한 문장만 집계
2. 응답시간 측정: statement history 수집을 끈 상태에서 워밍업 후 순차 요청
3. 실행 계획: 실제로 실행된 SELECT마다 EXPLAIN ANALYZE

SQL 이력 수집과 실행 계획 분석이 응답시간 수치에 영향을 주지 않도록 하기 위함이다.
관리자 로그인 세션(AdminSession)도 여기서 만든다.
"""
from __future__ import annotations

import math
import re
import statistics
import time
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from typing import Callable

import pymysql
import requests

HISTORY_LONG = "events_statements_history_long"


# ---------------------------------------------------------------- HTTP 세션

class AdminSession:
    """일반 로그인 API(세션 + CSRF)로 벤치 관리자 계정에 로그인한다. 인증 정책은 바꾸지 않는다.
    로그인 요청은 측정 대상이 아니며, 이후 같은 keep-alive 세션으로 API를 호출한다."""

    def __init__(self, base_url: str, login_id: str, password: str, timeout: float):
        self.base_url = base_url
        self.timeout = timeout
        self.http = requests.Session()
        csrf = self.http.get(f"{base_url}/api/auth/csrf", timeout=timeout)
        csrf.raise_for_status()
        token = csrf.json()
        response = self.http.post(
            f"{base_url}/api/auth/login",
            json={"email": login_id, "password": password},
            headers={token["headerName"]: token["token"]},
            timeout=timeout,
        )
        if response.status_code != 200 or response.json().get("role") != "ADMIN":
            raise RuntimeError(f"admin login failed: HTTP {response.status_code}")

    def get(self, path: str) -> requests.Response:
        return self.http.get(f"{self.base_url}{path}", timeout=self.timeout)


# ---------------------------------------------------------------- Performance Schema

def set_history_long(conn: pymysql.Connection, enabled: bool) -> None:
    """문장 이력 수집(history_long) 켜기/끄기. SQL 수 측정 때만 켠다."""
    with conn.cursor() as cur:
        cur.execute(
            "UPDATE performance_schema.setup_consumers SET ENABLED = %s WHERE NAME = %s",
            ("YES" if enabled else "NO", HISTORY_LONG),
        )


def truncate_history(conn: pymysql.Connection) -> None:
    """요청 직전에 이력을 비워 그 요청에서 실행된 문장만 남게 한다."""
    with conn.cursor() as cur:
        cur.execute(f"TRUNCATE TABLE performance_schema.{HISTORY_LONG}")


def fetch_app_statements(conn: pymysql.Connection, app_user: str) -> list[dict]:
    """앱 DB 계정이 실행한 문장만 가져온다. 측정 스크립트는 root를 쓰므로 자동으로 제외된다."""
    with conn.cursor(pymysql.cursors.DictCursor) as cur:
        cur.execute(
            f"""
            SELECT e.THREAD_ID AS thread_id, e.EVENT_ID AS event_id, e.EVENT_NAME AS event_name,
                   e.SQL_TEXT AS sql_text, e.DIGEST AS digest, e.DIGEST_TEXT AS digest_text,
                   e.CURRENT_SCHEMA AS current_schema
            FROM performance_schema.{HISTORY_LONG} e
            JOIN performance_schema.threads t ON t.THREAD_ID = e.THREAD_ID
            WHERE t.PROCESSLIST_USER = %s
            ORDER BY e.THREAD_ID, e.EVENT_ID
            """,
            (app_user,),
        )
        return list(cur.fetchall())


def schema_tables(conn: pymysql.Connection, db_name: str) -> list[str]:
    """벤치 스키마의 테이블 목록(대상 외 앱 테이블 판별용)."""
    with conn.cursor() as cur:
        cur.execute("SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = %s", (db_name,))
        return [row[0] for row in cur.fetchall()]


def _table_pattern(table: str) -> re.Pattern:
    return re.compile(rf"(?<![\w$])`?{re.escape(table)}`?(?![\w$])", re.IGNORECASE)


_FROM_TABLE = re.compile(r"\bfrom\s+`?(\w+)`?", re.IGNORECASE)


@dataclass
class Classifier:
    """실행된 문장을 목록 처리 SQL / 기타 데이터 SQL / 제어 문장 / 프로토콜로 분류한다."""
    target_tables: list[str]
    other_tables: list[str]
    _target: dict = field(init=False)
    _other: dict = field(init=False)

    def __post_init__(self):
        self._target = {t: _table_pattern(t) for t in self.target_tables}
        self._other = {t: _table_pattern(t) for t in self.other_tables if t not in self.target_tables}

    def classify(self, stmt: dict) -> tuple[str, str]:
        """(분류, 주 테이블)을 돌려준다.

        분류:
          target     - 시나리오 대상 테이블을 쓰는 SQL (목록 처리에 직접 쓰인 SQL)
          other_data - 그 밖의 앱 테이블 SQL (예: 지연 로딩된 사용자 조회)
          control    - 드라이버·트랜잭션 관리자가 보내는 SET / COMMIT / SELECT @@... 등
          protocol   - SQL이 아닌 명령(ping 등). SQL 수에 넣지 않는다.
        """
        if not (stmt["event_name"] or "").startswith("statement/sql/"):
            return "protocol", ""
        text = stmt["digest_text"] or stmt["sql_text"] or ""
        main = _FROM_TABLE.search(text)
        main_table = main.group(1).lower() if main else ""
        if any(p.search(text) for p in self._target.values()):
            return "target", main_table
        if any(p.search(text) for p in self._other.values()):
            return "other_data", main_table
        return "control", main_table


def summarize_statements(statements: list[dict], classifier: Classifier) -> dict:
    """분류별 개수, 대상 테이블별 개수, 쿼리 형태(digest)별 실행 횟수, 스레드별 개수를 집계한다."""
    categories = Counter()
    by_table = Counter()
    by_thread = Counter()
    digests: dict[str, dict] = {}
    for stmt in statements:
        category, table = classifier.classify(stmt)
        categories[category] += 1
        if category == "protocol":
            continue
        by_thread[stmt["thread_id"]] += 1
        if category == "target":
            by_table[table or "(unknown)"] += 1
        key = stmt["digest"] or stmt["digest_text"] or stmt["sql_text"]
        entry = digests.setdefault(key, {
            "digest": stmt["digest"], "category": category, "table": table,
            "digest_text": stmt["digest_text"], "sample_sql": stmt["sql_text"],
            "sample_schema": stmt["current_schema"], "count": 0,
        })
        entry["count"] += 1
    # 대상 SQL을 실행한 스레드가 요청 처리 스레드다. 다른 스레드의 문장은 백그라운드 작업으로 본다.
    request_threads = {s["thread_id"] for s in statements if classifier.classify(s)[0] == "target"}
    background = sum(c for t, c in by_thread.items() if t not in request_threads)
    sql_total = sum(v for k, v in categories.items() if k != "protocol")
    return {
        "api_total_sql": sql_total,
        "target_sql": categories["target"],
        "other_data_sql": categories["other_data"],
        "control_sql": categories["control"],
        "protocol_events": categories["protocol"],
        "target_sql_by_table": dict(sorted(by_table.items())),
        "request_threads": len(request_threads),
        "background_sql_on_other_threads": background,
        "digests": sorted(digests.values(), key=lambda d: (-d["count"], d["category"], d["table"])),
    }


def idle_background(conn, app_user: str, classifier: Classifier, seconds: float) -> dict:
    """요청 없이 일정 시간 기다리는 동안 앱이 스스로 실행한 문장 수(백그라운드 작업 확인)."""
    truncate_history(conn)
    time.sleep(seconds)
    summary = summarize_statements(fetch_app_statements(conn, app_user), classifier)
    return {
        "window_seconds": seconds,
        "sql_statements": summary["api_total_sql"],
        "protocol_events": summary["protocol_events"],
        "digests": [{k: d[k] for k in ("category", "digest_text", "count")} for d in summary["digests"]],
    }


def sql_count_pass(conn, session: AdminSession, path: str, app_user: str,
                   classifier: Classifier, requests_count: int) -> dict:
    """요청마다 이력을 비우고 API를 호출해 실행된 SQL을 센다. 요청 간 수가 다르면 stable=False."""
    runs = []
    for _ in range(requests_count):
        truncate_history(conn)
        response = session.get(path)
        response.content  # 응답 본문까지 모두 받은 뒤 집계
        time.sleep(0.3)  # 응답 직후 실행되는 문장(COMMIT, 연결 설정 복구)까지 기록되도록 대기
        if response.status_code != 200:
            raise RuntimeError(f"SQL count request failed: HTTP {response.status_code}")
        runs.append(summarize_statements(fetch_app_statements(conn, app_user), classifier))
    keys = ("api_total_sql", "target_sql", "other_data_sql", "control_sql")
    stable = all(all(r[k] == runs[0][k] for k in keys) for r in runs)
    first = runs[0]
    return {
        "requests": [{k: r[k] for k in (*keys, "protocol_events", "target_sql_by_table",
                                        "request_threads", "background_sql_on_other_threads")}
                     for r in runs],
        "stable": stable,
        **{k: first[k] for k in keys},
        "target_sql_by_table": first["target_sql_by_table"],
        "digests": first["digests"],
    }


# ---------------------------------------------------------------- 응답시간

def percentile(values: list[float], pct: float) -> float:
    """nearest-rank 방식 백분위수(p95 등)."""
    ordered = sorted(values)
    rank = max(1, math.ceil(pct / 100 * len(ordered)))
    return ordered[rank - 1]


def timing_pass(session: AdminSession, path: str, warmup: int, iterations: int,
                validate: Callable[[requests.Response], str | None]) -> tuple[dict, list[dict]]:
    """워밍업 후 순차로 요청해 응답시간을 잰다.
    상태 코드가 200이 아니거나 응답이 검증 결과와 다르면 실패로 기록하고 통계에서 뺀다.
    (통계 요약, 요청별 원본 기록)을 돌려준다."""
    for _ in range(warmup):
        session.get(path).content
    samples = []
    for i in range(1, iterations + 1):
        start = time.perf_counter()
        try:
            response = session.get(path)
            body = response.content
            elapsed_ms = (time.perf_counter() - start) * 1000
            error = None if response.status_code == 200 else f"HTTP {response.status_code}"
            if error is None:
                error = validate(response)
            size = len(body)
        except requests.RequestException as exc:
            elapsed_ms, error, size = (time.perf_counter() - start) * 1000, type(exc).__name__, 0
        samples.append({"iteration": i, "elapsed_ms": round(elapsed_ms, 3), "ok": error is None,
                        "error": error or "", "response_bytes": size})
    ok = [s["elapsed_ms"] for s in samples if s["ok"]]
    stats = {"warmup": warmup, "iterations": iterations, "ok": len(ok), "failed": iterations - len(ok)}
    if ok:
        stats.update({
            "median_ms": round(statistics.median(ok), 3),
            "mean_ms": round(statistics.fmean(ok), 3),
            "p95_ms": round(percentile(ok, 95), 3),
            "max_ms": round(max(ok), 3),
            "min_ms": round(min(ok), 3),
            "stdev_ms": round(statistics.stdev(ok), 3) if len(ok) > 1 else 0.0,
            "percentile_method": "nearest-rank",
        })
    return stats, samples


# ---------------------------------------------------------------- 실행 계획

def explain_pass(conn, db_name: str, digests: list[dict]) -> list[dict]:
    """API가 실행한 SELECT 형태마다 실제 SQL 한 건으로 EXPLAIN ANALYZE를 실행한다."""
    plans = []
    with conn.cursor() as cur:
        cur.execute(f"USE `{db_name}`")
        for d in digests:
            sql = (d["sample_sql"] or "").strip()
            if d["category"] not in ("target", "other_data") or not sql.lower().startswith("select"):
                continue
            entry = {k: d[k] for k in ("digest", "category", "table", "count")}
            entry["sample_sql"] = sql
            try:
                cur.execute("EXPLAIN ANALYZE " + sql)  # 첫 실행은 버퍼 풀 워밍업용으로 버림
                cur.fetchall()
                cur.execute("EXPLAIN ANALYZE " + sql)
                entry["plan"] = "\n".join(row[0] for row in cur.fetchall())
            except pymysql.MySQLError as exc:
                entry["plan"] = ""
                entry["error"] = str(exc)
            plans.append(entry)
    return plans
