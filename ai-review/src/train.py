import joblib

from sklearn.pipeline import Pipeline
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression

from sklearn.compose import ColumnTransformer

from src.config import MODEL_DIR, RANDOM_STATE

def get_model_path(experiment_id):

    MODEL_DIR.mkdir(parents=True, exist_ok=True)

    model_path = MODEL_DIR / f"{experiment_id}.joblib"

    if model_path.exists():
        raise FileExistsError(
            f"이미 존재하는 실험 모델입니다: {model_path}"
        )

    return model_path

def save_model(model, model_path):

    joblib.dump(model, model_path)

    print("모델 저장 경로:", model_path)

def train(train_df, experiment_id):

    model_path = get_model_path(experiment_id)

    X_train = train_df["reported_text"]
    y_train = train_df["label"]

    model = Pipeline([
        (
            "tfidf",
            TfidfVectorizer(
                analyzer="char",
                ngram_range=(2, 5),
                min_df=1,
                sublinear_tf=True
            )
        ),
        (
            "classifier",
            LogisticRegression(
                max_iter=1000,
                random_state=RANDOM_STATE
            )
        )
    ])

    print(f"\n=== {experiment_id} 학습 시작 ===")

    model.fit(X_train, y_train)

    print("=== 모델 학습 완료 ===")
    print("학습 데이터:", len(X_train))
    print(
        "학습된 특징 개수:",
        len(model.named_steps["tfidf"].get_feature_names_out())
    )

    save_model(model, model_path)

    return model


def train_with_context(train_df, experiment_id):

    model_path = get_model_path(experiment_id)

    X_train = train_df[
        ["reported_text", "reporter_text"]
    ]

    y_train = train_df["label"]

    features = ColumnTransformer(
        transformers=[
            (
                "reported",
                TfidfVectorizer(
                    analyzer="char",
                    ngram_range=(2, 5),
                    min_df=1,
                    sublinear_tf=True
                ),
                "reported_text"
            ),
            (
                "reporter",
                TfidfVectorizer(
                    analyzer="char",
                    ngram_range=(2, 5),
                    min_df=1,
                    sublinear_tf=True
                ),
                "reporter_text"
            )
        ],
        remainder="drop"
    )

    model = Pipeline([
        ("features", features),
        (
            "classifier",
            LogisticRegression(
                max_iter=1000,
                random_state=RANDOM_STATE
            )
        )
    ])

    print("\n=== 문맥 포함 모델 학습 시작 ===")

    model.fit(X_train, y_train)

    feature_names = (
        model.named_steps["features"]
        .get_feature_names_out()
    )

    print("=== 모델 학습 완료 ===")
    print("학습 데이터:", len(X_train))
    print("학습된 특징 개수:", len(feature_names))

    save_model(model, model_path)

    print("모델 저장 경로:", model_path)

    return model
