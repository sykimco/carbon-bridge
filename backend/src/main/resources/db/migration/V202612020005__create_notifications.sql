CREATE TABLE notifications (
    notification_id BIGINT NOT NULL AUTO_INCREMENT,

    recipient_company_id BIGINT NOT NULL,
    negotiation_id BIGINT NOT NULL,
    chat_message_id BIGINT NULL,

    type VARCHAR(30) NOT NULL,

    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    read_at DATETIME(6) NULL,

    CONSTRAINT pk_notifications
        PRIMARY KEY (notification_id),

    CONSTRAINT fk_notifications_recipient
        FOREIGN KEY (recipient_company_id)
        REFERENCES companies(company_id),

    CONSTRAINT fk_notifications_negotiation
        FOREIGN KEY (negotiation_id)
        REFERENCES negotiation_rooms(negotiation_id),

    CONSTRAINT fk_notifications_chat_message
        FOREIGN KEY (chat_message_id)
        REFERENCES chat_messages(message_id),

    CONSTRAINT uk_notifications_chat_message
        UNIQUE (chat_message_id),

    CONSTRAINT chk_notifications_type
        CHECK (type IN (
            'NEGOTIATION_REQUEST',
            'CHAT_MESSAGE'
        )),

    CONSTRAINT chk_notifications_message_type
        CHECK (
            (type = 'NEGOTIATION_REQUEST' AND chat_message_id IS NULL)
            OR
            (type = 'CHAT_MESSAGE' AND chat_message_id IS NOT NULL)
        )
);

CREATE INDEX idx_notifications_recipient_unread
    ON notifications(recipient_company_id, read_at, created_at);
