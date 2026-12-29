CREATE TABLE moderation_appeals (
    id BIGINT NOT NULL AUTO_INCREMENT,
    restriction_id BIGINT NOT NULL,
    reason VARCHAR(2000) NOT NULL,
    status VARCHAR(20) NOT NULL,
    submitted_at DATETIME(6) NOT NULL,

    PRIMARY KEY (id),
    CONSTRAINT uk_moderation_appeals_restriction UNIQUE (restriction_id),
    CONSTRAINT fk_moderation_appeals_restriction
        FOREIGN KEY (restriction_id) REFERENCES moderation_restrictions (id)
);
