import pandas as pd

from src.preprocess import INPUT_PATH


def inspect_data(df):
    print("=== 데이터 미리보기 ===")
    print(df.head())

    print("\n=== 전체 데이터 개수 ===")
    print(len(df))

    print("\n=== 라벨별 데이터 개수 ===")
    print(df["label"].value_counts())

    sample = df.iloc[0]

    print("\n=== 첫 번째 신고 정보 ===")
    print("신고 ID:", sample["report_id"])
    print("샘플 ID:", sample["sample_id"])
    print("신고자:", sample["reporter_id"])
    print("피신고자:", sample["reported_id"])
    print("신고 유형:", sample["report_type"])
    print("신고 사유:", sample["report_reason"])
    print("정답 라벨:", sample["label"])

    print("\n=== 발언자 구분 ===")

    for message in sample["messages"]:
        sender = message["sender"]

        if sender == sample["reported_id"]:
            role = "피신고자"

        elif sender == sample["reporter_id"]:
            role = "신고자"

        else:
            role = "기타"

        print(f"[{role}] {message['content']}")