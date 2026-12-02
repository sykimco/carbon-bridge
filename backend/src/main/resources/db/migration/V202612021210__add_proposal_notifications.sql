ALTER TABLE notifications
    ADD COLUMN proposal_id BIGINT NULL,
    ADD CONSTRAINT fk_notifications_proposal
        FOREIGN KEY (proposal_id) REFERENCES negotiation_proposals(proposal_id),
    ADD CONSTRAINT uk_notifications_proposal UNIQUE (proposal_id);

ALTER TABLE notifications
    DROP CHECK chk_notifications_type,
    DROP CHECK chk_notifications_message_type;

ALTER TABLE notifications
    ADD CONSTRAINT chk_notifications_type
        CHECK (type IN ('NEGOTIATION_REQUEST', 'CHAT_MESSAGE', 'PROPOSAL_SUBMITTED')),
    ADD CONSTRAINT chk_notifications_message_type
        CHECK (
            (type = 'NEGOTIATION_REQUEST'
                AND chat_message_id IS NULL AND proposal_id IS NULL)
            OR (type = 'CHAT_MESSAGE'
                AND chat_message_id IS NOT NULL AND proposal_id IS NULL)
            OR (type = 'PROPOSAL_SUBMITTED'
                AND chat_message_id IS NULL AND proposal_id IS NOT NULL)
        );
