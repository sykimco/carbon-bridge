"""벤치마크 실행 진입점. 한 번 실행하면 한 phase(개선 전 또는 개선 후)를 처음부터 끝까지 측정한다.

    python benchmarks/run_benchmark.py --phase baseline     # 개선 전
    python benchmarks/run_benchmark.py --phase optimized    # 개선 후

실행 순서
  시작: db-bench 기동 → 현재 코드로 backend-bench 빌드 → 실행 환경 기록
  규모마다: 벤치 DB 초기화 → 백엔드 재시작(Flyway) → 데이터 생성 → 테이블별 행 수 검증 →
           관리자 로그인 → 정확성 검증 → 유휴 구간 백그라운드 확인 → SQL 수 측정 →
           응답시간 측정 → EXPLAIN ANALYZE
  끝: backend-bench 중지 → results/<phase>/<날짜-시간>_<커밋>/에 JSON·CSV·TXT 저장
"""
from __future__ import annotations

import argparse
import importlib
import json
import sys
import traceback
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from core import environment, infra, measure  # noqa: E402
from core.results import ResultWriter, SecretGuard  # noqa: E402

CONFIG_PATH = infra.BENCH_DIR / "config" / "scenarios.json"
MYSQL_CONDITION_KEYS = ("version", "innodb_buffer_pool_size", "innodb_flush_log_at_trx_commit",
                        "transaction_isolation", "max_connections", "sql_mode")


def parse_args(config: dict) -> argparse.Namespace:
    """명령행 옵션. 기본값은 config/scenarios.json의 defaults를 따른다."""
    d = config["defaults"]
    p = argparse.ArgumentParser(description="Carbon Bridge DB benchmark")
    p.add_argument("--phase", required=True, choices=["baseline", "optimized"])
    p.add_argument("--scenario", default="admin_companies", choices=sorted(config["scenarios"]))
    p.add_argument("--scales", help="comma separated, e.g. 110,500 (default: from config)")
    p.add_argument("--seed", type=int, default=d["seed"])
    p.add_argument("--warmup", type=int, default=d["warmup"])
    p.add_argument("--iterations", type=int, default=d["iterations"])
    p.add_argument("--sql-count-requests", type=int, default=d["sql_count_requests"])
    p.add_argument("--idle-seconds", type=float, default=d["idle_window_seconds"])
    p.add_argument("--evidence", action="store_true",
                   help="name the run folder *__evidence so it is tracked by git (portfolio evidence)")
    p.add_argument("--skip-build", action="store_true", help="reuse the existing backend-bench image")
    return p.parse_args()


