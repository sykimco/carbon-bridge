from typing import Literal

from pydantic import BaseModel, Field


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


class EvidenceMessage(BaseModel):
    id: int = Field(gt=0)
    sender: int = Field(gt=0)
    content: str = Field(min_length=1, max_length=2000)


class InvestigationRequest(BaseModel):
    messages: list[EvidenceMessage]
    target_message_id: int | None = None
    reported_id: int


class Finding(BaseModel):
    type: Literal[
        "ADVERTISING_SPAM",
        "INSULT",
        "SERIOUS_THREAT",
        "COMPANY_IMPERSONATION",
        "TRADE_FRAUD",
    ]
    evidence_message_ids: list[int] = Field(min_length=1, max_length=8)


class InvestigationVerdict(BaseModel):
    # DETECTED  : 위반 정황 발견
    # NONE      : 위반 정황 미발견
    # UNCERTAIN : 위반 정확 불확실
    verdict: Literal["DETECTED", "NONE", "UNCERTAIN"]
    findings: list[Finding] = Field(max_length=6)


class InvestigationResponse(InvestigationVerdict):
    model: str


class HealthResponse(BaseModel):
    status: Literal["ready"]
    model_version: str
