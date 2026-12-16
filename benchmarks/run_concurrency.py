"""Run all configured consent experiments with one Gradle test invocation."""
from __future__ import annotations

import argparse
import json
from datetime import datetime
from pathlib import Path
from tempfile import TemporaryDirectory

from analyze_concurrency import read_rounds, summarize, write_reports
from core import environment, infra
from core.results import ResultWriter, SecretGuard
from run_consent_experiment import run_tests

CONFIG_PATH = infra.BENCH_DIR / "config" / "concurrency.json"


def load_config(config_path: Path, iterations: int | None) -> dict:
    config = json.loads(config_path.read_text(encoding="utf-8-sig"))
    if not isinstance(config, dict):
        raise ValueError("configuration must be a JSON object")
    config["iterations"] = iterations if iterations is not None else config.get("iterations", 1)
    experiments = config.get("experiments")
    if (type(config["iterations"]) is not int or config["iterations"] < 1
            or not isinstance(experiments, list) or not experiments):
        raise ValueError("configuration requires positive iterations and at least one experiment")

    ids = set()
    for experiment in experiments:
        if not isinstance(experiment, dict):
            raise ValueError("each experiment must be a JSON object")
        experiment_id = experiment.get("id")
        scenario = experiment.get("scenario")
        requests = experiment.get("concurrent_requests")
        if not isinstance(experiment_id, str) or not experiment_id.strip() or experiment_id in ids:
            raise ValueError("experiment IDs must be nonempty and unique")
        if scenario not in ("TC-01", "TC-02", "TC-03") or type(requests) is not int or requests < 2:
            raise ValueError(f"{experiment_id} requires a known scenario and at least two concurrent requests")
        if scenario == "TC-02" and requests != 2:
            raise ValueError(f"{experiment_id} must use two concurrent requests for TC-02")
        ids.add(experiment_id)
    return config


def run_experiment(config_path: Path, iterations: int | None) -> int:
    config = load_config(config_path, iterations)
    settings = infra.BenchSettings.load()
    git = environment.git_info()
    started = datetime.now().astimezone()
    run_id = f"{started:%Y%m%d-%H%M%S-%f}_{(git['commit_sha'] or 'nogit')[:7]}"
    run_dir = infra.BENCH_DIR / "results" / "concurrency" / run_id
    writer = ResultWriter(run_dir, SecretGuard(settings.secrets()))

    with TemporaryDirectory(prefix="carbon-bridge-concurrency-") as directory:
        staging = Path(directory)
        snapshot = staging / "config.json"
        snapshot.write_text(json.dumps(config), encoding="utf-8")
        error = None
        log_path = staging / "execution.log"
        with log_path.open("w", encoding="utf-8") as log:
            log.write(f"Run {run_id}\nStarting shared benchmark DB and acquiring the experiment lock.\n")
            try:
                gradle_exit = run_tests(settings, regression=False, experiment_env={
                    "CONCURRENCY_ITERATIONS": str(config["iterations"]),
                    "CONCURRENCY_CONFIG": str(snapshot),
                    "CONCURRENCY_RESULT_DIR": str(staging),
                }, execution_log=log)
            except Exception as exc:
                gradle_exit = None
                error = type(exc).__name__ + ": " + str(exc)
                for secret in settings.secrets():
                    if secret:
                        error = error.replace(secret, "[redacted]")
                log.write(f"{error}\n")
            log.write(f"Gradle exit code: {gradle_exit}\n")

        raw_path = staging / "raw_results.jsonl"
        raw = raw_path.read_text(encoding="utf-8") if raw_path.exists() else ""
        rounds, invalid_lines = read_rounds(raw)
        jvm_path = staging / "jvm.json"
        try:
            jvm = json.loads(jvm_path.read_text(encoding="utf-8")) if jvm_path.exists() else None
        except json.JSONDecodeError:
            jvm = None
        mysql_path = staging / "mysql.json"
        try:
            mysql = json.loads(mysql_path.read_text(encoding="utf-8")) if mysql_path.exists() else None
        except json.JSONDecodeError:
            mysql = None
        execution_log = log_path.read_text(encoding="utf-8")

    summary = summarize(config, rounds)
    observed = (mysql or {}).get("observed_request_sessions", [])
    completed = (gradle_exit == 0 and not invalid_lines and jvm is not None and observed
                 and sum(session["request_transactions"] for session in observed)
                 == sum(row["requests"] for row in summary) and all(row["valid"] for row in summary)
                 and len(rounds) == sum(row["completed_rounds"] for row in summary))
    status = "completed" if completed else "failed"
    recorded_environment = {"git": git, "host": environment.host_info(), "docker": environment.docker_info(),
                            "jvm": jvm, "mysql": mysql}
    writer.json("result.json", {
        "schema_version": 3,
        "run_id": run_id,
        "status": status,
        "started_at": started.isoformat(),
        "finished_at": datetime.now().astimezone().isoformat(),
        "gradle_exit": gradle_exit,
        "launcher_error": error,
        "invalid_jsonl_lines": invalid_lines,
        "config": config,
        "environment": recorded_environment,
        "summary": summary,
    })
    writer.json("environment.json", recorded_environment)
    writer.text("execution.log", execution_log)
    writer.text("raw_results.jsonl", raw)
    write_reports(writer, rounds, summary, status)
    writer.flush()
    if error:
        print(error)
    print(f"results: {run_dir}")
    return 0 if completed else 1


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", type=Path, default=CONFIG_PATH)
    parser.add_argument("--iterations", type=int, help="override the repetition count for each experiment")
    args = parser.parse_args()
    try:
        return run_experiment(args.config, args.iterations)
    except (OSError, ValueError, KeyError, RuntimeError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    raise SystemExit(main())
