from pathlib import Path

import pandas as pd


BASE_DIR = Path(__file__).resolve().parent.parent

DATA_VERSION = "v0.1"

INPUT_PATH = (
    BASE_DIR / "data" / "raw"
    / DATA_VERSION / "conversations.jsonl"
)

PROCESSED_DIR = (
    BASE_DIR / "data" / "processed" / DATA_VERSION
)

OUTPUT_PATH = PROCESSED_DIR / "preprocessed.jsonl"


def extract_messages(messages, reporter_id, reported_id):

    if pd.isna(reporter_id) or pd.isna(reported_id):
        raise ValueError("기업 식별자가 누락되었습니다.")

    if reporter_id == reported_id:
        raise ValueError("신고자와 피신고자가 동일합니다.")

    reported_messages = []
    reporter_messages = []

    for message in messages:
        sender_id = message["sender"]
        content = message["content"].strip()

        if not content:
            continue

        if sender_id == reported_id:
            reported_messages.append(content)

        elif sender_id == reporter_id:
            reporter_messages.append(content)

    return {
        "reported_text": "\n".join(reported_messages),
        "reporter_text": "\n".join(reporter_messages)
    }


def preprocess(df):

    records = []

    for sample in df.to_dict(orient="records"):

        features = extract_messages(
            messages=sample["messages"],
            reporter_id=sample["reporter_id"],
            reported_id=sample["reported_id"]
        )

        if not features["reported_text"]:
            raise ValueError(
                f"피신고자 발언 없음: {sample['sample_id']}"
            )

        records.append({
            **sample,
            **features
        })

    processed_df = pd.DataFrame(records)

    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)

    processed_df.to_json(
        OUTPUT_PATH,
        orient="records",
        lines=True,
        force_ascii=False
    )

    print("\n=== 전처리 완료 ===")
    print("데이터 개수:", len(processed_df))
    print("필드 개수:", len(processed_df.columns))
    print("저장 경로:", OUTPUT_PATH)

    return processed_df