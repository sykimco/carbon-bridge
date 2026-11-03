CREATE TABLE users (
    user_id BIGINT NOT NULL AUTO_INCREMENT,

    login_id VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'COMPANY',

    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
        ON UPDATE CURRENT_TIMESTAMP(6),

    CONSTRAINT pk_users
        PRIMARY KEY (user_id),

    CONSTRAINT uk_users_login_id
        UNIQUE (login_id),

    CONSTRAINT chk_users_role
        CHECK (role IN ('COMPANY', 'ADMIN'))
);