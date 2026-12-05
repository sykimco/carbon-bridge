from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score
)

import pandas as pd

from src.preprocess import BASE_DIR


REPORT_DIR = BASE_DIR / "reports"

LABELS = [
    "FRAUD",
    "SPAM",
    "ABUSE",
    "IMPERSONATION",
    "OTHER",
    "NONE"
]


def evaluate(
    model, 
    dataset, 
    name="validation", 
    feature_columns=None
    ):
    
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
        REPORT_DIR / f"{name}_errors.csv",
        index=False,
        encoding="utf-8-sig"
    )

    print("\n오분류 개수:", len(errors))

    return {
        "accuracy": accuracy,
        "macro_f1": macro_f1
    }