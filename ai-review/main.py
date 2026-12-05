from src.data_loader import load_data
from src.inspect_data import inspect_data
from src.preprocess import preprocess
from src.split_data import split_data
from src.train import train, train_with_context
from src.evaluate import evaluate


def main():

    raw_df = load_data()

    inspect_data(raw_df)

    processed_df = preprocess(raw_df)

    train_df, val_df, test_df = split_data(
        processed_df
    )

    # EXP-001: 피신고자 발언만
    baseline_model = train(train_df)

    baseline_result = evaluate(
        baseline_model,
        val_df,
        name="baseline_validation"
    )

    # EXP-002: 신고자 문맥 포함
    context_model = train_with_context(train_df)

    context_result = evaluate(
        context_model,
        val_df,
        name="context_validation",
        feature_columns=[
            "reported_text",
            "reporter_text"
        ]
    )

    print("\n=== 모델 성능 비교 ===")

    print("Baseline:", baseline_result)
    print("Context:", context_result)

    print(
        "Macro F1 변화:",
        context_result["macro_f1"]
        - baseline_result["macro_f1"]
    )


if __name__ == "__main__":
    main()