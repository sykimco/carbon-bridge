ALTER TABLE moderation_appeals
    ADD COLUMN decision VARCHAR(20) NULL,
    ADD COLUMN review_note VARCHAR(2000) NULL,
    ADD COLUMN reviewed_by_user_id BIGINT NULL,
    ADD COLUMN reviewed_at DATETIME(6) NULL,
    ADD CONSTRAINT fk_moderation_appeals_reviewer
        FOREIGN KEY (reviewed_by_user_id) REFERENCES users (user_id),
    ADD CONSTRAINT chk_moderation_appeals_review
        CHECK (
            (status = 'PENDING'
                AND decision IS NULL AND review_note IS NULL
                AND reviewed_by_user_id IS NULL AND reviewed_at IS NULL)
            OR
            (status = 'RESOLVED'
                AND decision IS NOT NULL AND review_note IS NOT NULL
                AND reviewed_by_user_id IS NOT NULL AND reviewed_at IS NOT NULL)
        );
