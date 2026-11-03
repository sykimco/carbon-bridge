CREATE TABLE companies (
    company_id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,

    company_name VARCHAR(100) NOT NULL,
    logo_url VARCHAR(500) NULL,

    business_number VARCHAR(10) NOT NULL,
    representative_name VARCHAR(50) NULL,
    industry_type VARCHAR(100) NULL,

    postal_code VARCHAR(10) NULL,
    address VARCHAR(255) NULL,
    address_detail VARCHAR(255) NULL,

    verification_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    verified_at DATETIME(6) NULL,

    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
        ON UPDATE CURRENT_TIMESTAMP(6),

    CONSTRAINT pk_companies
        PRIMARY KEY (company_id),

    CONSTRAINT uk_companies_user_id
        UNIQUE (user_id),

    CONSTRAINT uk_companies_business_number
        UNIQUE (business_number),

    CONSTRAINT fk_companies_user
        FOREIGN KEY (user_id)
        REFERENCES users (user_id),

    CONSTRAINT chk_companies_verification_status
        CHECK (
            verification_status IN (
                'PENDING',
                'APPROVED',
                'REJECTED'
            )
        )
);

CREATE INDEX idx_companies_verification_status
    ON companies (verification_status);