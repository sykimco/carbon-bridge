"""Copy a verified benchmark pair and its comparison into versioned evidence."""
from __future__ import annotations

import json
import re
from pathlib import Path
from shutil import copy2, copytree
from tempfile import TemporaryDirectory


def _read_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def _relative(path: Path, repo: Path) -> str:
    return path.resolve().relative_to(repo).as_posix()


def _copy_run(source: Path, destination: Path) -> None:
    destination.mkdir()
    for name in ("result.json", "summary.csv", "sql_breakdown.csv"):
        copy2(source / name, destination / name)
    requests = source / "requests.csv"
    if not requests.exists():
        requests = source / "timings.csv"
    copy2(requests, destination / "requests.csv")
    for name in ("plans", "company_counts"):
        copytree(source / name, destination / name)


def archive_evidence(bench_dir: Path, baseline: Path, optimized: Path, comparison: Path) -> Path:
    """Publish one verified snapshot per scenario without replacing an existing one."""
    bench_dir = bench_dir.resolve()
    repo = bench_dir.parent
    report = _read_json(comparison / "comparison.json")
    scenario = report["scenario"]
    if not re.fullmatch(r"[a-z0-9]+(?:[_-][a-z0-9]+)*", scenario):
        raise ValueError(f"invalid scenario name: {scenario}")

    scales = set(report["scales"])
    if not scales or any(not row["comparable"] for row in report["scales"].values()):
        raise ValueError("every measured scale must be comparable")

    provenance = []
    for phase, source in (("baseline", baseline), ("optimized", optimized)):
        run = _read_json(source / "result.json")
        source_path = _relative(source, repo)
        if (run["scenario"] != scenario or run["phase"] != phase or run["status"] != "completed"
                or set(run["scales"]) != scales
                or any(not row["valid"] for row in run["scales"].values())):
            raise ValueError(f"{phase} is not a valid completion of the compared scales")
        reference = report[phase]
        if (reference["run"].replace("\\", "/") != source_path
                or reference.get("run_id", run["run_id"]) != run["run_id"]
                or reference["commit_sha"] != run["environment"]["git"]["commit_sha"]):
            raise ValueError(f"comparison does not reference the supplied {phase} run")
        dirty = "있음" if reference["dirty"] else "없음"
        provenance.append(
            f"| [{phase}]({phase}/result.json) | `{run['run_id']}` | `{source_path}` "
            f"| `{reference['commit_sha']}` | {dirty} |"
        )

    comparison_path = _relative(comparison, repo)
    slug = scenario.replace("_", "-")
    evidence_dir = bench_dir / "evidence"
    destination = evidence_dir / slug
    if destination.exists():
        raise FileExistsError(f"evidence already exists: {destination}")
    evidence_dir.mkdir(parents=True, exist_ok=True)
    scales_text = ", ".join(sorted(scales, key=int))
    readme = "\n".join([
        f"# {slug} 벤치마크 근거",
        "",
        f"비교 결과를 검증한 규모: **{scales_text}**. 모든 규모에서 기업별 집계 값이 일치했습니다.",
        "",
        "## 원본 실행",
        "",
        "| 보존본 | 실험 ID | 비교 보고서가 참조한 원래 실행 경로 | Git 커밋 | 미커밋 변경 |",
        "| --- | --- | --- | --- | --- |",
        *provenance,
        "",
        f"- 비교 생성 시각: `{report['generated_at']}`",
        f"- 비교 실험 ID: `{comparison.name}`",
        f"- 원래 비교 결과 경로: `{comparison_path}`",
        "- 보존된 보고서: [JSON](comparison/comparison.json) · [CSV](comparison/comparison.csv)",
        "",
        "`benchmarks/results/`는 로컬 실험 공간입니다. 보존된 비교 보고서의 원본 경로와 "
        "`result.json`의 Git 상태는 실행 당시의 기록이며, 비교에 필요한 파일은 이 폴더에도 있습니다.",
        "",
    ])

    with TemporaryDirectory(dir=evidence_dir, prefix=".archive-") as temp:
        staged = Path(temp) / slug
        staged.mkdir()
        _copy_run(baseline, staged / "baseline")
        _copy_run(optimized, staged / "optimized")
        comparison_copy = staged / "comparison"
        comparison_copy.mkdir()
        for name in ("comparison.json", "comparison.csv"):
            copy2(comparison / name, comparison_copy / name)
        for plan in sorted(comparison.glob("plan_diff_*.txt")):
            copy2(plan, comparison_copy / plan.name)
        (staged / "README.md").write_text(readme, encoding="utf-8", newline="\n")
        staged.rename(destination)
    return destination
