import hmac
from typing import Annotated

from fastapi import Header, HTTPException

from .config import API_KEY


def require_ai_review_key(
    key: Annotated[str, Header(alias="X-AI-Review-Key")],
) -> None:
    if not hmac.compare_digest(key.encode("utf-8"), API_KEY.encode("utf-8")):
        raise HTTPException(status_code=401, detail="인증에 실패했습니다.")