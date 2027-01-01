CREATE TABLE moderation_restrictions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    violation_point_id BIGINT NOT NULL,
    restriction_type VARCHAR(20) NOT NULL,
    starts_at DATETIME(6) NOT NULL,
    ends_at DATETIME(6) NOT NULL,
    revoked_at DATETIME(6) NULL,

    PRIMARY KEY (id),
    CONSTRAINT uk_moderation_restrictions_point
        UNIQUE (violation_point_id),
    CONSTRAINT fk_moderation_restrictions_point
        FOREIGN KEY (violation_point_id) REFERENCES moderation_violation_points (id),
    CONSTRAINT chk_moderation_restrictions_type
        CHECK (restriction_type IN ('NEGOTIATION', 'TRADE_AND_CHAT')),
    CONSTRAINT chk_moderation_restrictions_period
        CHECK (ends_at > starts_at)
);