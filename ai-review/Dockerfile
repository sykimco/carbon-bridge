FROM python:3.13-slim AS runtime

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

COPY requirements.txt .
RUN python -m pip install --no-cache-dir -r requirements.txt
RUN python -c "from urllib.request import urlretrieve; urlretrieve('https://huggingface.co/Qwen/Qwen3-4B/resolve/1cfa9a7208912126459214e8b04321603b3df60c/tokenizer.json', '/app/qwen3-tokenizer.json')"

COPY api/ ./api/
COPY src/ ./src/

CMD ["python", "-m", "uvicorn", "api.main:app", "--host", "0.0.0.0", "--port", "8000"]

FROM runtime AS packaged
COPY models/v0.2/exp002_context.joblib /app/models/v0.2/exp002_context.joblib
