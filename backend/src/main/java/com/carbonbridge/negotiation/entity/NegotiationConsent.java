package com.carbonbridge.negotiation.entity;

import com.carbonbridge.company.entity.Company;
import jakarta.persistence.*;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Entity
@Table(name = "negotiation_consents")
public class NegotiationConsent {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "consent_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "negotiation_id")
    private NegotiationRoom room;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id")
    private Company company;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "own_proposal_id")
    private NegotiationProposal ownProposal;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "other_proposal_id")
    private NegotiationProposal otherProposal;

    @Column(name = "consented_at", nullable = false)
    private LocalDateTime consentedAt;

    protected NegotiationConsent() {
    }

    public NegotiationConsent(
            NegotiationRoom room,
            Company company,
            NegotiationProposal ownProposal,
            NegotiationProposal otherProposal) {
        this.room = room;
        this.company = company;
        update(ownProposal, otherProposal);
    }

    public void update(
            NegotiationProposal ownProposal,
            NegotiationProposal otherProposal) {
        this.ownProposal = ownProposal;
        this.otherProposal = otherProposal;
        this.consentedAt = LocalDateTime.now();
    }

    public boolean matches(Long ownId, Long otherId) {
        return ownProposal.getId().equals(ownId)
                && otherProposal.getId().equals(otherId);
    }
}