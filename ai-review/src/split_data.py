from itertools import combinations

import pandas as pd
from sklearn.model_selection import GroupShuffleSplit

from src.preprocess import PROCESSED_DIR


def split_data(df):

    # 동일 협의방은 동일 시나리오 그룹에 속해야 함
    if df.groupby("conversation_id")["scenario_id"].nunique().gt(1).any():
        raise ValueError("협의방의 시나리오 그룹이 일치하지 않습니다.")

    # 1차 분리: Train 70%, Temporary 30%
    splitter = GroupShuffleSplit(
        n_splits=1,
        test_size=0.3,
        random_state=42
    )

    train_idx, temp_idx = next(
        splitter.split(
            df,
            groups=df["scenario_id"]
        )
    )

    train_df = df.iloc[train_idx].copy()
    temp_df = df.iloc[temp_idx].copy()

    # 2차 분리: Temporary를 Validation과 Test로 분리
    splitter = GroupShuffleSplit(
        n_splits=1,
        test_size=0.5,
        random_state=42
    )

    val_idx, test_idx = next(
        splitter.split(
            temp_df,
            groups=temp_df["scenario_id"]
        )
    )

    val_df = temp_df.iloc[val_idx].copy()
    test_df = temp_df.iloc[test_idx].copy()

    datasets = {
        "train": train_df,
        "validation": val_df,
        "test": test_df
    }

    # 데이터 누수 및 라벨 누락 검사
    for left, right in combinations(datasets.values(), 2):

        for column in ("scenario_id", "conversation_id", "reported_text"):
            if set(left[column]) & set(right[column]):
                raise ValueError(f"데이터 중복 발견: {column}")

    for name, dataset in datasets.items():

        if set(dataset["label"]) != set(df["label"]):
            raise ValueError(f"{name}: 일부 라벨이 누락되었습니다.")

    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)

    for name, dataset in datasets.items():

        dataset.to_json(
            PROCESSED_DIR / f"{name}.jsonl",
            orient="records",
            lines=True,
            force_ascii=False
        )

    print("\n=== 데이터 분리 완료 ===")
    print("Train:", len(train_df))
    print("Validation:", len(val_df))
    print("Test:", len(test_df))

    print("\n=== 라벨별 분포 ===")

    print(pd.DataFrame({
        name: dataset["label"].value_counts()
        for name, dataset in datasets.items()
    }))

    return train_df, val_df, test_df