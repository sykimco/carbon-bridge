CREATE TABLE report_ai_analyses (
    report_id BIGINT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    outcome VARCHAR(20) NULL,
    model_version VARCHAR(100) NULL,
    analyzed_at DATETIME(6) NULL,

    CONSTRAINT pk_report_ai_analyses
        PRIMARY KEY (report_id),

    CONSTRAINT fk_report_ai_analyses_report
        FOREIGN KEY (report_id)
        REFERENCES reports (report_id),

    CONSTRAINT chk_report_ai_analyses_status
        CHECK (status IN ('PENDING', 'READY', 'FAILED', 'SKIPPED')),

    CONSTRAINT chk_report_ai_analyses_result
        CHECK (
            (
                status = 'READY'
                AND outcome IS NOT NULL
                AND outcome IN ('DETECTED', 'NONE', 'UNCERTAIN')
                AND model_version IS NOT NULL
                AND analyzed_at IS NOT NULL
            )
            OR
            (
                status <> 'READY'
                AND outcome IS NULL
                AND model_version IS NULL
                AND analyzed_at IS NULL
            )
        )
);

CREATE TABLE report_ai_analysis_labels (
    report_id BIGINT NOT NULL,
    label VARCHAR(20) NOT NULL,
    prediction_score DECIMAL(6, 5) NOT NULL,

    CONSTRAINT pk_report_ai_analysis_labels
        PRIMARY KEY (report_id, label),

    CONSTRAINT fk_report_ai_analysis_labels_analysis
        FOREIGN KEY (report_id)
        REFERENCES report_ai_analyses (report_id),

    CONSTRAINT chk_report_ai_analysis_labels_label
        CHECK (label IN ('FRAUD', 'SPAM', 'ABUSE', 'IMPERSONATION')),

    CONSTRAINT chk_report_ai_analysis_labels_score
        CHECK (prediction_score BETWEEN 0 AND 1)
);