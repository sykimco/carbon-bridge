package com.carbonbridge.moderation.service;

import com.carbonbridge.company.repository.CompanyRepository;
import com.carbonbridge.moderation.dto.CompanyRestrictionResponse;
import com.carbonbridge.report.repository.ModerationRestrictionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;

@Service
public class ModerationRestrictionQueryService {

    private final CompanyRepository companies;
    private final ModerationRestrictionRepository restrictions;

    public ModerationRestrictionQueryService(
            CompanyRepository companies,
            ModerationRestrictionRepository restrictions
    ) {
        this.companies = companies;
        this.restrictions = restrictions;
    }

    @Transactional(readOnly = true)
    public List<CompanyRestrictionResponse> findMine(String loginId) {
        Long companyId = companies.findByUser_LoginId(loginId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "기업 계정을 찾을 수 없습니다."))
                .getId();

        return restrictions.findCompanyRestrictions(
                companyId, LocalDateTime.now(ZoneOffset.UTC));
    }
}