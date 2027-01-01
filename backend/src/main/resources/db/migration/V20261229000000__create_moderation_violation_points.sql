CREATE TABLE moderation_violation_points (
    id BIGINT NOT NULL AUTO_INCREMENT,
    company_id BIGINT NOT NULL,
    case_key VARCHAR(100) NOT NULL,
    violation_type VARCHAR(40) NOT NULL,
    points INT NOT NULL,
    confirmed_at DATETIME(6) NOT NULL,
    voided_at DATETIME(6) NULL,

    PRIMARY KEY (id),
    CONSTRAINT fk_moderation_points_company
        FOREIGN KEY (company_id) REFERENCES companies (company_id),
    CONSTRAINT uk_moderation_points_company_case
        UNIQUE (company_id, case_key),
    CONSTRAINT chk_moderation_points_positive CHECK (points > 0),
    INDEX idx_moderation_points_company_confirmed (company_id, confirmed_at)
);