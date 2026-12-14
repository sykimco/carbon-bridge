"""실험 환경 기록.

결과를 재현하고 개선 전/후 조건이 같은지 확인할 수 있도록 다음 정보를 모은다.
- Git: 커밋 SHA, 브랜치, dirty 여부와 변경된 경로(내용은 저장하지 않음)
- 호스트: OS, CPU, 논리 코어 수, RAM, Python 버전
- Docker: 서버 버전, Docker에 할당된 CPU·메모리
- Java: 버전, JVM 옵션, 최대 힙, Spring Boot 버전, 프로필
- MySQL: 버전과 주요 설정(버퍼 풀, 격리 수준, Performance Schema 설정 등)
"""
from __future__ import annotations

import ctypes
import os
import platform
import re
import sys

from .infra import APP_SERVICE, REPO_ROOT, BenchSettings, compose, run_cmd

MYSQL_VARIABLES = (
    "version", "version_comment", "innodb_buffer_pool_size", "innodb_flush_log_at_trx_commit",
    "innodb_log_buffer_size", "max_connections", "transaction_isolation", "sql_mode",
    "character_set_server", "collation_server", "performance_schema",
    "performance_schema_events_statements_history_long_size", "performance_schema_max_sql_text_length",
)


def git_info() -> dict:
    """현재 커밋과 커밋되지 않은 변경 여부."""
    status = run_cmd(["git", "status", "--porcelain"])
    changed = [line[3:] for line in status.splitlines() if line.strip()]
    return {
        "commit_sha": run_cmd(["git", "rev-parse", "HEAD"]),
        "branch": run_cmd(["git", "rev-parse", "--abbrev-ref", "HEAD"]),
        "dirty": bool(changed),
        "changed_paths": changed,  # 경로만 기록, 파일 내용은 저장하지 않음
    }


def _total_ram_bytes() -> int | None:
    """호스트 전체 RAM(바이트). Windows는 Win32 API, 그 외는 sysconf로 구한다."""
    try:
        if sys.platform == "win32":
            class MemoryStatus(ctypes.Structure):
                _fields_ = [("dwLength", ctypes.c_ulong), ("dwMemoryLoad", ctypes.c_ulong),
                            ("ullTotalPhys", ctypes.c_ulonglong), ("ullAvailPhys", ctypes.c_ulonglong),
                            ("ullTotalPageFile", ctypes.c_ulonglong), ("ullAvailPageFile", ctypes.c_ulonglong),
                            ("ullTotalVirtual", ctypes.c_ulonglong), ("ullAvailVirtual", ctypes.c_ulonglong),
                            ("sullAvailExtendedVirtual", ctypes.c_ulonglong)]
            status = MemoryStatus()
            status.dwLength = ctypes.sizeof(MemoryStatus)
            ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(status))
            return int(status.ullTotalPhys)
        return os.sysconf("SC_PAGE_SIZE") * os.sysconf("SC_PHYS_PAGES")
    except (AttributeError, OSError, ValueError):
        return None


def host_info() -> dict:
    """벤치를 실행한 호스트 정보."""
    return {
        "os": platform.platform(),
        "cpu": platform.processor() or platform.machine(),
        "logical_cpus": os.cpu_count(),
        "ram_bytes": _total_ram_bytes(),
        "python": platform.python_version(),
    }


def docker_info() -> dict:
    """Docker 엔진에 할당된 CPU·메모리(컨테이너가 실제로 쓸 수 있는 자원)."""
    raw = run_cmd(["docker", "info", "--format", "{{.ServerVersion}}|{{.NCPU}}|{{.MemTotal}}|{{.OperatingSystem}}"])
    parts = raw.split("|") if raw else []
    if len(parts) != 4:
        return {}
    return {"server_version": parts[0], "cpus": int(parts[1]), "mem_total_bytes": int(parts[2]),
            "os": parts[3]}


def java_info(settings: BenchSettings) -> dict:
    """backend-bench 컨테이너 안의 Java 버전과 JVM 설정(같은 JAVA_TOOL_OPTIONS 적용)."""
    out = compose("exec", "-T", APP_SERVICE, "java", "-XshowSettings:vm",
                  "-XshowSettings:properties", "-version", capture=True, check=False)

    def prop(name):
        match = re.search(rf"^\s*{re.escape(name)} = (.+)$", out, re.MULTILINE)
        return match.group(1).strip() if match else None

    heap = re.search(r"Max\. Heap Size \(Estimated\): (.+)", out)
    gradle = (REPO_ROOT / "backend" / "build.gradle").read_text(encoding="utf-8")
    boot = re.search(r"org\.springframework\.boot'\s+version\s+'([^']+)'", gradle)
    return {
        "java_version": prop("java.version"),
        "java_vm": prop("java.vm.name"),
        "java_vm_version": prop("java.vm.version"),
        "java_vendor": prop("java.vendor"),
        "jvm_options": settings.java_opts,
        "max_heap": heap.group(1).strip() if heap else None,
        "spring_boot_version": boot.group(1) if boot else None,
        "spring_profile": "benchmark",
    }


def mysql_info(conn) -> dict:
    """MySQL 버전, 주요 서버 변수, Performance Schema consumer 상태."""
    values = {}
    with conn.cursor() as cur:
        for name in MYSQL_VARIABLES:
            cur.execute(f"SELECT @@GLOBAL.{name}")
            values[name] = str(cur.fetchone()[0])
        cur.execute("SELECT NAME, ENABLED FROM performance_schema.setup_consumers ORDER BY NAME")
        values["performance_schema_consumers"] = {n: e for n, e in cur.fetchall()}
    return values
