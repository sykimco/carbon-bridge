package com.carbonbridge.moderation.service;

import com.carbonbridge.company.repository.CompanyRepository;
import com.carbonbridge.moderation.entity.ModerationAppeal.ChangeAudit;
import com.carbonbridge.moderation.repository.ModerationAppealRepository;
import com.carbonbridge.report.entity.ModerationRestriction;
import com.carbonbridge.report.entity.ModerationViolationPoint;
import com.carbonbridge.report.repository.ModerationRestrictionRepository;
import com.carbonbridge.report.repository.ModerationViolationPointRepository;
import com.carbonbridge.report.service.ModerationPolicy;
import com.carbonbridge.report.service.ModerationPolicy.ViolationType;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.Set;

import static com.carbonbridge.report.service.ModerationPolicy.Restriction.NEGOTIATION;
import static com.carbonbridge.report.service.ModerationPolicy.Restriction.NONE;

@Service
public class ModerationRestrictionCorrectionService {

    private final CompanyRepository companies;
    private final ModerationRestrictionRepository restrictions;
    private final ModerationViolationPointRepository points;
    private final ModerationAppealRepository appeals;
    private final ModerationPolicy policy = new ModerationPolicy();

    public ModerationRestrictionCorrectionService(
            CompanyRepository companies,
            ModerationRestrictionRepository restrictions,
            ModerationViolationPointRepository points,
            ModerationAppealRepository appeals
    ) {
        this.companies = companies;
        this.restrictions = restrictions;
        this.points = points;
        this.appeals = appeals;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public LocalDateTime overturn(Long restrictionId) {
        return voidPoint(lockCompanyAndLoadRestriction(restrictionId).getViolationPoint());
    }

    /** 신고 하나로 부과한 점수와 이용 제한을 모두 취소한다. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void overturnReport(Long reportId, Long companyId) {
        lockCompany(companyId);
        if (appeals.countByReportId(reportId) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "이의제기가 접수된 판정입니다. 이의제기에서 처리해 주세요.");
        }
        points.findByReportId(reportId).stream()
                .filter(point -> point.getVoidedAt() == null)
                .forEach(this::voidPoint);
    }

    private LocalDateTime voidPoint(ModerationViolationPoint canceledPoint) {
        Long companyId = canceledPoint.getCompanyId();
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS);
        canceledPoint.voidAt(now);

        for (ModerationRestriction active : restrictions.findActiveRestrictions(companyId, now)) {
            if (active.getViolationPoint().getId().equals(canceledPoint.getId())
                    || losesCumulativeBasis(active, canceledPoint)) {
                active.revoke(now);
            }
        }

        return now;
    }

    public record ChangeResult(LocalDateTime appliedAt, ChangeAudit audit) {}

    @Transactional(propagation = Propagation.MANDATORY)
    public ChangeResult change(Long restrictionId, ViolationType correctedType) {
        ModerationRestriction original = lockCompanyAndLoadRestriction(restrictionId);
        ModerationViolationPoint point = original.getViolationPoint();
        if (point.getVoidedAt() != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "이미 취소된 위반입니다.");
        }
        if (correctedType.points() <= 0 || correctedType == point.getViolationType()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "기존과 다른 유효한 위반 유형을 선택해 주세요.");
        }

        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS);
        ViolationType previousType = point.getViolationType();
        int previousPoints = point.getPoints();
        var previousRestriction = original.getRestrictionType();
        LocalDateTime previousEndsAt = original.getEndsAt();
        LocalDateTime previousRevokedAt = original.getRevokedAt();

        point.correctTo(correctedType);
        for (ModerationRestriction active : restrictions.findActiveRestrictions(point.getCompanyId(), now)) {
            if (active.getId().equals(restrictionId)) {
                recalculateChangedRestriction(active, point, now);
            } else if (losesCumulativeBasis(active, point)) {
                active.revoke(now);
            }
        }

        return new ChangeResult(now, new ChangeAudit(
                previousType, previousPoints, correctedType, point.getPoints(),
                previousRestriction, previousEndsAt, previousRevokedAt,
                original.getRestrictionType(), original.getEndsAt(), original.getRevokedAt()));
    }

    private ModerationRestriction lockCompanyAndLoadRestriction(Long restrictionId) {
        Long companyId = restrictions.findOwningCompanyId(restrictionId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "제재를 찾을 수 없습니다."));
        lockCompany(companyId);
        return restrictions.findById(restrictionId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "제재를 찾을 수 없습니다."));
    }

    private void lockCompany(Long companyId) {
        companies.findByIdForModerationUpdate(companyId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "기업을 찾을 수 없습니다."));
    }

    private void recalculateChangedRestriction(
            ModerationRestriction restriction, ModerationViolationPoint point, LocalDateTime now
    ) {
        LocalDateTime startedAt = restriction.getStartsAt();
        long total = points.sumValidPointsAtRestriction(
                point.getCompanyId(), ModerationPolicy.pointsCutoff(startedAt), startedAt, point.getId());
        var decision = policy.decide(
                Math.toIntExact(total - point.getPoints()), Set.of(point.getViolationType()));

        if (decision.restriction() == NONE) {
            restriction.revoke(now);
        } else {
            restriction.adjustTo(decision.restriction(), startedAt.plus(decision.duration()));
        }
    }

    private boolean losesCumulativeBasis(
            ModerationRestriction restriction, ModerationViolationPoint changedPoint
    ) {
        if (restriction.getRestrictionType() != NEGOTIATION) {
            return false;
        }

        LocalDateTime decisionTime = restriction.getStartsAt();
        LocalDateTime cutoff = ModerationPolicy.pointsCutoff(decisionTime);
        LocalDateTime changedAt = changedPoint.getConfirmedAt();
        Long triggerPointId = restriction.getViolationPoint().getId();
        if (!changedAt.isAfter(cutoff) || changedAt.isAfter(decisionTime)
                || (changedAt.equals(decisionTime) && changedPoint.getId() > triggerPointId)) {
            return false;
        }

        long remainingPoints = points.sumValidPointsAtRestriction(
                changedPoint.getCompanyId(), cutoff, decisionTime, triggerPointId);
        return !ModerationPolicy.meetsCumulativeRestrictionThreshold(remainingPoints);
    }
}
