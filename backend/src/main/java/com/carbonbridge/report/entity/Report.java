package com.carbonbridge.report.entity;

import com.carbonbridge.company.entity.Company;
import com.carbonbridge.negotiation.entity.NegotiationRoom;
import com.carbonbridge.user.entity.User;
import jakarta.persistence.*;
import lombok.Getter;

import java.time.LocalDateTime;
import java.time.ZoneOffset;

@Getter
@Entity
@Table(name = "reports")
public class Report {
    public enum Reason {
        FRAUD, SPAM, ABUSE, IMPERSONATION, OTHER
    }

    public enum Status {
        PENDING, REVIEWING, RESOLVED
    }

    public enum Decision {
        DISMISSED, WARNING, SUSPENDED, BANNED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "report_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "negotiation_id", nullable = false)
    private NegotiationRoom room;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reporter_company_id", nullable = false)
    private Company reporterCompany;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reported_company_id", nullable = false)
    private Company reportedCompany;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private Reason reason;

    @Column(nullable = false, length = 2000)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Status status;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private Decision decision;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewer_user_id")
    private User reviewer;

    @Column(name = "review_started_at")
    private LocalDateTime reviewStartedAt;

    @Column(name = "resolution_note", length = 2000)
    private String resolutionNote;

    @Column(name = "resolved_at")
    private LocalDateTime resolvedAt;

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "target_message_id")
    private Long targetMessageId;

    @Column(name = "ai_decision_canceled_at")
    private LocalDateTime aiDecisionCanceledAt;

    protected Report() {
    }

    public Report(
            NegotiationRoom room,
            Company reporterCompany,
            Company reportedCompany,
            Reason reason,
            String description,
            Long targetMessageId
            ) {
        this.room = room;
        this.reporterCompany = reporterCompany;
        this.reportedCompany = reportedCompany;
        this.reason = reason;
        this.description = description;
        this.targetMessageId = targetMessageId;
        this.status = Status.PENDING;
    }

    public void startReview(User admin) {
        if (status != Status.PENDING) {
            throw new IllegalStateException("검토 대기 신고만 검토를 시작할 수 있습니다.");
        }
        beginReview(admin, now());
    }

    /** 검토한 관리자 없이 처리된 신고는 AI 조사 결과로 자동 처리한 것이다. */
    public boolean isResolvedByAi() {
        return status == Status.RESOLVED && reviewer == null;
    }

    /** AI 판정을 지우고, 취소한 관리자가 이어서 검토한다. */
    public void cancelAiDecision(User admin) {
        if (!isResolvedByAi()) {
            throw new IllegalStateException("AI가 처리한 신고만 판정을 취소할 수 있습니다.");
        }
        decision = null;
        resolutionNote = null;
        resolvedAt = null;
        aiDecisionCanceledAt = now();
        beginReview(admin, aiDecisionCanceledAt);
    }

    private void beginReview(User admin, LocalDateTime startedAt) {
        reviewer = admin;
        reviewStartedAt = startedAt;
        status = Status.REVIEWING;
    }

    private static LocalDateTime now() {
        return LocalDateTime.now(ZoneOffset.UTC);
    }

    //관리자용 처리
    public void resolve(Decision decision, String note) {
        if (status != Status.REVIEWING) {
            throw new IllegalStateException("검토 중인 신고만 처리할 수 있습니다.");
        }
        this.decision = decision;
        this.resolutionNote = note;
        this.resolvedAt = now();
        this.status = Status.RESOLVED;
    }

    //자동 처리
    public void resolveAutomatically(Decision decision, String note) {
    if (status != Status.PENDING) {
        throw new IllegalStateException("검토 대기 신고만 자동 처리할 수 있습니다.");
    }

    this.decision = decision;
    this.resolutionNote = note;
    this.resolvedAt = now();
    this.status = Status.RESOLVED;
}
}