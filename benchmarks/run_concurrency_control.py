"""락·제약 유무를 바꿔 동시성 대조 실험 A/B/C를 연속 실행한다.

A: 잠금 없음 + 제약 없음  -> 중복 합의가 실제로 저장되는지 본다.
B: 잠금 없음 + 제약 있음  -> 중복은 막히지만 DB 제약 오류로 드러나는지 본다.
C: 비관적 잠금 + 제약 있음 -> 현재 운영 구조. 중복·누락 0건을 확인한다.

조건마다 스키마를 새로 만들고 같은 시나리오·반복 횟수로 돌린다.
잠금 유무만 다르게 두기 위해 지연(--race-window-ms)은 세 조건에 똑같이 적용한다.
"""
from __future__ import annotations

import argparse

from run_concurrency import CONFIG_PATH, run_experiment

CONDITIONS = (
    ("A", "none", "off"),
    ("B", "none", "on"),
    ("C", "pessimistic", "on"),
)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--iterations", type=int, default=100,
                        help="조건별 실험 반복 횟수 (기본 100)")
    parser.add_argument("--race-window-ms", type=int, default=50,
                        help="조회와 저장 사이 지연(ms). 중복이 재현되지 않으면 올린다")
    parser.add_argument("--only", choices=[name for name, _, _ in CONDITIONS],
                        help="한 조건만 실행")
    args = parser.parse_args()
    if args.iterations < 1 or args.race_window_ms < 0:
        parser.error("--iterations는 1 이상, --race-window-ms는 0 이상이어야 합니다")

    exit_code = 0
    for name, locking, constraints in CONDITIONS:
        if args.only and args.only != name:
            continue
        print(f"\n=== 조건 {name}: locking={locking} constraints={constraints} "
              f"race_window_ms={args.race_window_ms} ===", flush=True)
        result = run_experiment(CONFIG_PATH, args.iterations, locking=locking,
                                race_window_ms=args.race_window_ms, constraints=constraints)
        if result != 0:
            exit_code = result
    return exit_code


if __name__ == "__main__":
    raise SystemExit(main())
