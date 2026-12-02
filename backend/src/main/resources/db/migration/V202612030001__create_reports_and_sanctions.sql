
-- 1. 기업 계정 이용 상태 추가
ALTER TABLE companies
ADD COLUMN account_status VARCHAR(20)
    NOT NULL DEFAULT 'ACTIVE';

ALTER TABLE companies
ADD CONSTRAINT chk_companies_account_status
CHECK (account_status IN (
    'ACTIVE', 'SUSPENDED', 'BANNED'
));

CREATE INDEX idx_companies_account_status
ON companies (account_status);


-- 2. 신고 접수 및 검토 결과
CREATE TABLE reports (
    report_id BIGINT NOT NULL AUTO_INCREMENT,
    negotiation_id BIGINT NOT NULL,
    reporter_company_id BIGINT NOT NULL,
    reported_company_id BIGINT NOT NULL,

    reason VARCHAR(30) NOT NULL,
    description VARCHAR(2000) NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    decision VARCHAR(20) NULL,

    reviewer_user_id BIGINT NULL,
    review_started_at DATETIME(6) NULL,
    resolution_note VARCHAR(2000) NULL,
    resolved_at DATETIME(6) NULL,

    created_at DATETIME(6) NOT NULL
        DEFAULT CURRENT_TIMESTAMP(6),

    CONSTRAINT pk_reports
        PRIMARY KEY (report_id),

    CONSTRAINT fk_reports_negotiation
        FOREIGN KEY (negotiation_id)
        REFERENCES negotiation_rooms(negotiation_id),

    CONSTRAINT fk_reports_reporter
        FOREIGN KEY (reporter_company_id)
        REFERENCES companies(company_id),

    CONSTRAINT fk_reports_reported
        FOREIGN KEY (reported_company_id)
        REFERENCES companies(company_id),

    CONSTRAINT fk_reports_reviewer
        FOREIGN KEY (reviewer_user_id)
        REFERENCES users(user_id),

    CONSTRAINT chk_reports_participants
        CHECK (reporter_company_id <> reported_company_id),

    CONSTRAINT chk_reports_reason
        CHECK (reason IN (
            'FRAUD', 'SPAM', 'ABUSE',
            'IMPERSONATION', 'OTHER'
        )),

    CONSTRAINT chk_reports_status
        CHECK (status IN (
            'PENDING', 'REVIEWING', 'RESOLVED'
        )),

    CONSTRAINT chk_reports_decision
        CHECK (
            decision IS NULL
            OR decision IN (
                'DISMISSED', 'WARNING',
                'SUSPENDED', 'BANNED'
            )
        ),

    CONSTRAINT chk_reports_resolution
        CHECK (
            (
                status <> 'RESOLVED'
                AND decision IS NULL
                AND resolved_at IS NULL
            )
            OR
            (
                status = 'RESOLVED'
                AND decision IS NOT NULL
                AND resolved_at IS NOT NULL
            )
        )
);

CREATE INDEX idx_reports_status_created
ON reports (status, created_at);

CREATE INDEX idx_reports_reported_created
ON reports (reported_company_id, created_at);

CREATE INDEX idx_reports_room_created
ON reports (negotiation_id, created_at);


-- 3. 관리자 제재 및 해제 이력
CREATE TABLE company_sanctions (
    sanction_id BIGINT NOT NULL AUTO_INCREMENT,
    company_id BIGINT NOT NULL,
    report_id BIGINT NULL,
    admin_user_id BIGINT NOT NULL,

    action VARCHAR(20) NOT NULL,
    reason VARCHAR(2000) NOT NULL,

    created_at DATETIME(6) NOT NULL
        DEFAULT CURRENT_TIMESTAMP(6),

    CONSTRAINT pk_company_sanctions
        PRIMARY KEY (sanction_id),

    CONSTRAINT fk_sanctions_company
        FOREIGN KEY (company_id)
        REFERENCES companies(company_id),

    CONSTRAINT fk_sanctions_report
        FOREIGN KEY (report_id)
        REFERENCES reports(report_id),

    CONSTRAINT fk_sanctions_admin
        FOREIGN KEY (admin_user_id)
        REFERENCES users(user_id),

    CONSTRAINT chk_sanctions_action
        CHECK (action IN (
            'WARNING', 'SUSPEND',
            'RESTORE', 'BAN'
        ))
);

CREATE INDEX idx_sanctions_company_created
ON company_sanctions (company_id, created_at);
