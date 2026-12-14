"""개선 전(baseline) 결과와 개선 후(optimized) 결과를 비교한다.

    python benchmarks/compare_results.py                  # 각 phase의 최신 완료 결과끼리 비교
    python benchmarks/compare_results.py --baseline benchmarks/results/baseline/<run> \
                                         --optimized benchmarks/results/optimized/<run>

비교 항목: SQL 수(전체, 목록 처리), 응답시간(중앙값, p95, 평균, 최대)과 감소율,
기업별 집계 값 일치 여부, 실행 계획 변화(사라진·추가된 쿼리, 계획 diff).

감소율은 규모별로 아래를 모두 만족할 때만 계산한다.
  - 실험 조건(seed, 데이터셋 지문, 측정 횟수, MySQL·JVM 설정 등)이 같음
  - 두 결과 모두 유효함(정확성 통과, SQL 수 안정, 실패 요청 0건)
  - 두 결과의 API 응답 데이터가 같음
결과는 results/comparisons/<시간>_<baseline>_vs_<optimized>/에 저장한다.
"""
from __future__ import annotations

import argparse
import csv
import difflib
import io
import json
import re
import sys
from datetime import datetime
from pathlib import Path

from core.evidence import archive_evidence

BENCH_DIR = Path(__file__).resolve().parent
RESULTS = BENCH_DIR / "results"
METRICS = [("sql", "api_total_sql"), ("sql", "target_sql"),
           ("timing", "median_ms"), ("timing", "p95_ms"), ("timing", "mean_ms"), ("timing", "max_ms")]
_PLAN_NUMBERS = re.compile(r"\s*\((?:cost|actual)[^)]*\)")


def latest_run(phase: str) -> Path:
    """해당 phase에서 가장 최근에 정상 완료된 결과 폴더."""
    runs = sorted(p for p in (RESULTS / phase).glob("*/result.json")
                  if json.loads(p.read_text(encoding="utf-8")).get("status") == "completed")
    if not runs:
        raise SystemExit(f"no completed run in {RESULTS / phase}")
    return runs[-1].parent


def load(run_dir: Path) -> dict:
    """결과 폴더의 result.json을 읽는다."""
    path = run_dir / "result.json"
    if not path.exists():
        raise SystemExit(f"result.json not found in {run_dir}")
    return json.loads(path.read_text(encoding="utf-8"))


def flatten(data, prefix=""):
    """중첩 dict를 'a.b.c' 키로 펼친다(조건 차이 비교용)."""
    if isinstance(data, dict):
        out = {}
        for key, value in data.items():
            out.update(flatten(value, f"{prefix}{key}."))
        return out
    return {prefix.rstrip("."): data}


def condition_diffs(b: dict, o: dict) -> list[str]:
    """두 실험 조건에서 값이 다른 항목 목록."""
    fb, fo = flatten(b), flatten(o)
    return [f"{k}: {fb.get(k)!r} != {fo.get(k)!r}" for k in sorted(set(fb) | set(fo)) if fb.get(k) != fo.get(k)]


def read_counts(run_dir: Path, scale: str) -> dict[str, list[str]]:
    """company_counts/<규모>.csv를 기업 ID 기준으로 읽는다."""
    path = run_dir / "company_counts" / f"{scale}.csv"
    if not path.exists():
        return {}
    with path.open(encoding="utf-8") as f:
        return {row["company_id"]: [row[k] for k in row if k != "company_id"] for row in csv.DictReader(f)}


def plan_text(run_dir: Path, scale_data: dict, normalize: bool) -> list[str]:
    """실행 계획 파일들을 이어 붙인다. normalize=True면 cost·actual 수치를 지워 계획 구조만 남긴다."""
    lines = []
    for plan in sorted(scale_data.get("plans", []), key=lambda p: (p["category"], p["table"], p["file"])):
        path = run_dir / plan["file"]
        body = path.read_text(encoding="utf-8").split("# EXPLAIN ANALYZE:\n", 1)[-1] if path.exists() else ""
        lines.append(f"## {plan['category']} / {plan['table']} x{plan['count_per_request']}")
        for line in body.splitlines():
            lines.append(_PLAN_NUMBERS.sub("", line).rstrip() if normalize else line)
    return lines


