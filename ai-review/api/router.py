from fastapi import APIRouter, Depends, HTTPException

from .config import CHAT_TOKEN_BUDGET, OLLAMA_ENABLED, OLLAMA_MODEL
from .ollama_review import (
    check_ollama_model,
    investigate,
    render,
    select_context,
    token_count,
)
from .schemas import (
    ContextRequest,
    ContextResponse,
    HealthResponse,
    InvestigationRequest,
    InvestigationResponse,
    PredictRequest,
    PredictResponse,
)
from .security import require_ai_review_key

router = APIRouter()


@router.get("/health")
def health() -> HealthResponse:
    if OLLAMA_ENABLED:
        try:
            token_count("ready")
            check_ollama_model()
        except Exception as exc:
            raise HTTPException(
                status_code=503,
                detail="Ollama 모델을 사용할 수 없습니다.",
            ) from exc

        return HealthResponse(status="ready", model_version=OLLAMA_MODEL)

    from src.config import DATA_VERSION
    from src.predict import EXPERIMENT_ID, load_model

    try:
        load_model()
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail="모델을 사용할 수 없습니다.",
        ) from exc

    return HealthResponse(
        status="ready",
        model_version=f"{DATA_VERSION}/{EXPERIMENT_ID}",
    )


@router.post("/ollama/context", dependencies=[Depends(require_ai_review_key)])
def ollama_context(request: ContextRequest) -> ContextResponse:
    return ContextResponse(
        requires_target=token_count(render(request.messages)) > CHAT_TOKEN_BUDGET,
    )


@router.post("/ollama/investigate", dependencies=[Depends(require_ai_review_key)])
def ollama_investigate(request: InvestigationRequest) -> InvestigationResponse:
    selected = select_context(request)
    if selected is None:
        raise HTTPException(
            status_code=422,
            detail="분석할 대상 메시지가 필요합니다.",
        )

    result = investigate(request, selected)
    return InvestigationResponse(
        model=OLLAMA_MODEL,
        verdict=result.verdict,
        findings=result.findings,
    )


@router.post("/predict", dependencies=[Depends(require_ai_review_key)])
def predict(request: PredictRequest) -> PredictResponse:
    from src.predict import predict_report

    if request.reporter_id == request.reported_id:
        raise HTTPException(status_code=422, detail="두 기업 ID가 같습니다.")

    participants = {request.reporter_id, request.reported_id}
    if any(message.sender not in participants for message in request.messages):
        raise HTTPException(
            status_code=422,
            detail="협의 참여 기업이 아닌 발언자가 있습니다.",
        )

    try:
        result = predict_report(
            messages=[message.model_dump() for message in request.messages],
            reporter_id=request.reporter_id,
            reported_id=request.reported_id,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except FileNotFoundError as exc:
        raise HTTPException(
            status_code=503,
            detail="모델을 사용할 수 없습니다.",
        ) from exc

    return PredictResponse.model_validate(result)