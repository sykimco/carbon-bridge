CREATE TABLE negotiation_consents (
    consent_id BIGINT NOT NULL AUTO_INCREMENT,
    negotiation_id BIGINT NOT NULL,
    company_id BIGINT NOT NULL,
    own_proposal_id BIGINT NOT NULL,
    other_proposal_id BIGINT NOT NULL,
    consented_at DATETIME(6) NOT NULL,

    CONSTRAINT pk_negotiation_consents PRIMARY KEY (consent_id),
    CONSTRAINT uk_negotiation_consents_room_company
        UNIQUE (negotiation_id, company_id),

    CONSTRAINT fk_consents_room
        FOREIGN KEY (negotiation_id)
        REFERENCES negotiation_rooms(negotiation_id),
    CONSTRAINT fk_consents_company
        FOREIGN KEY (company_id)
        REFERENCES companies(company_id),
    CONSTRAINT fk_consents_own_proposal
        FOREIGN KEY (own_proposal_id)
        REFERENCES negotiation_proposals(proposal_id),
    CONSTRAINT fk_consents_other_proposal
        FOREIGN KEY (other_proposal_id)
        REFERENCES negotiation_proposals(proposal_id)
);