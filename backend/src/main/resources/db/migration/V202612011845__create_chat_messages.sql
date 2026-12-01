CREATE TABLE chat_messages (
    message_id BIGINT NOT NULL AUTO_INCREMENT,
    negotiation_id BIGINT NOT NULL,
    sender_company_id BIGINT NOT NULL,

    content VARCHAR(2000) NOT NULL,

    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    CONSTRAINT pk_chat_messages
        PRIMARY KEY (message_id),

    CONSTRAINT fk_chat_messages_negotiation
        FOREIGN KEY (negotiation_id)
        REFERENCES negotiation_rooms(negotiation_id),

    CONSTRAINT fk_chat_messages_sender
        FOREIGN KEY (sender_company_id)
        REFERENCES companies(company_id),

    CONSTRAINT chk_chat_messages_content
        CHECK (CHAR_LENGTH(TRIM(content)) > 0)
);

CREATE INDEX idx_chat_messages_room_id
    ON chat_messages(negotiation_id, message_id);