def reduction(before, after):
    """감소율(%) = (개선 전 - 개선 후) / 개선 전 × 100."""
    if before in (None, 0) or after is None:
        return None
    return round((before - after) / before * 100, 2)


def compare_scale(scale: str, bdir: Path, b: dict, odir: Path, o: dict) -> tuple[dict, str]:
    """한 규모의 비교 결과와 실행 계획 diff 텍스트를 만든다."""
    problems = []
    diffs = condition_diffs(b.get("conditions", {}), o.get("conditions", {}))
    if diffs:
        problems.append("experiment conditions differ")
    for name, data in (("baseline", b), ("optimized", o)):
        if not data.get("valid"):
            problems.append(f"{name} run invalid: {', '.join(data.get('invalid_reasons', []))}")

    bc, oc = read_counts(bdir, scale), read_counts(odir, scale)
    count_mismatch = [cid for cid in sorted(set(bc) | set(oc), key=int) if bc.get(cid) != oc.get(cid)]
    accuracy = {
        "same_response_hash": b["accuracy"]["response_hash"] == o["accuracy"]["response_hash"],
        "same_counts_hash": b["accuracy"]["counts_hash"] == o["accuracy"]["counts_hash"],
        "companies_compared": len(set(bc) | set(oc)),
        "companies_with_different_counts": len(count_mismatch),
        "different_company_ids": count_mismatch[:20],
    }
    if not (accuracy["same_response_hash"] and accuracy["same_counts_hash"] and not count_mismatch and bc):
        problems.append("API results differ between runs")
    comparable = not problems

    metrics = []
    for section, key in METRICS:
        before, after = b[section].get(key), o[section].get(key)
        metrics.append({"metric": key, "baseline": before, "optimized": after,
                        "reduction_pct": reduction(before, after) if comparable else None})

    bshape, oshape = plan_text(bdir, b, True), plan_text(odir, o, True)
    queries_b = {(d["category"], d["table"], d["digest_text"]): d["count"] for d in b["sql"]["digests"]}
    queries_o = {(d["category"], d["table"], d["digest_text"]): d["count"] for d in o["sql"]["digests"]}
    plans = {
        "plan_shape_changed": bshape != oshape,
        "removed_queries": [{"category": k[0], "table": k[1], "count": v, "digest_text": k[2]}
                            for k, v in queries_b.items() if k not in queries_o],
        "added_queries": [{"category": k[0], "table": k[1], "count": v, "digest_text": k[2]}
                          for k, v in queries_o.items() if k not in queries_b],
    }
    diff_text = "\n".join(difflib.unified_diff(
        plan_text(bdir, b, False), plan_text(odir, o, False),
        fromfile=f"baseline/{bdir.name}", tofile=f"optimized/{odir.name}", lineterm=""))
    return {
        "comparable": comparable,
        "not_comparable_reasons": problems,
        "condition_differences": diffs,
        "metrics": metrics,
        "accuracy": accuracy,
        "plans": plans,
    }, diff_text


