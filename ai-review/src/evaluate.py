from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score
)

import json

import pandas as pd

from src.config import REPORT_DIR, LABELS

def evaluate(
    model,
    dataset,
    experiment_id,
    name="validation",
    feature_columns=None
    ):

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
            f"이미 존재하는 평가 결과입니다: {experiment_id}_{name}"
        )

    if feature_columns is None:
        X = dataset["reported_text"]
    else:
        X = dataset[feature_columns]

    y_true = dataset["label"]

    y_pred = model.predict(X)

    accuracy = accuracy_score(y_true, y_pred)

    macro_f1 = f1_score(
        y_true,
        y_pred,
        labels=LABELS,
        average="macro",
        zero_division=0
    )

    print(f"\n=== {name} 모델 평가 ===")
    print("Accuracy:", accuracy)
    print("Macro F1:", macro_f1)

    print("\n=== 유형별 평가 ===")

    print(
        classification_report(
            y_true,
            y_pred,
            labels=LABELS,
            zero_division=0
        )
    )

    matrix = confusion_matrix(
        y_true,
        y_pred,
        labels=LABELS
    )

    print("\n=== Confusion Matrix ===")

    print(
        pd.DataFrame(
            matrix,
            index=LABELS,
            columns=LABELS
        )
    )

    # 오분류 데이터 추출
    results = dataset.copy()
    results["predicted_label"] = y_pred

    errors = results[
        results["label"] != results["predicted_label"]
    ]

    REPORT_DIR.mkdir(parents=True, exist_ok=True)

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

    print("\n오분류 개수:", len(errors))

    metrics = {
        "experiment_id": experiment_id,
        "dataset": name,
        "accuracy": float(accuracy),
        "macro_f1": float(macro_f1),
        "sample_count": len(dataset),
        "error_count": len(errors),
        "classification_report": classification_report(
            y_true,
            y_pred,
            labels=LABELS,
            output_dict=True,
            zero_division=0
        ),
        "confusion_matrix": {
            "labels": LABELS,
            "matrix": matrix.tolist()
        }
    }

    with metrics_path.open("w", encoding="utf-8") as f:
        json.dump(
            metrics,
            f,
            ensure_ascii=False,
            indent=4
        )

    print("오분류 개수:", len(errors))
    print("평가 결과 저장:", metrics_path)

    return metrics