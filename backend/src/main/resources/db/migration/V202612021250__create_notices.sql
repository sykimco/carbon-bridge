CREATE TABLE notices (
    notice_id BIGINT NOT NULL AUTO_INCREMENT,
    title VARCHAR(120) NOT NULL,
    body TEXT NOT NULL,
    important BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (notice_id)
);

CREATE INDEX idx_notices_important_created
    ON notices (important, created_at);