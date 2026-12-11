# 학습된 신고 분류 모델의 성능을 평가하고, 점수와 오분류 사례를 저장하는 파일

import json

import pandas as pd

from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score
)

from src.config import REPORT_DIR, LABELS, DATA_VERSION


def get_report_paths(experiment_id, name):

    REPORT_DIR.mkdir(parents=True, exist_ok=True)

    error_path = (
        REPORT_DIR
        / f"{experiment_id}_{name}_errors.csv"
    )

    metrics_path = (
        REPORT_DIR
        / f"{experiment_id}_{name}_metrics.json"
    )

    if error_path.exists() or metrics_path.exists():
        raise FileExistsError(
            f"이미 존재하는 평가 결과입니다: "
            f"{experiment_id}_{name}"
        )

    return error_path, metrics_path


def evaluate(
    model,
    dataset,
    experiment_id,
    name="validation",
    feature_columns=None
):

    error_path, metrics_path = get_report_paths(
        experiment_id,
        name
    )

    # 1. 입력 데이터 및 정답 준비
    if feature_columns is None:
        X = dataset["reported_text"]
    else:
        X = dataset[feature_columns]

    y_true = dataset["label"]

    # 2. 모델 예측
    y_pred = model.predict(X)

    # 3. 평가 지표 계산
    accuracy = accuracy_score(y_true, y_pred)

    macro_f1 = f1_score(
        y_true,
        y_pred,
        labels=LABELS,
        average="macro",
        zero_division=0
    )

    report = classification_report(
        y_true,
        y_pred,
        labels=LABELS,
        output_dict=True,
        zero_division=0
    )

    matrix = confusion_matrix(
        y_true,
        y_pred,
        labels=LABELS
    )

    # 4. 평가 결과 출력
    print(f"\n=== {experiment_id} {name} 평가 ===")
    print("Accuracy:", accuracy)
    print("Macro F1:", macro_f1)

    print("\n=== 유형별 평가 ===")

    print(
        pd.DataFrame(report).transpose().round(4)
    )

    print("\n=== Confusion Matrix ===")

    print(
        pd.DataFrame(
            matrix,
            index=LABELS,
            columns=LABELS
        )
    )

    # 5. 오분류 데이터 추출
    results = dataset.copy()
    results["predicted_label"] = y_pred

    errors = results[
        results["label"] != results["predicted_label"]
    ]

    # 6. 오분류 데이터 저장
    errors[
        [
            "report_id",
            "reported_text",
            "reporter_text",
            "report_type",
            "label",
            "predicted_label"
        ]
    ].to_csv(
        error_path,
        index=False,
        encoding="utf-8-sig"
    )

    # 7. 평가 지표 구성
    metrics = {
        "dataset_version": DATA_VERSION,
        "experiment_id": experiment_id,
        "dataset": name,
        "feature_columns": (
            ["reported_text"]
            if feature_columns is None
            else feature_columns
        ),
        "sample_count": len(dataset),
        "error_count": len(errors),
        "accuracy": float(accuracy),
        "macro_f1": float(macro_f1),
        "classification_report": report,
        "confusion_matrix": {
            "labels": LABELS,
            "matrix": matrix.tolist()
        }
    }

    # 8. 평가 지표 JSON 저장
    with metrics_path.open("w", encoding="utf-8") as f:

        json.dump(
            metrics,
            f,
            ensure_ascii=False,
            indent=4
        )

    print("\n오분류 개수:", len(errors))
    print("오분류 저장 경로:", error_path)
    print("평가 지표 저장 경로:", metrics_path)

    return metrics