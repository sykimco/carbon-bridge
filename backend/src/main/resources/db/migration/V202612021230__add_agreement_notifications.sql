ALTER TABLE notifications
    DROP CHECK chk_notifications_type,
    DROP CHECK chk_notifications_message_type;

ALTER TABLE notifications
    ADD CONSTRAINT chk_notifications_type
        CHECK (type IN ('NEGOTIATION_REQUEST', 'NEGOTIATION_ACCEPTED', 'CHAT_MESSAGE', 'PROPOSAL_SUBMITTED', 'CONSENT_GIVEN', 'AGREEMENT_COMPLETED')),
    ADD CONSTRAINT chk_notifications_message_type
        CHECK (
            (type IN ('NEGOTIATION_REQUEST', 'NEGOTIATION_ACCEPTED', 'CONSENT_GIVEN', 'AGREEMENT_COMPLETED')
                AND chat_message_id IS NULL AND proposal_id IS NULL)
            OR (type = 'CHAT_MESSAGE'
                AND chat_message_id IS NOT NULL AND proposal_id IS NULL)
            OR (type = 'PROPOSAL_SUBMITTED'
                AND chat_message_id IS NULL AND proposal_id IS NOT NULL)
        );
