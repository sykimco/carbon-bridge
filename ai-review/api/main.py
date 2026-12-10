import hmac
import os

from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

from src.config import DATA_VERSION
from src.predict import EXPERIMENT_ID, load_model, predict_report


API_KEY = os.environ.get("AI_REVIEW_API_KEY")

if not API_KEY:
    raise RuntimeError("AI_REVIEW_API_KEY 환경변수가 필요합니다.")


class ChatMessage(BaseModel):
    sender: int = Field(gt=0)
    content: str = Field(min_length=1, max_length=2000)


class PredictRequest(BaseModel):
    reporter_id: int = Field(gt=0)
    reported_id: int = Field(gt=0)
    messages: list[ChatMessage] = Field(min_length=1, max_length=500)


class PredictResponse(BaseModel):
    predicted_label: str
    prediction_score: float
    class_probabilities: dict[str, float]
    model_version: str
    review_required: bool


app = FastAPI(title="Carbon Bridge AI Review")


@app.get("/health")
def health():
    try:
        load_model()
    except Exception:
        raise HTTPException(
            status_code=503,
            detail="모델을 사용할 수 없습니다.",
        )

    return {
        "status": "ready",
        "model_version": f"{DATA_VERSION}/{EXPERIMENT_ID}",
    }


@app.post("/predict", response_model=PredictResponse)
def predict(
    request: PredictRequest,
    x_ai_review_key: str = Header(alias="X-AI-Review-Key"),
):
    if not hmac.compare_digest(x_ai_review_key, API_KEY):
        raise HTTPException(status_code=401, detail="인증에 실패했습니다.")

    if request.reporter_id == request.reported_id:
        raise HTTPException(status_code=422, detail="두 기업 ID가 같습니다.")

    participants = {request.reporter_id, request.reported_id}
    if any(message.sender not in participants for message in request.messages):
        raise HTTPException(
            status_code=422,
            detail="협의 참여 기업이 아닌 발언자가 있습니다.",
        )

    try:
        return predict_report(
            messages=[message.model_dump() for message in request.messages],
            reporter_id=request.reporter_id,
            reported_id=request.reported_id,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except FileNotFoundError:
        raise HTTPException(
            status_code=503,
            detail="모델을 사용할 수 없습니다.",
        )