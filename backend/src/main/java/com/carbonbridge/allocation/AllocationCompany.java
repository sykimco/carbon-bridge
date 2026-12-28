package com.carbonbridge.allocation;

/** 배출권 할당 대상 기업 명단의 한 줄. matchKey는 기업명을 비교할 때 쓴다. */
public record AllocationCompany(long number, String companyName, String matchKey, String industry) {
}
