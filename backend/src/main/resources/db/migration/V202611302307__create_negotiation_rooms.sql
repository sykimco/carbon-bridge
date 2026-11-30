CREATE TABLE negotiation_rooms (
    negotiation_id BIGINT NOT NULL AUTO_INCREMENT,
    post_id BIGINT NOT NULL,

    requester_company_id BIGINT NOT NULL,
    recipient_company_id BIGINT NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    rejection_reason VARCHAR(500) NULL,
    responded_at DATETIME(6) NULL,

    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
        ON UPDATE CURRENT_TIMESTAMP(6),

    CONSTRAINT pk_negotiation_rooms
        PRIMARY KEY (negotiation_id),

    CONSTRAINT fk_negotiation_post
        FOREIGN KEY (post_id)
        REFERENCES trade_posts(post_id),

    CONSTRAINT fk_negotiation_requester
        FOREIGN KEY (requester_company_id)
        REFERENCES companies(company_id),

    CONSTRAINT fk_negotiation_recipient
        FOREIGN KEY (recipient_company_id)
        REFERENCES companies(company_id),

    CONSTRAINT uk_negotiation_post_requester
        UNIQUE (post_id, requester_company_id),

    CONSTRAINT chk_negotiation_status
        CHECK (status IN (
            'PENDING', 'ACTIVE', 'REJECTED',
            'AGREED', 'CLOSED'
        )),

    CONSTRAINT chk_negotiation_participants
        CHECK (requester_company_id <> recipient_company_id)
);

CREATE INDEX idx_negotiation_recipient_status
    ON negotiation_rooms(recipient_company_id, status, updated_at);

CREATE INDEX idx_negotiation_requester_status
    ON negotiation_rooms(requester_company_id, status, updated_at);