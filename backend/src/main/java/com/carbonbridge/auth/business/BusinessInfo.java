package com.carbonbridge.auth.business;

import com.carbonbridge.company.CompanyName;

/** 국세청과 대조하는 네 값. startDate는 개업일자 yyyyMMdd다. */
public record BusinessInfo(
        BusinessNumber number,
        CompanyName companyName,
        String representativeName,
        String startDate) {
}
