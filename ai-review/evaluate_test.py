import joblib

from src.config import MODEL_DIR
from src.data_loader import load_split_data
from src.evaluate import evaluate


EXPERIMENT_ID = "exp002_context"


def main():
    model_path = MODEL_DIR / f"{EXPERIMENT_ID}.joblib"

    if not model_path.is_file():
        raise FileNotFoundError(f"학습된 모델이 없습니다: {model_path}")

    model = joblib.load(model_path)
    _, _, test_df = load_split_data()

    evaluate(
        model,
        test_df,
        experiment_id=EXPERIMENT_ID,
        name="test",
        feature_columns=["reported_text", "reporter_text"],
    )


if __name__ == "__main__":
    main()