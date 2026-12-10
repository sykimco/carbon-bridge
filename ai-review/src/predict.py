from functools import lru_cache

import joblib
import pandas as pd

from src.config import DATA_VERSION, MODEL_DIR
from src.preprocess import extract_messages


EXPERIMENT_ID = "exp002_context"
MODEL_PATH = MODEL_DIR / f"{EXPERIMENT_ID}.joblib"


@lru_cache(maxsize=1)
def load_model():
    if not MODEL_PATH.is_file():
        raise FileNotFoundError(f"학습된 모델이 없습니다: {MODEL_PATH}")

    # 직접 학습해 저장한 신뢰할 수 있는 모델 파일만 불러온다.
    return joblib.load(MODEL_PATH)


def predict_report(messages, reporter_id, reported_id):
    features = extract_messages(
        messages=messages,
        reporter_id=reporter_id,
        reported_id=reported_id,
    )

    if not features["reported_text"]:
        raise ValueError("피신고자 발언이 없어 분석할 수 없습니다.")

    model_input = pd.DataFrame([{
        "reported_text": features["reported_text"],
        "reporter_text": features["reporter_text"],
    }])

    model = load_model()
    probabilities = model.predict_proba(model_input)[0]
    predicted_label = str(model.predict(model_input)[0])

    class_probabilities = {
        str(label): float(probability)
        for label, probability in zip(model.classes_, probabilities)
    }

    return {
        "predicted_label": predicted_label,
        "prediction_score": class_probabilities[predicted_label],
        "class_probabilities": class_probabilities,
        "model_version": f"{DATA_VERSION}/{EXPERIMENT_ID}",
        "review_required": True,
    }