#데이터 준비

from src.config import (
    DATA_VERSION,
    PREVIOUS_DATA_VERSION,
    INPUT_PATH
)

from src.validate_data import read_jsonl, validate_data
from src.merge_data import merge_data

from src.data_loader import (
    load_data,
    load_split_data,
    split_files_exist
)

from src.inspect_data import inspect_data
from src.preprocess import preprocess
from src.split_data import split_data


def prepare_data():

    print(f"\n=== Dataset {DATA_VERSION} 준비 시작 ===")

    # 1. 이미 준비된 데이터가 존재하는지 확인
    if split_files_exist():

        print("이미 준비된 데이터셋이 존재합니다.")
        print("기존 분할 데이터를 재사용합니다.")

        return load_split_data()

    # 2. 병합된 원본 데이터가 없는 경우
    if not INPUT_PATH.is_file():

        if PREVIOUS_DATA_VERSION is None:

            raise FileNotFoundError(
                f"원본 데이터가 존재하지 않습니다: {INPUT_PATH}"
            )

        print("\n=== 신규 데이터 병합 ===")

        merge_data()

    # 3. 원본 데이터 검증
    records = read_jsonl(INPUT_PATH)

    validate_data(
        records,
        source=DATA_VERSION
    )

    # 4. 원본 데이터 로딩
    raw_df = load_data()

    # 5. 데이터 확인
    inspect_data(raw_df)

    # 6. 전처리
    processed_df = preprocess(raw_df)

    # 7. 데이터 분할
    train_df, val_df, test_df = split_data(
        processed_df
    )

    print(f"\n=== Dataset {DATA_VERSION} 준비 완료 ===")

    return train_df, val_df, test_df


if __name__ == "__main__":
    prepare_data()