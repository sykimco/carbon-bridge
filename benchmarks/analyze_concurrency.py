"""Summarize a consent experiment and optionally preserve a verified run."""
from __future__ import annotations

import argparse
import json
from collections import Counter, defaultdict
from html import escape
from pathlib import Path

from core.infra import BENCH_DIR
from core.results import ResultWriter, SecretGuard

ROUND_COLUMNS = [
    "experiment_id", "scenario", "iteration", "post_id", "agreement_count", "post_status",
    "response_valid", "database_valid", "valid", "agreements", "rooms", "failures",
]
REQUEST_COLUMNS = [
    "experiment_id", "scenario", "iteration", "request", "room_id", "outcome", "elapsed_ms",
    "error_types", "http_status", "sql_state", "sql_code", "constraint",
]
SUMMARY_COLUMNS = [
    "experiment_id", "scenario", "concurrent_requests", "expected_rounds", "completed_rounds",
    "invalid_rounds", "expected_requests", "requests", "agreed_responses", "accepted_responses",
    "business_conflicts", "db_duplicate_errors", "unexpected_errors", "agreements",
    "duplicate_agreements", "missing_agreements", "unknown_db_rounds", "unrecorded_requests", "valid",
]


def read_rounds(raw: str) -> tuple[list[dict], list[int]]:
    rounds, invalid_lines = [], []
    for index, line in enumerate(raw.splitlines(), 1):
        try:
            row = json.loads(line)
            if not isinstance(row, dict) or not {"experimentId", "scenario", "iteration", "requests", "valid"} <= row.keys():
                raise ValueError("unrecognized round")
        except ValueError:
            invalid_lines.append(index)
        else:
            rounds.append(row)
    return rounds, invalid_lines


def agreement_count(row: dict) -> int | None:
    database = row.get("database")
    return len(database["agreements"]) if database is not None else row.get("agreementCount")


def summarize(config: dict, rounds: list[dict]) -> list[dict]:
    by_experiment = defaultdict(list)
    for row in rounds:
        by_experiment[row["experimentId"]].append(row)
    iterations = config["iterations"]
    summary = []
    for experiment in config["experiments"]:
        rows = by_experiment[experiment["id"]]
        scenario = experiment["scenario"]
        concurrent = experiment["concurrent_requests"]
        counts = Counter(request["outcome"] for row in rows for request in row["requests"])
        agreements = [count for row in rows if (count := agreement_count(row)) is not None]
        invalid = sum(not row["valid"] or row["scenario"] != scenario or len(row["requests"]) != concurrent
                      for row in rows)
        expected_agreements = 0 if scenario == "TC-03" else 1
        summary.append(dict(zip(SUMMARY_COLUMNS, [
            experiment["id"], scenario, concurrent, iterations, len(rows), invalid,
            iterations * concurrent, counts.total() - counts["NOT_RECORDED"], counts["AGREED"], counts["ACCEPTED"],
            counts["CONFLICT"], counts["DB_DUPLICATE"], counts["UNEXPECTED"],
            sum(agreements),
            sum(max(count - 1, 0) for count in agreements),
            sum(max(expected_agreements - count, 0) for count in agreements),
            len(rows) - len(agreements), len(rows) * concurrent - counts.total() + counts["NOT_RECORDED"],
            invalid == 0 and len(rows) == iterations
            and {row["iteration"] for row in rows} == set(range(1, iterations + 1)),
        ], strict=True)))
    return summary


def write_reports(writer: ResultWriter, rounds: list[dict], summary: list[dict], status: str,
                  *, round_filename: str = "raw_results.csv") -> None:
    writer.csv("summary.csv", SUMMARY_COLUMNS + ["run_status", "verified"], [
        [row[key] for key in SUMMARY_COLUMNS] + [status, status == "completed" and row["valid"]]
        for row in summary
    ])
    round_rows, request_rows = [], []
    for row in rounds:
        identity = [row["experimentId"], row["scenario"], row["iteration"]]
        database = row.get("database") or {}
        round_rows.append(identity + [
            row.get("postId"), agreement_count(row), database.get("postStatus"),
            row.get("responseValid"), row.get("databaseValid"), row["valid"],
            json.dumps(database.get("agreements"), ensure_ascii=False),
            json.dumps(database.get("rooms"), ensure_ascii=False),
            json.dumps(row.get("failures", []), ensure_ascii=False),
        ])
        for index, request in enumerate(row["requests"], 1):
            failure = request.get("failure") or {}
            elapsed = request.get("elapsedNanos")
            request_rows.append(identity + [
                index, request["roomId"], request["outcome"], None if elapsed is None else elapsed / 1_000_000,
                " > ".join(failure.get("types", [])) or request.get("errorType"),
                failure.get("httpStatus"), failure.get("sqlState"), failure.get("sqlCode"), failure.get("constraint"),
            ])
    writer.csv(round_filename, ROUND_COLUMNS, round_rows)
    writer.csv("requests.csv", REQUEST_COLUMNS, request_rows)
    writer.text("charts/request-outcomes.svg", outcome_chart(summary, status))


