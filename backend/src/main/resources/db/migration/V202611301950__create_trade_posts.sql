CREATE TABLE trade_posts (
    post_id BIGINT NOT NULL AUTO_INCREMENT,
    company_id BIGINT NOT NULL,

    side VARCHAR(10) NOT NULL,
    title VARCHAR(80) NOT NULL,
    vintage_year SMALLINT NOT NULL,

    quantity BIGINT NOT NULL,
    unit_price DECIMAL(15, 2) NOT NULL,
    description TEXT NOT NULL,

    seller_attested_at DATETIME(6) NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'OPEN',
    visibility VARCHAR(20) NOT NULL DEFAULT 'PUBLIC',
    moderation_reason VARCHAR(500) NULL,

    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
        ON UPDATE CURRENT_TIMESTAMP(6),
    deleted_at DATETIME(6) NULL,

    CONSTRAINT pk_trade_posts
        PRIMARY KEY (post_id),

    CONSTRAINT fk_trade_posts_company
        FOREIGN KEY (company_id)
        REFERENCES companies(company_id),

    CONSTRAINT chk_trade_posts_side
        CHECK (side IN ('BUY', 'SELL')),

    CONSTRAINT chk_trade_posts_status
        CHECK (status IN ('OPEN', 'CLOSED')),

    CONSTRAINT chk_trade_posts_visibility
        CHECK (visibility IN ('PUBLIC', 'HIDDEN')),

    CONSTRAINT chk_trade_posts_quantity
        CHECK (quantity > 0),

    CONSTRAINT chk_trade_posts_unit_price
        CHECK (unit_price > 0)
);

CREATE INDEX idx_trade_posts_company_created
    ON trade_posts(company_id, created_at);

CREATE INDEX idx_trade_posts_market
    ON trade_posts(status, visibility, deleted_at, created_at);