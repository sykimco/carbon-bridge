CREATE TABLE inquiries (
    inquiry_id BIGINT NOT NULL AUTO_INCREMENT,
    company_id BIGINT NOT NULL,
    category VARCHAR(30) NOT NULL,
    title VARCHAR(150) NOT NULL,
    body TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (inquiry_id),
    CONSTRAINT fk_inquiries_company
        FOREIGN KEY (company_id) REFERENCES companies(company_id),
    CONSTRAINT chk_inquiries_status
        CHECK (status IN ('PENDING', 'ANSWERED'))
);

CREATE INDEX idx_inquiries_company_created
    ON inquiries(company_id, created_at);

CREATE TABLE inquiry_replies (
    reply_id BIGINT NOT NULL AUTO_INCREMENT,
    inquiry_id BIGINT NOT NULL,
    admin_user_id BIGINT NOT NULL,
    body TEXT NOT NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (reply_id),
    CONSTRAINT fk_inquiry_replies_inquiry
        FOREIGN KEY (inquiry_id) REFERENCES inquiries(inquiry_id),
    CONSTRAINT fk_inquiry_replies_admin
        FOREIGN KEY (admin_user_id) REFERENCES users(user_id)
);

CREATE INDEX idx_inquiry_replies_inquiry_created
    ON inquiry_replies(inquiry_id, created_at);

ALTER TABLE notifications
    MODIFY negotiation_id BIGINT NULL,
    ADD COLUMN inquiry_reply_id BIGINT NULL,
    ADD CONSTRAINT fk_notifications_inquiry_reply
        FOREIGN KEY (inquiry_reply_id) REFERENCES inquiry_replies(reply_id),
    ADD CONSTRAINT uk_notifications_inquiry_reply UNIQUE (inquiry_reply_id);

ALTER TABLE notifications
    DROP CHECK chk_notifications_type,
    DROP CHECK chk_notifications_message_type;

ALTER TABLE notifications
    ADD CONSTRAINT chk_notifications_type
        CHECK (type IN (
            'NEGOTIATION_REQUEST',
            'NEGOTIATION_ACCEPTED',
            'CHAT_MESSAGE',
            'PROPOSAL_SUBMITTED',
            'CONSENT_GIVEN',
            'AGREEMENT_COMPLETED',
            'INQUIRY_ANSWERED'
        )),
    ADD CONSTRAINT chk_notifications_message_type
        CHECK (
            (
                type IN (
                    'NEGOTIATION_REQUEST',
                    'NEGOTIATION_ACCEPTED',
                    'CONSENT_GIVEN',
                    'AGREEMENT_COMPLETED'
                )
                AND negotiation_id IS NOT NULL
                AND chat_message_id IS NULL
                AND proposal_id IS NULL
                AND inquiry_reply_id IS NULL
            )
            OR (
                type = 'CHAT_MESSAGE'
                AND negotiation_id IS NOT NULL
                AND chat_message_id IS NOT NULL
                AND proposal_id IS NULL
                AND inquiry_reply_id IS NULL
            )
            OR (
                type = 'PROPOSAL_SUBMITTED'
                AND negotiation_id IS NOT NULL
                AND chat_message_id IS NULL
                AND proposal_id IS NOT NULL
                AND inquiry_reply_id IS NULL
            )
            OR (
                type = 'INQUIRY_ANSWERED'
                AND negotiation_id IS NULL
                AND chat_message_id IS NULL
                AND proposal_id IS NULL
                AND inquiry_reply_id IS NOT NULL
            )
        );