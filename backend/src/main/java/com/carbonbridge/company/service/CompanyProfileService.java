package com.carbonbridge.company.service;

import com.carbonbridge.company.dto.CompanyProfileResponse;
import com.carbonbridge.company.entity.Company;
import com.carbonbridge.company.entity.CompanyManager;
import com.carbonbridge.company.repository.CompanyManagerRepository;
import com.carbonbridge.company.repository.CompanyRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CompanyProfileService {
    private final CompanyRepository companies;
    private final CompanyManagerRepository managers;

    public CompanyProfileService(
            CompanyRepository companies,
            CompanyManagerRepository managers) {
        this.companies = companies;
        this.managers = managers;
    }

    @Transactional(readOnly = true)
    public CompanyProfileResponse getMyCompany(String loginId) {
        Company company = companies.findByUser_LoginId(loginId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "기업 정보를 찾을 수 없습니다."));

        CompanyManager manager = managers
                .findByCompany_Id(company.getId())
                .orElse(null);

        return new CompanyProfileResponse(
                company.getCompanyName(),
                company.getBusinessNumber(),
                company.getRepresentativeName(),
                company.getAddress(),
                company.getVerificationStatus(),
                manager == null ? null : manager.getManagerName(),
                manager == null ? null : manager.getPhone(),
                company.getUser().getLoginId());
    }
}