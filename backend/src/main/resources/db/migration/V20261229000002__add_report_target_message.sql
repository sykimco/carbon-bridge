ALTER TABLE reports
    ADD COLUMN target_message_id BIGINT NULL,
    ADD CONSTRAINT fk_reports_target_message
        FOREIGN KEY (target_message_id) REFERENCES chat_messages (message_id);