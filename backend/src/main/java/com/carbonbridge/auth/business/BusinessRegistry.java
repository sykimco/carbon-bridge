package com.carbonbridge.auth.business;

/** 사업자 등록 정보를 가진 외부 기관. 조회할 수 없으면 BUSINESS_CHECK_UNAVAILABLE로 실패한다. */
public interface BusinessRegistry {
    BusinessState findState(BusinessNumber number);

    BusinessMatch match(BusinessInfo info);
}
