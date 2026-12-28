package com.carbonbridge.listing.entity;

import com.carbonbridge.company.entity.Company;
import jakarta.persistence.*;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Entity
@Table(name = "trade_posts")
public class TradePost {
    public enum Side {
        BUY, SELL
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "post_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id", nullable = false)
    private Company company;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Side side;

    @Column(nullable = false, length = 80)
    private String title;

    @Column(name = "vintage_year", nullable = false)
    private Short vintageYear;

    @Column(nullable = false)
    private Long quantity;

    @Column(name = "unit_price", nullable = false, precision = 15, scale = 2)
    private BigDecimal unitPrice;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "seller_attested_at")
    private LocalDateTime sellerAttestedAt;

    @Column(nullable = false, length = 20)
    private String status;

    @Column(nullable = false, length = 20)
    private String visibility;

    @Column(name = "moderation_reason", length = 500)
    private String moderationReason;

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", insertable = false, updatable = false)
    private LocalDateTime updatedAt;

    @Column(name = "deleted_at")
    private LocalDateTime deletedAt;

    protected TradePost() {
    }

    public TradePost(
            Company company,
            Side side,
            String title,
            Short vintageYear,
            Long quantity,
            BigDecimal unitPrice,
            String description,
            LocalDateTime sellerAttestedAt) {
        this.company = company;
        this.side = side;
        this.title = title;
        this.vintageYear = vintageYear;
        this.quantity = quantity;
        this.unitPrice = unitPrice;
        this.description = description;
        this.sellerAttestedAt = sellerAttestedAt;
        this.status = "OPEN";
        this.visibility = "PUBLIC";
    }

    public void update(
            Side side,
            String title,
            Short vintageYear,
            Long quantity,
            BigDecimal unitPrice,
            String description,
            LocalDateTime sellerAttestedAt) {
        this.side = side;
        this.title = title;
        this.vintageYear = vintageYear;
        this.quantity = quantity;
        this.unitPrice = unitPrice;
        this.description = description;
        this.sellerAttestedAt = sellerAttestedAt;
    }

    public void delete() {
        this.deletedAt = LocalDateTime.now();
    }

    public void hide(String reason) {
        visibility = "HIDDEN";
        moderationReason = reason;
    }

    public void show() {
        visibility = "PUBLIC";
        moderationReason = null;
    }

    public void close() {
        if (!"OPEN".equals(status)) {
            throw new IllegalStateException("이미 모집이 종료된 매물입니다.");
        }
        status = "CLOSED";
    }
}