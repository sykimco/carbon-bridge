"""Run the consent tests against the shared, disposable benchmark MySQL."""
from __future__ import annotations

import argparse
import os
import subprocess
import sys
from typing import TextIO

from core import infra


def isolated_spring_environment() -> tuple[dict[str, str], list[str]]:
    env = os.environ.copy()
    connection_overrides = [
        name for name in env
        if name.upper().replace(".", "_").replace("-", "_").startswith(
            ("SPRING_DATASOURCE_", "SPRING_FLYWAY_")
        )
    ]
    for name in connection_overrides:
        del env[name]
    return env, sorted(connection_overrides)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--rounds", type=int, default=100, help="repetitions per room count")
    parser.add_argument("--regression", action="store_true", help="run the four regression cases")
    args = parser.parse_args()
    if args.rounds < 1:
        parser.error("--rounds must be positive")

    if not args.regression:
        from run_concurrency import CONFIG_PATH, run_experiment

        return run_experiment(CONFIG_PATH, args.rounds)
    return run_tests(infra.BenchSettings.load(), regression=True)


def run_tests(settings: infra.BenchSettings, *, regression: bool, experiment_env: dict | None = None,
              execution_log: TextIO | None = None) -> int:
    backend = infra.REPO_ROOT / "backend"
    gradle = backend / ("gradlew.bat" if os.name == "nt" else "gradlew")
    test = "ConsentConcurrencyTest" if regression else "ConsentConcurrencyExperimentTest"

    infra.start_db(settings)
    with infra.experiment_lock(settings) as owner:
        infra.reset_schema(settings, infra.CONSENT_BENCH_DATABASE)
        env, ignored = isolated_spring_environment()
        env |= {
            "CONCURRENCY_TEST_DB_TARGET": "bench",
            "CONCURRENCY_TEST_DB_URL": (
                f"jdbc:mysql://{settings.db_host}:{settings.db_port}/{infra.CONSENT_BENCH_DATABASE}"
            ),
            "CONCURRENCY_TEST_DB_USERNAME": settings.app_user,
            "CONCURRENCY_TEST_DB_PASSWORD": settings.app_password,
            "CONCURRENCY_TEST_BENCH_PORT": str(settings.db_port),
            "CONCURRENCY_TEST_DEV_PORT": str(settings.dev_db_port),
            "CONCURRENCY_TEST_BENCH_LOCK_OWNER": str(owner),
            "RUN_CONSENT_EXPERIMENT": "false" if regression else "true",
        } | (experiment_env or {})
        if ignored:
            message = "Ignoring inherited Spring DB settings for the Gradle test process: " + ", ".join(ignored)
            print(message, flush=True)
            if execution_log is not None:
                execution_log.write(message + "\n")
        command = [str(gradle), "test", "--rerun", "--console=plain", "--tests",
                   f"com.carbonbridge.negotiation.{test}"]
        if execution_log is None:
            return subprocess.run(command, cwd=backend, env=env, check=False).returncode

        execution_log.write(f"Gradle task: {' '.join(command[1:])}\n")
        with subprocess.Popen(command, cwd=backend, env=env, stdout=subprocess.PIPE,
                              stderr=subprocess.STDOUT, text=True, encoding="utf-8", errors="replace") as process:
            assert process.stdout is not None
            for line in process.stdout:
                for secret in settings.secrets():
                    if secret:
                        line = line.replace(secret, "[redacted]")
                execution_log.write(line)
                print(line, end="", flush=True)
            return process.wait()


if __name__ == "__main__":
    try:
        sys.exit(main())
    except RuntimeError as error:
        sys.exit(str(error))
