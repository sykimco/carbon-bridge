from src.data_loader import (
    load_data,
    load_split_data,
    split_files_exist
)

from src.inspect_data import inspect_data
from src.preprocess import preprocess
from src.split_data import split_data
from src.train import train, train_with_context
from src.evaluate import evaluate


def prepare_datasets():

    if split_files_exist():

        print("\n=== 기존 분할 데이터 로딩 ===")

        return load_split_data()

    print("\n=== 신규 데이터 준비 ===")

    raw_df = load_data()

    inspect_data(raw_df)

    processed_df = preprocess(raw_df)

    return split_data(processed_df)


def main():

    train_df, val_df, test_df = prepare_datasets()

    # EXP-001: 피신고자 발언만
    baseline_id = "exp001_baseline"

    baseline_model = train(
        train_df,
        experiment_id=baseline_id
    )

    baseline_result = evaluate(
        baseline_model,
        val_df,
        experiment_id=baseline_id
    )

    # EXP-002: 신고자 문맥 포함
    context_id = "exp002_context"

    context_model = train_with_context(
        train_df,
        experiment_id=context_id
    )

    context_result = evaluate(
        context_model,
        val_df,
        experiment_id=context_id,
        feature_columns=[
            "reported_text",
            "reporter_text"
        ]
    )

    print("\n=== 모델 성능 비교 ===")

    print(
        "Baseline Macro F1:",
        baseline_result["macro_f1"]
    )

    print(
        "Context Macro F1:",
        context_result["macro_f1"]
    )

    print(
        "Macro F1 변화:",
        context_result["macro_f1"]
        - baseline_result["macro_f1"]
    )


if __name__ == "__main__":
    main()