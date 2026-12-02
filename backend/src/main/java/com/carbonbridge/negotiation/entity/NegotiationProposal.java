package com.carbonbridge.negotiation.entity;

import com.carbonbridge.company.entity.Company;
import jakarta.persistence.*;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Entity
@Table(name = "negotiation_proposals")
public class NegotiationProposal {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "proposal_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "negotiation_id", nullable = false)
    private NegotiationRoom room;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "proposer_company_id", nullable = false)
    private Company proposerCompany;

    @Column(nullable = false)
    private Long quantity;

    @Column(name = "unit_price", nullable = false, precision = 15, scale = 2)
    private BigDecimal unitPrice;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    protected NegotiationProposal() {
    }

    public NegotiationProposal(
            NegotiationRoom room,
            Company proposerCompany,
            Long quantity,
            BigDecimal unitPrice) {
        this.room = room;
        this.proposerCompany = proposerCompany;
        this.quantity = quantity;
        this.unitPrice = unitPrice;
        this.createdAt = LocalDateTime.now();
    }
}