def main() -> int:
    """비교 실행, 파일 저장, 콘솔 표 출력."""
    p = argparse.ArgumentParser(description="Compare baseline and optimized benchmark runs")
    p.add_argument("--baseline", type=Path, help="baseline run folder (default: latest completed)")
    p.add_argument("--optimized", type=Path, help="optimized run folder (default: latest completed)")
    p.add_argument("--evidence", action="store_true", help="archive a verified comparison in benchmarks/evidence")
    args = p.parse_args()

    bdir = (args.baseline or latest_run("baseline")).resolve()
    odir = (args.optimized or latest_run("optimized")).resolve()
    b, o = load(bdir), load(odir)

    warnings = []
    bgit, ogit = b["environment"]["git"], o["environment"]["git"]
    if b["scenario"] != o["scenario"]:
        raise SystemExit(f"different scenarios: {b['scenario']} vs {o['scenario']}")
    if bgit["commit_sha"] == ogit["commit_sha"] and not (bgit["dirty"] or ogit["dirty"]):
        warnings.append("baseline and optimized were run on the same commit")
    for name, g in (("baseline", bgit), ("optimized", ogit)):
        if g["dirty"]:
            warnings.append(f"{name} run had uncommitted changes")

    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    baseline_id, optimized_id = b["run_id"], o["run_id"]
    out_dir = RESULTS / "comparisons" / f"{stamp}_{baseline_id[:24]}_vs_{optimized_id[:24]}"
    report = {
        "generated_at": datetime.now().isoformat(timespec="seconds"),
        "scenario": b["scenario"],
        "baseline": {"run": bdir.relative_to(BENCH_DIR.parent).as_posix(), "run_id": baseline_id,
                     "commit_sha": bgit["commit_sha"],
                     "dirty": bgit["dirty"]},
        "optimized": {"run": odir.relative_to(BENCH_DIR.parent).as_posix(), "run_id": optimized_id,
                      "commit_sha": ogit["commit_sha"],
                      "dirty": ogit["dirty"]},
        "warnings": warnings,
        "scales": {},
    }
    files = {}
    common = sorted(set(b["scales"]) & set(o["scales"]), key=int)
    for scale in common:
        report["scales"][scale], files[f"plan_diff_{scale}.txt"] = compare_scale(
            scale, bdir, b["scales"][scale], odir, o["scales"][scale])

    rows = io.StringIO()
    w = csv.writer(rows, lineterminator="\n")
    w.writerow(["scale", "metric", "baseline", "optimized", "reduction_pct", "comparable", "reason"])
    for scale, data in report["scales"].items():
        for m in data["metrics"]:
            w.writerow([scale, m["metric"], m["baseline"], m["optimized"], m["reduction_pct"],
                        data["comparable"], "; ".join(data["not_comparable_reasons"])])
    files["comparison.csv"] = rows.getvalue()
    files["comparison.json"] = json.dumps(report, ensure_ascii=False, indent=2) + "\n"
    out_dir.mkdir(parents=True, exist_ok=True)
    for name, content in files.items():
        (out_dir / name).write_text(content, encoding="utf-8", newline="")

    for warning in warnings:
        print(f"WARNING: {warning}")
    print(f"{'scale':>6} {'metric':<14} {'baseline':>12} {'optimized':>12} {'reduction':>10}")
    for scale, data in report["scales"].items():
        for m in data["metrics"]:
            rate = f"{m['reduction_pct']}%" if m["reduction_pct"] is not None else "-"
            print(f"{scale:>6} {m['metric']:<14} {m['baseline']!s:>12} {m['optimized']!s:>12} {rate:>10}")
        acc = data["accuracy"]
        print(f"{'':>6} accuracy: response hash {'same' if acc['same_response_hash'] else 'DIFFERENT'}, "
              f"companies with different counts {acc['companies_with_different_counts']}, "
              f"plan shape {'changed' if data['plans']['plan_shape_changed'] else 'unchanged'}")
        if not data["comparable"]:
            print(f"{'':>6} NOT COMPARABLE: {'; '.join(data['not_comparable_reasons'])}")
            for d in data["condition_differences"][:10]:
                print(f"{'':>8}{d}")
    missing = sorted(set(b["scales"]) ^ set(o["scales"]), key=int)
    if missing:
        print(f"scales present in only one run (skipped): {', '.join(missing)}")
    print(f"\ncomparison: {out_dir.relative_to(BENCH_DIR.parent)}")
    if args.evidence:
        try:
            archived = archive_evidence(BENCH_DIR, bdir, odir, out_dir)
        except (ValueError, OSError) as error:
            print(f"evidence not saved: {error}", file=sys.stderr)
            return 1
        print(f"evidence: {archived.relative_to(BENCH_DIR.parent)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