def run_scale(args, scenario_cfg: dict, scenario, settings, guard, scale: int) -> tuple[dict, dict]:
    """한 규모(기업 수)를 측정한다. (result.json에 들어갈 요약, 파일로 따로 저장할 원본 데이터)를 돌려준다."""
    endpoint = scenario_cfg["endpoint"]
    print(f"\n=== {args.scenario} / {scale} companies ===")
    print("  reset bench DB and start backend-bench")
    infra.reset_database(settings)
    infra.wait_backend(settings)

    db = infra.root_connection(settings, settings.db_name)
    perf = infra.root_connection(settings)
    try:
        print("  generate data")
        generated = scenario.generate(db, scale, args.seed, scenario_cfg["data"])
        guard.add(generated.admin_password)
        counts = scenario.table_counts(db)
        count_errors = {t: {"expected": e, "actual": counts.get(t)}
                        for t, e in generated.expected_table_counts.items() if counts.get(t) != e}
        if count_errors:
            raise RuntimeError(f"generated row counts do not match: {count_errors}")
        truth = scenario.ground_truth(db)

        session = measure.AdminSession(settings.backend_url, scenario.admin_login_id(),
                                       generated.admin_password,
                                       CONFIG["defaults"]["request_timeout_seconds"])
        for cookie in session.http.cookies:
            guard.add(cookie.value)

        print("  accuracy check")
        response = session.get(endpoint)
        if response.status_code != 200:
            raise RuntimeError(f"verification request failed: HTTP {response.status_code}")
        accuracy = scenario.verify(response.json(), truth, generated)
        expected_hash = accuracy["response_hash"]

        classifier = measure.Classifier(scenario_cfg["target_tables"],
                                        measure.schema_tables(perf, settings.db_name))
        measure.set_history_long(perf, True)
        print(f"  idle background check ({args.idle_seconds}s)")
        background = measure.idle_background(perf, settings.app_user, classifier, args.idle_seconds)
        print(f"  SQL count pass ({args.sql_count_requests} requests)")
        sql = measure.sql_count_pass(perf, session, endpoint, settings.app_user, classifier,
                                     args.sql_count_requests)
        measure.set_history_long(perf, False)

        print(f"  timing pass (warmup {args.warmup}, measure {args.iterations})")

        def validate(resp):
            return None if scenario.normalized_hash(resp.json()) == expected_hash else "response changed"

        timing, samples = measure.timing_pass(session, endpoint, args.warmup, args.iterations, validate)

        print("  EXPLAIN ANALYZE pass")
        plans = measure.explain_pass(db, settings.db_name, sql["digests"])

        invalid = []
        if not accuracy["passed"]:
            invalid.append("accuracy check failed")
        if not sql["stable"]:
            invalid.append("SQL count differs between requests")
        if timing["failed"]:
            invalid.append(f"{timing['failed']} timed requests failed")
        result = {
            "valid": not invalid,
            "invalid_reasons": invalid,
            "data": {
                "table_counts": counts,
                "distribution": scenario.distribution(db, truth),
                "dataset_fingerprint": scenario.dataset_fingerprint(db),
            },
            "accuracy": {k: v for k, v in accuracy.items() if k != "rows"},
            "background": {
                "idle": background,
                "during_sql_count_requests": [r["background_sql_on_other_threads"] for r in sql["requests"]],
                "async_features": "AI review disabled in benchmark profile; the GET endpoint publishes no events",
            },
            "sql": sql,
            "timing": timing,
            "plans": [],
        }
        extra = {"samples": samples, "plans": plans, "company_rows": accuracy["rows"]}
        return result, extra
    finally:
        db.close()
        perf.close()


def write_outputs(writer: ResultWriter, result: dict, extras: dict) -> None:
    """summary.csv, timings.csv, sql_breakdown.csv, company_counts/, plans/, result.json을 만든다."""
    summary, timings, breakdown = [], [], []
    for scale, data in result["scales"].items():
        extra = extras.get(scale)
        if not extra or "sql" not in data:
            continue
        t, s = data["timing"], data["sql"]
        summary.append([scale, data["valid"], s["api_total_sql"], s["target_sql"], s["other_data_sql"],
                        s["control_sql"], t["ok"], t["failed"], t.get("median_ms"), t.get("mean_ms"),
                        t.get("p95_ms"), t.get("max_ms"), data["accuracy"]["passed"]])
        timings += [[scale, x["iteration"], x["elapsed_ms"], x["ok"], x["error"], x["response_bytes"]]
                    for x in extra["samples"]]
        breakdown += [[scale, d["category"], d["table"], d["count"], d["digest_text"]] for d in s["digests"]]
        writer.csv(f"company_counts/{scale}.csv",
                   ["company_id", "listing_count", "active_negotiation_count", "received_report_count"],
                   [list(r) for r in extra["company_rows"]])
        for i, plan in enumerate(extra["plans"], 1):
            name = f"plans/{scale}/{i:02d}_{plan['category']}_{plan['table'] or 'query'}.txt"
            header = (f"# scale: {scale}\n# category: {plan['category']}\n# table: {plan['table']}\n"
                      f"# executions per request: {plan['count']}\n# digest: {plan['digest']}\n"
                      f"# sample SQL:\n{plan['sample_sql']}\n\n# EXPLAIN ANALYZE:\n")
            writer.text(name, header + (plan["plan"] or f"ERROR: {plan.get('error')}") + "\n")
            data["plans"].append({"file": name, "category": plan["category"], "table": plan["table"],
                                  "count_per_request": plan["count"], "digest": plan["digest"]})
    writer.csv("summary.csv", ["scale", "valid", "api_total_sql", "target_sql", "other_data_sql",
                               "control_sql", "ok_requests", "failed_requests", "median_ms", "mean_ms",
                               "p95_ms", "max_ms", "accuracy_passed"], summary)
    writer.csv("timings.csv", ["scale", "iteration", "elapsed_ms", "ok", "error", "response_bytes"], timings)
    writer.csv("sql_breakdown.csv", ["scale", "category", "table", "count_per_request", "digest_text"],
               breakdown)
    writer.json("result.json", result)


