from src.data_loader import load_split_data

from src.train import train, train_with_context
from src.evaluate import evaluate


def main():

    # 1. 준비된 데이터 로딩
    train_df, val_df, test_df = load_split_data()

    # 2. EXP-001: 피신고자 발언만 사용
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

    # 3. EXP-002: 신고자 문맥 포함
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

    # 4. 모델 성능 비교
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