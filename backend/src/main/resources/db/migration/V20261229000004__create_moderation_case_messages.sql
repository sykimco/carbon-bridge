CREATE TABLE moderation_case_messages (
    message_id BIGINT NOT NULL,
    case_key VARCHAR(100) NOT NULL,

    PRIMARY KEY (message_id),

    CONSTRAINT fk_moderation_case_messages_message
        FOREIGN KEY (message_id) REFERENCES chat_messages (message_id)
);