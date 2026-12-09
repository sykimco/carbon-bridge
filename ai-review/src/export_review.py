import json
import random
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

INPUT_PATH = (
    BASE_DIR / "data/processed/v0.2/train.jsonl"
)

OUTPUT_PATH = (
    BASE_DIR / "data/raw/v0.3/review/pilot_input.jsonl"
)

LABELS = [
    "FRAUD",
    "IMPERSONATION",
    "ABUSE",
    "SPAM",
    "OTHER",
    "NONE"
]

SAMPLE_SIZE = 10
RANDOM_STATE = 42


def export_review():
    with INPUT_PATH.open(
        encoding="utf-8-sig"
    ) as file:
        records = [
            json.loads(line)
            for line in file
            if line.strip()
        ]

    rng = random.Random(RANDOM_STATE)
    samples = []

    for label in LABELS:
        candidates = [
            record
            for record in records
            if record["label"] == label
        ]

        samples.extend(
            rng.sample(candidates, SAMPLE_SIZE)
        )

    rng.shuffle(samples)

    OUTPUT_PATH.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    with OUTPUT_PATH.open(
        "x", encoding="utf-8"
    ) as file:

        for sample in samples:
            review_data = {
                "sample_id": sample["sample_id"],
                "report_id": sample["report_id"],
                "reporter_id": sample["reporter_id"],
                "reported_id": sample["reported_id"],
                "messages": sample["messages"]
            }

            file.write(
                json.dumps(
                    review_data,
                    ensure_ascii=False
                ) + "\n"
            )

    print(f"검수 데이터: {len(samples)}개")
    print(f"저장 경로: {OUTPUT_PATH}")


if __name__ == "__main__":
    export_review()