CREATE TABLE company_managers (
    manager_id BIGINT NOT NULL AUTO_INCREMENT,
    company_id BIGINT NOT NULL,

    manager_name VARCHAR(50) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(100) NOT NULL,

    position VARCHAR(50) NULL,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,

    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
        ON UPDATE CURRENT_TIMESTAMP(6),

    CONSTRAINT pk_company_managers
        PRIMARY KEY (manager_id),

    CONSTRAINT fk_company_managers_company
        FOREIGN KEY (company_id)
        REFERENCES companies (company_id),

    CONSTRAINT uk_company_managers_email
        UNIQUE (company_id, email)
);

CREATE INDEX idx_company_managers_company_id
    ON company_managers (company_id);