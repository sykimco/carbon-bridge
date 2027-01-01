import os

API_KEY = os.environ.get("AI_REVIEW_API_KEY")
if not API_KEY:
    raise RuntimeError("AI_REVIEW_API_KEY 환경변수가 필요합니다.")

OLLAMA_ENABLED = os.environ.get("AI_REVIEW_OLLAMA_ENABLED", "false").lower() == "true"
OLLAMA_URL = os.environ.get("OLLAMA_URL", "http://127.0.0.1:11434").rstrip("/")
QWEN3_TOKENIZER_PATH = os.environ.get(
    "QWEN3_TOKENIZER_PATH",
    "/app/qwen3-tokenizer.json",
)

OLLAMA_MODEL = "qwen3:4b"
CHAT_TOKEN_BUDGET = 4_000