def outcome_chart(summary: list[dict], status: str) -> str:
    categories = [
        ("agreed_responses", "Agreement", "#007d61"),
        ("accepted_responses", "Consent", "#5c9a7e"),
        ("business_conflicts", "Expected conflict", "#4775b4"),
        ("db_duplicate_errors", "DB duplicate", "#b7650a"),
        ("unexpected_errors", "Unexpected", "#ae3851"),
        ("unrecorded_requests", "Unrecorded", "#666b73"),
    ]
    maximum = max(1, *(max(row["expected_requests"], row["requests"] + row["unrecorded_requests"]) for row in summary))
    height = 115 + 38 * len(summary)
    chart = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="940" height="{height}" viewBox="0 0 940 {height}" role="img">',
        f'<title>Consent request outcomes, {escape(status)}</title>',
        '<rect width="100%" height="100%" fill="#fff"/>',
        '<g font-family="system-ui,sans-serif" font-size="13" fill="#17222b">',
        '<text x="24" y="35" font-size="22" font-weight="700">Consent request outcomes</text>',
        f'<text x="24" y="58">Run status: {escape(status)} · Bar scale: {maximum:,} requests</text>',
    ]
    for index, row in enumerate(summary):
        y = 73 + index * 38
        label = escape(f"{row['experiment_id']} · {row['scenario']} × {row['concurrent_requests']}")
        chart.append(f'<text x="24" y="{y + 16}">{label}</text>')
        x = 205.0
        for key, name, color in categories:
            count = row[key]
            if count:
                width = 635 * count / maximum
                chart.append(f'<rect x="{x:.2f}" y="{y}" width="{width:.2f}" height="24" fill="{color}">'
                             f'<title>{name}: {count}</title></rect>')
                x += width
        chart.append(f'<text x="853" y="{y + 16}">{row["requests"]:,} recorded</text>')
    legend_y = height - 23
    for index, (_, name, color) in enumerate(categories):
        x = 24 + 150 * index
        chart.append(f'<rect x="{x}" y="{legend_y - 12}" width="12" height="12" fill="{color}"/>'
                     f'<text x="{x + 17}" y="{legend_y - 1}">{name}</text>')
    return "\n".join(chart + ["</g></svg>"]) + "\n"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("run", type=Path, help="directory under benchmarks/results/concurrency")
    parser.add_argument("--evidence", action="store_true", help="preserve a fully verified run")
    args = parser.parse_args()
    run = args.run.resolve()
    result = json.loads((run / "result.json").read_text(encoding="utf-8"))
    raw_path = run / "raw_results.jsonl"
    if not raw_path.exists():
        raw_path = run / "rounds.jsonl"
    raw = raw_path.read_text(encoding="utf-8")
    rounds, invalid_lines = read_rounds(raw)
    summary = summarize(result["config"], rounds)
    valid = (result["status"] == "completed" and result.get("gradle_exit") == 0 and not invalid_lines
             and all(row["valid"] for row in summary)
             and len(rounds) == sum(row["completed_rounds"] for row in summary))
    print(f"Run status: {'completed' if valid else 'failed'} (Gradle exit: {result.get('gradle_exit')})")
    for row in summary:
        print(f"{row['experiment_id']} {row['scenario']} / {row['concurrent_requests']} requests: "
              f"{row['completed_rounds']}/{row['expected_rounds']} rounds, "
              f"{row['business_conflicts']} conflicts, {row['invalid_rounds']} invalid rounds")
    if args.evidence:
        if not valid or result.get("schema_version") != 3:
            parser.error("only a completed, fully verified run with database snapshots can be preserved")
        git = result["environment"]["git"]
        if git.get("dirty") is not False or not git.get("commit_sha"):
            parser.error("evidence requires a run from a clean, committed Git checkout")
        sessions = (result["environment"].get("mysql") or {}).get("observed_request_sessions", [])
        if (not sessions or any(not session.get("version") or not session.get("session_isolation") for session in sessions)
                or sum(session["request_transactions"] for session in sessions) != sum(row["requests"] for row in summary)):
            parser.error("evidence requires MySQL version and isolation recorded by all request transactions")
        root = BENCH_DIR / "results" / "concurrency"
        if run.parent != root or run.name != result["run_id"]:
            parser.error("evidence must be sourced from a generated concurrency run")
        destination = BENCH_DIR / "evidence" / "trade-concurrency"
        if destination.exists():
            parser.error(f"final concurrency evidence already exists at {destination}")
        writer = ResultWriter(destination, SecretGuard([]))
        writer.json("result.json", result)
        writer.text("raw_results.jsonl", raw)
        writer.text("environment.json", (run / "environment.json").read_text(encoding="utf-8"))
        writer.text("execution.log", (run / "execution.log").read_text(encoding="utf-8"))
        write_reports(writer, rounds, summary, "completed", round_filename="rounds.csv")
        writer.text("README.md", "# 협의 동시성 실험 증거\n\n"
                    "같은 매물의 여러 협의방에서 최종 동의가 경쟁하는 경우, 한 협의방의 양측이 동시에 "
                    "동의하는 경우, 같은 기업이 중복 동의하는 경우를 검증합니다. JUnit은 회차마다 "
                    "새 매물과 협의방을 커밋한 뒤 요청을 동시에 실행하고, 정리 전에 DB 상태를 기록합니다.\n\n"
                    f"- Run ID: `{run.name}`\n"
                    f"- Original run: `{run.relative_to(BENCH_DIR.parent).as_posix()}`\n"
                    f"- Git commit: `{git['commit_sha']}`\n"
                    f"- Working tree dirty: `{git['dirty']}`\n"
                    + "".join(f"- MySQL `{session['version']}`, session isolation `{session['session_isolation']}`, "
                              f"{session['request_transactions']} request transactions\n" for session in sessions))
        destination.mkdir(parents=True, exist_ok=False)
        writer.flush()
        print(f"Evidence: {destination}")
    return 0 if valid else 1


if __name__ == "__main__":
    raise SystemExit(main())
