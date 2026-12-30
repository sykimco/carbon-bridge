package com.carbonbridge.report.entity;

import com.carbonbridge.report.service.ModerationPolicy.ViolationType;
import jakarta.persistence.*;
import lombok.Getter;

import java.time.LocalDateTime;

@Entity
@Getter
@Table(name = "moderation_violation_points")
public class ModerationViolationPoint {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "company_id", nullable = false)
    private Long companyId;

    /** 점수를 부과한 신고 */
    @Column(name = "report_id")
    private Long reportId;

    @Column(name = "case_key", nullable = false, length = 100)
    private String caseKey;

    @Enumerated(EnumType.STRING)
    @Column(name = "violation_type", nullable = false, length = 40)
    private ViolationType violationType;

    @Column(nullable = false)
    private int points;

    @Column(name = "confirmed_at", nullable = false)
    private LocalDateTime confirmedAt;

    @Column(name = "voided_at")
    private LocalDateTime voidedAt;

    protected ModerationViolationPoint() {
    }

    public ModerationViolationPoint(
            Long companyId,
            Long reportId,
            String caseKey,
            ViolationType violationType,
            int points,
            LocalDateTime confirmedAt
    ) {
        if (points <= 0) {
            throw new IllegalArgumentException("위반 점수는 0보다 커야 합니다.");
        }
        this.companyId = companyId;
        this.reportId = reportId;
        this.caseKey = caseKey;
        this.violationType = violationType;
        this.points = points;
        this.confirmedAt = confirmedAt;
    }

    public void voidAt(LocalDateTime now) {
        if (voidedAt == null) {
            voidedAt = now;
        }
    }

    public void correctTo(ViolationType correctedType) {
        if (voidedAt != null || correctedType.points() <= 0) {
            throw new IllegalArgumentException("정정할 수 없는 위반 점수입니다.");
        }

        violationType = correctedType;
        points = correctedType.points();
    }
}
