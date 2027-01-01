package com.carbonbridge.moderation.service;

import com.carbonbridge.company.repository.CompanyRepository;
import com.carbonbridge.moderation.entity.ModerationAppeal;
import com.carbonbridge.moderation.repository.ModerationAppealRepository;
import com.carbonbridge.report.repository.ModerationRestrictionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;

@Service
public class ModerationAppealService {

    private final CompanyRepository companies;
    private final ModerationRestrictionRepository restrictions;
    private final ModerationAppealRepository appeals;

    public ModerationAppealService(
            CompanyRepository companies,
            ModerationRestrictionRepository restrictions,
            ModerationAppealRepository appeals
    ) {
        this.companies = companies;
        this.restrictions = restrictions;
        this.appeals = appeals;
    }

    public record Receipt(
            Long id,
            Long restrictionId,
            ModerationAppeal.Status status,
            Instant submittedAt
    ) {}

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Receipt submit(String loginId, Long restrictionId, String reason) {
        Long companyId = companies.findByUser_LoginId(loginId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "기업 계정을 찾을 수 없습니다."))
                .getId();

        if (restrictions.countOwnedRestriction(restrictionId, companyId) == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "제재를 찾을 수 없습니다.");
        }

        companies.findByIdForModerationUpdate(companyId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "기업을 찾을 수 없습니다."));

        if (appeals.existsByRestrictionId(restrictionId)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "이미 이의제기가 접수된 제재입니다.");
        }

        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS);
        ModerationAppeal saved = appeals.save(
                new ModerationAppeal(restrictionId, reason.strip(), now));

        return new Receipt(
                saved.getId(), saved.getRestrictionId(),
                saved.getStatus(), saved.getSubmittedAt().toInstant(ZoneOffset.UTC));
    }
}
