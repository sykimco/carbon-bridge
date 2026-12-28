package com.carbonbridge.auth.service;

import com.carbonbridge.auth.business.BusinessInfo;
import com.carbonbridge.auth.business.BusinessVerifier;
import com.carbonbridge.company.repository.CompanyRepository;
import org.springframework.stereotype.Component;

/** 새로 가입할 수 있는 사업자인지 확인한다. 회원가입과 확인 버튼이 같은 기준을 쓴다. */
@Component
public class BusinessChecker {
    private final CompanyRepository companies;
    private final BusinessVerifier verifier;

    public BusinessChecker(CompanyRepository companies, BusinessVerifier verifier) {
        this.companies = companies;
        this.verifier = verifier;
    }

    public void check(BusinessInfo info) {
        if (companies.existsByBusinessNumber(info.number().value())) {
            throw new SignupConflictException(
                    "DUPLICATE_BUSINESS_NUMBER",
                    "businessRegistrationNumber",
                    "이미 등록된 사업자등록번호입니다.");
        }
        verifier.verify(info);
    }
}
