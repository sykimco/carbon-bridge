package com.carbonbridge.moderation.entity;

import com.carbonbridge.report.service.ModerationPolicy.Restriction;
import com.carbonbridge.report.service.ModerationPolicy.ViolationType;
import jakarta.persistence.*;
import lombok.Getter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;

@Getter
@Entity
@Table(name = "moderation_appeals")
public class ModerationAppeal {

    public enum Status {
        PENDING, RESOLVED
    }

    public enum Decision {
        UPHELD, OVERTURNED, CHANGED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "restriction_id", nullable = false)
    private Long restrictionId;

    @Column(nullable = false, length = 2000)
    private String reason;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Status status;

    @Column(name = "submitted_at", nullable = false)
    private LocalDateTime submittedAt;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private Decision decision;

    @Column(name = "review_note", length = 2000)
    private String reviewNote;

    @Column(name = "reviewed_by_user_id")
    private Long reviewedByUserId;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "change_audit")
    private ChangeAudit changeAudit;

    public record ChangeAudit(
            ViolationType previousType,
            int previousPoints,
            ViolationType correctedType,
            int correctedPoints,
            Restriction previousRestriction,
            LocalDateTime previousEndsAt,
            LocalDateTime previousRevokedAt,
            Restriction resultingRestriction,
            LocalDateTime resultingEndsAt,
            LocalDateTime resultingRevokedAt
    ) {}

    protected ModerationAppeal() {
    }

    public ModerationAppeal(Long restrictionId, String reason, LocalDateTime submittedAt) {
        this.restrictionId = restrictionId;
        this.reason = reason;
        this.status = Status.PENDING;
        this.submittedAt = submittedAt;
    }

    public void resolve(Decision decision, Long reviewerId, String note, LocalDateTime now) {
        if (status != Status.PENDING) {
            throw new IllegalStateException("검토 대기 중인 이의제기만 처리할 수 있습니다.");
        }

        status = Status.RESOLVED;
        this.decision = decision;
        reviewNote = note;
        reviewedByUserId = reviewerId;
        reviewedAt = now;
    }

    public void resolveChange(Long reviewerId, String note, LocalDateTime now, ChangeAudit audit) {
        resolve(Decision.CHANGED, reviewerId, note, now);
        changeAudit = audit;
    }
}
