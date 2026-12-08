from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent.parent

# 데이터셋 설정
DATA_VERSION = "v0.2"
PREVIOUS_DATA_VERSION = "v0.1"

RANDOM_STATE = 42

LABELS = [
    "FRAUD",
    "SPAM",
    "ABUSE",
    "IMPERSONATION",
    "OTHER",
    "NONE"
]

# 원본 데이터
RAW_DIR = BASE_DIR / "data" / "raw" / DATA_VERSION
INPUT_PATH = RAW_DIR / "conversations.jsonl"

# 전처리 데이터
PROCESSED_DIR = (
    BASE_DIR / "data" / "processed" / DATA_VERSION
)

OUTPUT_PATH = PROCESSED_DIR / "preprocessed.jsonl"

# 모델 및 평가 결과
MODEL_DIR = BASE_DIR / "models" / DATA_VERSION
REPORT_DIR = BASE_DIR / "reports" / DATA_VERSION