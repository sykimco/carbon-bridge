package com.carbonbridge.report.entity;

import com.carbonbridge.report.service.ModerationPolicy.Restriction;
import jakarta.persistence.*;
import lombok.Getter;

import java.time.LocalDateTime;

//기업 이용제한정보
@Entity
@Getter
@Table(name = "moderation_restrictions")
public class ModerationRestriction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "violation_point_id", nullable = false, unique = true)
    private ModerationViolationPoint violationPoint;

    @Enumerated(EnumType.STRING)
    @Column(name = "restriction_type", nullable = false, length = 20)
    private Restriction restrictionType;

    @Column(name = "starts_at", nullable = false)
    private LocalDateTime startsAt;

    @Column(name = "ends_at", nullable = false)
    private LocalDateTime endsAt;

    @Column(name = "revoked_at")
    private LocalDateTime revokedAt;

    protected ModerationRestriction() {
    }

    public ModerationRestriction(
            ModerationViolationPoint violationPoint,
            Restriction restrictionType,
            LocalDateTime startsAt,
            LocalDateTime endsAt
    ) {
        this.violationPoint = violationPoint;
        this.restrictionType = restrictionType;
        this.startsAt = startsAt;
        this.endsAt = endsAt;
    }

    public void revoke(LocalDateTime now) {
        revokedAt = now;
    }

    public void adjustTo(Restriction type, LocalDateTime endsAt) {
        restrictionType = type;
        this.endsAt = endsAt;
    }
}
