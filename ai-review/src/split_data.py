from itertools import combinations

import pandas as pd
from sklearn.model_selection import GroupShuffleSplit

from src.config import (
    BASE_DIR,
    PROCESSED_DIR,
    PREVIOUS_DATA_VERSION,
    RANDOM_STATE,
    LABELS
)

from src.data_loader import (
    SPLIT_NAMES,
    load_split_data,
    split_files_exist
)

def create_group_split(df):

    if df["scenario_id"].nunique() < 4:
        raise ValueError(
            "신규 시나리오 그룹이 너무 적습니다."
        )

    # 1차 분리: Train 70%, Temporary 30%
    splitter = GroupShuffleSplit(
        n_splits=1,
        test_size=0.3,
        random_state=RANDOM_STATE
    )

    train_idx, temp_idx = next(
        splitter.split(
            df,
            groups=df["scenario_id"]
        )
    )

    train_df = df.iloc[train_idx].copy()
    temp_df = df.iloc[temp_idx].copy()

    # 2차 분리: Validation 15%, Test 15%
    splitter = GroupShuffleSplit(
        n_splits=1,
        test_size=0.5,
        random_state=RANDOM_STATE
    )

    val_idx, test_idx = next(
        splitter.split(
            temp_df,
            groups=temp_df["scenario_id"]
        )
    )

    return {
        "train": train_df,
        "validation": temp_df.iloc[val_idx].copy(),
        "test": temp_df.iloc[test_idx].copy()
    }

def load_previous_assignments(df):

    if PREVIOUS_DATA_VERSION is None:
        return {}

    previous_dir = (
        BASE_DIR
        / "data"
        / "processed"
        / PREVIOUS_DATA_VERSION
    )

    previous_datasets = load_split_data(
        previous_dir
    )

    assignments = {}

    current_samples = df.set_index("sample_id")

    for name, dataset in zip(
        SPLIT_NAMES,
        previous_datasets
    ):

        previous_samples = dataset.set_index(
            "sample_id"
        )

        missing = (
            set(previous_samples.index)
            - set(current_samples.index)
        )

        if missing:
            raise ValueError(
                f"기존 {name} 샘플 누락: {missing}"
            )

        columns = [
            "scenario_id",
            "conversation_id"
        ]

        # 기존 검증 및 테스트 데이터 변경 방지
        if name in ("validation", "test"):

            columns += [
                "messages",
                "reporter_id",
                "reported_id",
                "report_type",
                "report_reason",
                "reported_text",
                "reporter_text",
                "label"
            ]

        old = previous_samples[columns]

        current = current_samples.loc[
            old.index, columns
        ]

        if old.to_dict("index") != current.to_dict("index"):
            raise ValueError(
                f"기존 {name} 데이터가 변경되었습니다."
            )

        for scenario_id in dataset["scenario_id"].unique():

            if scenario_id in assignments:
                raise ValueError(
                    f"이전 데이터 그룹 중복: {scenario_id}"
                )

            assignments[scenario_id] = name

    return assignments

def validate_splits(datasets):

    for left, right in combinations(
        datasets.values(), 2
    ):

        for column in (
            "sample_id",
            "scenario_id",
            "conversation_id",
            "reported_text"
        ):

            duplicated = (
                set(left[column])
                & set(right[column])
            )

            if duplicated:
                raise ValueError(
                    f"분할 간 데이터 중복: {column}"
                )

    for name, dataset in datasets.items():

        if dataset.empty:
            raise ValueError(
                f"{name}: 데이터가 비어 있습니다."
            )

        if set(dataset["label"]) != set(LABELS):
            raise ValueError(
                f"{name}: 라벨 구성이 올바르지 않습니다."
            )

def split_data(df):

    # 기존 분할 파일 덮어쓰기 방지
    if split_files_exist():
        raise FileExistsError(
            "현재 버전의 분할 데이터가 이미 존재합니다."
        )

    # 필수 식별자 검사
    for column in (
        "sample_id",
        "scenario_id",
        "conversation_id"
    ):

        if df[column].isna().any():
            raise ValueError(
                f"{column}이 누락되었습니다."
            )

    if df["sample_id"].duplicated().any():
        raise ValueError(
            "sample_id가 중복되었습니다."
        )

    # 동일 협의방은 동일 그룹이어야 함
    if df.groupby("conversation_id")[
        "scenario_id"
    ].nunique().gt(1).any():

        raise ValueError(
            "동일 협의방의 시나리오 그룹이 다릅니다."
        )

    # 1. 이전 그룹의 분할 정보 가져오기
    previous_assignments = (
        load_previous_assignments(df)
    )

    # 2. 기존 그룹의 소속 확인
    assigned = df["scenario_id"].map(
        previous_assignments
    )

    # 3. 기존 그룹 분리
    datasets = {}

    for name in SPLIT_NAMES:

        datasets[name] = df[
            assigned == name
        ].copy()

    # 4. 신규 그룹 추출
    new_df = df[
        assigned.isna()
    ].copy()

    # 5. 신규 그룹 분리 및 병합
    if not new_df.empty:

        new_datasets = create_group_split(
            new_df
        )

        for name in SPLIT_NAMES:

            datasets[name] = pd.concat(
                [
                    datasets[name],
                    new_datasets[name]
                ],
                ignore_index=True
            )

    # 6. 데이터 누수 검사
    validate_splits(datasets)

    # 7. 분할 데이터 저장
    PROCESSED_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    for name, dataset in datasets.items():

        dataset.to_json(
            PROCESSED_DIR / f"{name}.jsonl",
            orient="records",
            lines=True,
            force_ascii=False
        )

    # 8. 결과 출력
    print("\n=== 데이터 분리 완료 ===")

    for name, dataset in datasets.items():
        print(f"{name}: {len(dataset)}개")

    print("\n=== 라벨별 분포 ===")

    print(pd.DataFrame({
        name: dataset["label"].value_counts()
        for name, dataset in datasets.items()
    }))

    return (
        datasets["train"],
        datasets["validation"],
        datasets["test"]
    )