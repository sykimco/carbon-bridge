import joblib

from sklearn.pipeline import Pipeline
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression

from sklearn.compose import ColumnTransformer
from src.preprocess import BASE_DIR, DATA_VERSION


MODEL_PATH = (
    BASE_DIR / "models" / f"baseline_{DATA_VERSION}.joblib"
)


def train(train_df):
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
                random_state=42
            )
        )
    ])

    print("\n=== 기본 모델 학습 시작 ===")
    model.fit(X_train, y_train)

    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, MODEL_PATH)

    print("=== 기본 모델 학습 완료 ===")
    print("학습 데이터:", len(X_train))
    print("학습된 특징 개수:", len(model.named_steps["tfidf"].get_feature_names_out()))
    print("모델 저장 경로:", MODEL_PATH)

    return model


def train_with_context(train_df):
    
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
                random_state=42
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

    model_path = (
        BASE_DIR / "models"
        / f"context_{DATA_VERSION}.joblib"
    )

    model_path.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    joblib.dump(model, model_path)

    print("모델 저장 경로:", model_path)

    return model
