package com.carbonbridge.trade.entity;

import com.carbonbridge.company.entity.Company;
import com.carbonbridge.listing.entity.TradePost;
import com.carbonbridge.negotiation.entity.NegotiationRoom;
import jakarta.persistence.*;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Entity
@Table(name = "trade_agreements")
public class TradeAgreement {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "agreement_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "negotiation_id", nullable = false)
    private NegotiationRoom room;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "post_id", nullable = false)
    private TradePost post;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "seller_company_id", nullable = false)
    private Company sellerCompany;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "buyer_company_id", nullable = false)
    private Company buyerCompany;

    @Column(name = "vintage_year", nullable = false)
    private Short vintageYear;

    @Column(nullable = false)
    private Long quantity;

    @Column(name = "unit_price", nullable = false, precision = 15, scale = 2)
    private BigDecimal unitPrice;

    @Column(name = "agreed_at", nullable = false)
    private LocalDateTime agreedAt;

    protected TradeAgreement() {
    }

    public TradeAgreement(
            NegotiationRoom room,
            TradePost post,
            Company sellerCompany,
            Company buyerCompany,
            Long quantity,
            BigDecimal unitPrice) {
        this.room = room;
        this.post = post;
        this.sellerCompany = sellerCompany;
        this.buyerCompany = buyerCompany;
        this.vintageYear = post.getVintageYear();
        this.quantity = quantity;
        this.unitPrice = unitPrice;
        this.agreedAt = LocalDateTime.now();
}
}