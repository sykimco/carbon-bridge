package com.carbonbridge.report.service;

import com.carbonbridge.company.repository.CompanyRepository;
import com.carbonbridge.report.entity.ModerationViolationPoint;
import com.carbonbridge.report.repository.ModerationViolationPointRepository;
import com.carbonbridge.report.service.ModerationPolicy.Decision;
import com.carbonbridge.report.service.ModerationPolicy.ViolationType;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import com.carbonbridge.report.entity.ModerationRestriction;
import com.carbonbridge.report.repository.ModerationRestrictionRepository;
import com.carbonbridge.report.service.ModerationPolicy.Restriction;

import java.time.Clock;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.Optional;
import java.util.Set;

//확정된 위반 사건 처리
@Service
public class ModerationViolationService {

    private final CompanyRepository companies;
    private final ModerationViolationPointRepository points;
    private final ModerationRestrictionRepository restrictions;
    private final ModerationPolicy policy = new ModerationPolicy();

    public ModerationViolationService(
            CompanyRepository companies,
            ModerationViolationPointRepository points,
            ModerationRestrictionRepository restrictions
    ) {
        this.companies = companies;
        this.points = points;
        this.restrictions = restrictions;
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Optional<Decision> recordConfirmedViolation(
            Long companyId,
            Long reportId,
            String caseKey,
            Set<ViolationType> confirmedViolations
    ) {
        ViolationType highestViolation = confirmedViolations.stream()
                .max(Comparator.comparingInt(ViolationType::points)
                        .thenComparing(ViolationType::name))
                .orElseThrow(() -> new IllegalArgumentException("확정된 위반이 필요합니다."));

        if (highestViolation.points() == 0) {
            return Optional.empty();
        }

        companies.findByIdForModerationUpdate(companyId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "기업을 찾을 수 없습니다."));

        if (points.existsByCompanyIdAndCaseKey(companyId, caseKey)) {
            return Optional.empty();
        }

        LocalDateTime now = LocalDateTime.now(Clock.systemUTC())
                .truncatedTo(ChronoUnit.MICROS);
        long total = points.sumValidPoints(companyId, ModerationPolicy.pointsCutoff(now), now);
        Decision decision = policy.decide(Math.toIntExact(total), confirmedViolations);

        ModerationViolationPoint savedPoint = points.save(new ModerationViolationPoint(
        companyId, reportId, caseKey, highestViolation, decision.incidentPoints(), now));

        if (decision.restriction() != Restriction.NONE) {
            restrictions.save(new ModerationRestriction(
                    savedPoint,
                    decision.restriction(),
                    now,
                    now.plus(decision.duration())
            ));
        }

        return Optional.of(decision);
    }
}