def main() -> int:
    """전체 실행. 도중에 실패해도 그때까지의 결과와 오류 내용을 result.json에 남긴다."""
    args = parse_args(CONFIG)
    scenario_cfg = CONFIG["scenarios"][args.scenario]
    scenario = importlib.import_module(f"scenarios.{args.scenario}")
    scales = [int(s) for s in args.scales.split(",")] if args.scales else scenario_cfg["scales"]
    settings = infra.BenchSettings.load()
    guard = SecretGuard(settings.secrets())

    git = environment.git_info()
    if git["dirty"]:
        print(f"WARNING: working tree has {len(git['changed_paths'])} uncommitted change(s); recorded in result.json")
    started = datetime.now()
    run_id = f"{started:%Y%m%d-%H%M%S}_{(git['commit_sha'] or 'nogit')[:7]}" + ("__evidence" if args.evidence else "")
    run_dir = infra.BENCH_DIR / "results" / args.phase / run_id
    writer = ResultWriter(run_dir, guard)

    print("start db-bench")
    infra.start_db(settings)
    if not args.skip_build:
        print("build backend-bench from the current working tree")
        infra.build_backend()
    root = infra.root_connection(settings)
    mysql = environment.mysql_info(root)
    root.close()

    result = {
        "schema_version": 1,
        "run_id": run_id,
        "phase": args.phase,
        "scenario": args.scenario,
        "endpoint": scenario_cfg["endpoint"],
        "status": "running",
        "started_at": started.isoformat(timespec="seconds"),
        "settings": {"seed": args.seed, "warmup": args.warmup, "iterations": args.iterations,
                     "sql_count_requests": args.sql_count_requests, "idle_seconds": args.idle_seconds,
                     "scales": scales, "data_params": scenario_cfg["data"],
                     "request_mode": "sequential, one keep-alive HTTP session"},
        "environment": {"git": git, "host": environment.host_info(),
                        "docker": environment.docker_info(), "mysql": mysql},
        "scales": {},
    }
    extras: dict = {}
    try:
        for scale in scales:
            data, extra = run_scale(args, scenario_cfg, scenario, settings, guard, scale)
            if "java" not in result["environment"]:
                result["environment"]["java"] = environment.java_info(settings)
            java = result["environment"]["java"]
            # 개선 전/후 비교 때 모두 같아야 하는 실험 조건
            data["conditions"] = {
                "scenario": args.scenario, "endpoint": scenario_cfg["endpoint"], "scale": scale,
                "seed": args.seed, "data_params": scenario_cfg["data"],
                "dataset_fingerprint": data["data"]["dataset_fingerprint"],
                "table_counts": data["data"]["table_counts"],
                "warmup": args.warmup, "iterations": args.iterations,
                "sql_count_requests": args.sql_count_requests,
                "mysql": {k: mysql.get(k) for k in MYSQL_CONDITION_KEYS},
                "java": {k: java.get(k) for k in ("java_version", "jvm_options", "max_heap", "spring_profile")},
                "docker": {k: result["environment"]["docker"].get(k) for k in ("cpus", "mem_total_bytes")},
            }
            result["scales"][str(scale)] = data
            extras[str(scale)] = extra
            print(f"  -> SQL total {data['sql']['api_total_sql']} (list {data['sql']['target_sql']}), "
                  f"median {data['timing'].get('median_ms')} ms, p95 {data['timing'].get('p95_ms')} ms, "
                  f"accuracy {'OK' if data['accuracy']['passed'] else 'FAILED'}")
        result["status"] = "completed"
    except BaseException as exc:
        result["status"] = "error"
        result["error"] = f"{type(exc).__name__}: {exc}"
        traceback.print_exc()
    finally:
        result["finished_at"] = datetime.now().isoformat(timespec="seconds")
        infra.compose("stop", infra.APP_SERVICE, check=False)
        write_outputs(writer, result, extras)
        writer.flush()
        print(f"\nresults: {run_dir.relative_to(infra.REPO_ROOT)}")
    return 0 if result["status"] == "completed" else 1


CONFIG = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))

if __name__ == "__main__":
    sys.exit(main())
