-- 관리자가 AI 판정을 취소하고 신고를 다시 검토한 시각. 취소한 적이 없으면 비어 있다.
ALTER TABLE reports
    ADD COLUMN ai_decision_canceled_at DATETIME(6) NULL;
