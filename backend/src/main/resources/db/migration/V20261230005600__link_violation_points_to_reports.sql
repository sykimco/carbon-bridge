-- 점수를 부과한 신고. 이 컬럼이 생기기 전에 부과한 점수는 비어 있다.
ALTER TABLE moderation_violation_points
    ADD COLUMN report_id BIGINT NULL AFTER company_id,
    ADD CONSTRAINT fk_moderation_points_report
        FOREIGN KEY (report_id) REFERENCES reports (report_id);
