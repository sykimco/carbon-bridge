package com.carbonbridge.trade.service;

import com.carbonbridge.company.entity.Company;
import com.carbonbridge.company.repository.CompanyRepository;
import com.carbonbridge.trade.dto.TradeAgreementResponse;
import com.carbonbridge.trade.repository.TradeAgreementRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class TradeAgreementService {
    private final CompanyRepository companies;
    private final TradeAgreementRepository agreements;

    public TradeAgreementService(
            CompanyRepository companies,
            TradeAgreementRepository agreements) {
        this.companies = companies;
        this.agreements = agreements;
    }

    @Transactional(readOnly = true)
    public List<TradeAgreementResponse> mine(String loginId) {
        Long companyId = myCompany(loginId).getId();

        return agreements.findMine(companyId).stream()
                .map(agreement -> TradeAgreementResponse.from(agreement, companyId))
                .toList();
    }

    @Transactional(readOnly = true)
    public TradeAgreementResponse detail(String loginId, Long agreementId) {
        Long companyId = myCompany(loginId).getId();

        return agreements.findMineById(agreementId, companyId)
                .map(agreement -> TradeAgreementResponse.from(agreement, companyId))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "합의 내역을 찾을 수 없습니다."));
    }

    private Company myCompany(String loginId) {
        return companies.findByUser_LoginId(loginId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "기업 계정을 찾을 수 없습니다."));
    }
}