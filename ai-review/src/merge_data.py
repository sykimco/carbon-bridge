import json
from collections import Counter

from src.config import (
    BASE_DIR,
    DATA_VERSION,
    PREVIOUS_DATA_VERSION,
    RAW_DIR,
    INPUT_PATH,
    PROCESSED_DIR,
    LABELS
)

from src.validate_data import (
    read_jsonl,
    validate_data
)


BATCH_DIR = RAW_DIR / "batches"


def merge_data():

    # 1. 데이터 버전 검사
    if PREVIOUS_DATA_VERSION is None:
        raise ValueError(
            "이전 데이터 버전이 설정되지 않았습니다."
        )

    if DATA_VERSION == PREVIOUS_DATA_VERSION:
        raise ValueError(
            "현재 버전과 이전 버전이 동일합니다."
        )

    # 2. 기존 결과물 덮어쓰기 방지
    if INPUT_PATH.exists():
        raise FileExistsError(
            f"이미 병합된 데이터가 존재합니다: {INPUT_PATH}"
        )

    if any(
        (PROCESSED_DIR / f"{name}.jsonl").exists()
        for name in ("train", "validation", "test")
    ):
        raise FileExistsError(
            "현재 버전의 분할 데이터가 이미 존재합니다."
        )

    # 3. 이전 데이터 경로
    previous_path = (
        BASE_DIR
        / "data"
        / "raw"
        / PREVIOUS_DATA_VERSION
        / "conversations.jsonl"
    )

    # 4. 신규 배치 파일 검색
    batch_files = sorted(
        BATCH_DIR.glob("*.jsonl")
    )

    if not batch_files:
        raise FileNotFoundError(
            f"배치 파일이 없습니다: {BATCH_DIR}"
        )

    # 5. 기존 데이터 로딩 및 검증
    records = read_jsonl(previous_path)

    validate_data(
        records,
        source=PREVIOUS_DATA_VERSION
    )

    previous_count = len(records)

    print("\n=== 기존 데이터 로딩 ===")
    print("기존 데이터 개수:", previous_count)

    # 6. 배치별 로딩 및 검증
    for batch_path in batch_files:

        batch_records = read_jsonl(batch_path)

        validate_data(
            batch_records,
            source=batch_path.name
        )

        records.extend(batch_records)

    # 7. 병합된 전체 데이터 검증
    print("\n=== 전체 데이터 검증 ===")

    validate_data(
        records,
        source="merged_dataset"
    )

    label_counts = Counter(
        record["label"]
        for record in records
    )

    if set(label_counts) != set(LABELS):
        raise ValueError(
            "전체 데이터의 라벨 구성이 올바르지 않습니다."
        )

    # 8. JSONL 변환
    jsonl = "".join(
        json.dumps(
            record,
            ensure_ascii=False,
            allow_nan=False
        ) + "\n"
        for record in records
    )

    # 9. 최종 데이터 저장
    RAW_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    with INPUT_PATH.open("x", encoding="utf-8") as f:

        f.write(jsonl)

    # 10. 결과 출력
    print("\n=== 데이터 병합 완료 ===")

    print("기존 데이터:", previous_count)
    print("신규 데이터:", len(records) - previous_count)
    print("전체 데이터:", len(records))
    print("배치 파일 수:", len(batch_files))

    print("\n=== 라벨별 분포 ===")

    for label in LABELS:
        print(f"{label}: {label_counts[label]}개")

    print("\n저장 경로:", INPUT_PATH)

    return records


if __name__ == "__main__":
    merge_data()