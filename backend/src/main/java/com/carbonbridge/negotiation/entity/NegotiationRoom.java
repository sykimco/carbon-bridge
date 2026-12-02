package com.carbonbridge.negotiation.entity;

import com.carbonbridge.company.entity.Company;
import com.carbonbridge.listing.entity.TradePost;
import jakarta.persistence.*;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Entity
@Table(name = "negotiation_rooms")
public class NegotiationRoom {
    public enum Status {
        PENDING, ACTIVE, REJECTED, AGREED, CLOSED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "negotiation_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "post_id", nullable = false)
    private TradePost post;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "requester_company_id", nullable = false)
    private Company requesterCompany;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "recipient_company_id", nullable = false)
    private Company recipientCompany;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Status status;

    @Column(name = "rejection_reason", length = 500)
    private String rejectionReason;

    @Column(name = "responded_at")
    private LocalDateTime respondedAt;

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", insertable = false, updatable = false)
    private LocalDateTime updatedAt;

    protected NegotiationRoom() {
    }

    public NegotiationRoom(
            TradePost post,
            Company requesterCompany,
            Company recipientCompany) {
        this.post = post;
        this.requesterCompany = requesterCompany;
        this.recipientCompany = recipientCompany;
        this.status = Status.PENDING;
    }

    public void accept() {
        this.status = Status.ACTIVE;
        this.respondedAt = LocalDateTime.now();
    }

    public void reject(String reason) {
        this.status = Status.REJECTED;
        this.rejectionReason = reason;
        this.respondedAt = LocalDateTime.now();
    }

    public void agree() {
        if (status != Status.ACTIVE) {
            throw new IllegalStateException("진행 중인 협의방만 합의할 수 있습니다.");
        }
        status = Status.AGREED;
    }

    public void close() {
        if (status == Status.AGREED) {
            throw new IllegalStateException("합의된 협의방은 종료 상태로 바꿀 수 없습니다.");
        }
        status = Status.CLOSED;
    }
}