package com.carbonbridge.auth.service;

import com.carbonbridge.allocation.AllocationListService;
import com.carbonbridge.auth.business.BusinessInfo;
import com.carbonbridge.auth.business.BusinessVerifier;
import com.carbonbridge.company.repository.CompanyRepository;
import org.springframework.stereotype.Component;

/** 새로 가입할 수 있는 사업자인지 확인한다. 회원가입과 확인 버튼이 같은 기준을 쓴다. */
@Component
public class BusinessChecker {
    private final CompanyRepository companies;
    private final BusinessVerifier verifier;
    private final AllocationListService allocationList;

    public BusinessChecker(
            CompanyRepository companies,
            BusinessVerifier verifier,
            AllocationListService allocationList) {
        this.companies = companies;
        this.verifier = verifier;
        this.allocationList = allocationList;
    }

    /** @return 배출권 할당 명단에 있는 기업이면 true */
    public boolean check(BusinessInfo info) {
        if (companies.existsByBusinessNumber(info.number().value())) {
            throw new SignupConflictException(
                    "DUPLICATE_BUSINESS_NUMBER",
                    "businessRegistrationNumber",
                    "이미 등록된 사업자등록번호입니다.");
        }
        // 명단에는 사업자등록번호가 없다. 국세청에서 기업명을 확인한 뒤에만 이름으로 찾는다.
        verifier.verify(info);
        return allocationList.find(info.companyName()).isPresent();
    }
}
