-- 1. 기업별 거래 조건 제안 이력
CREATE TABLE negotiation_proposals (
    proposal_id BIGINT NOT NULL AUTO_INCREMENT,
    negotiation_id BIGINT NOT NULL,
    proposer_company_id BIGINT NOT NULL,

    quantity BIGINT NOT NULL,
    unit_price DECIMAL(15, 2) NOT NULL,

    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    CONSTRAINT pk_negotiation_proposals
        PRIMARY KEY (proposal_id),

    CONSTRAINT fk_proposals_negotiation
        FOREIGN KEY (negotiation_id)
        REFERENCES negotiation_rooms(negotiation_id),

    CONSTRAINT fk_proposals_company
        FOREIGN KEY (proposer_company_id)
        REFERENCES companies(company_id),

    CONSTRAINT chk_proposals_quantity
        CHECK (quantity > 0),

    CONSTRAINT chk_proposals_unit_price
        CHECK (unit_price > 0)
);

-- 협의방에서 기업별 최신 제안 조회
CREATE INDEX idx_proposals_room_company_latest
    ON negotiation_proposals(
        negotiation_id,
        proposer_company_id,
        proposal_id
    );


-- 2. 최종 거래 조건 합의 기록
CREATE TABLE trade_agreements (
    agreement_id BIGINT NOT NULL AUTO_INCREMENT,

    negotiation_id BIGINT NOT NULL,
    post_id BIGINT NOT NULL,

    seller_company_id BIGINT NOT NULL,
    buyer_company_id BIGINT NOT NULL,

    vintage_year SMALLINT NOT NULL,
    quantity BIGINT NOT NULL,
    unit_price DECIMAL(15, 2) NOT NULL,

    agreed_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    CONSTRAINT pk_trade_agreements
        PRIMARY KEY (agreement_id),

    -- 하나의 매물은 최대 한 번 합의
    CONSTRAINT uk_agreements_post
        UNIQUE (post_id),

    -- 하나의 협의방은 최대 한 번 합의
    CONSTRAINT uk_agreements_negotiation
        UNIQUE (negotiation_id),

    CONSTRAINT fk_agreements_negotiation
        FOREIGN KEY (negotiation_id)
        REFERENCES negotiation_rooms(negotiation_id),

    CONSTRAINT fk_agreements_post
        FOREIGN KEY (post_id)
        REFERENCES trade_posts(post_id),

    CONSTRAINT fk_agreements_seller
        FOREIGN KEY (seller_company_id)
        REFERENCES companies(company_id),

    CONSTRAINT fk_agreements_buyer
        FOREIGN KEY (buyer_company_id)
        REFERENCES companies(company_id),

    CONSTRAINT chk_agreements_parties
        CHECK (seller_company_id <> buyer_company_id),

    CONSTRAINT chk_agreements_quantity
        CHECK (quantity > 0),

    CONSTRAINT chk_agreements_unit_price
        CHECK (unit_price > 0)
);
