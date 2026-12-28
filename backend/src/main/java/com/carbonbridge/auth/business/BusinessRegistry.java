package com.carbonbridge.auth.business;

/** 사업자 등록 정보를 가진 외부 기관. 조회할 수 없으면 BUSINESS_CHECK_UNAVAILABLE로 실패한다. */
public interface BusinessRegistry {
    BusinessState findState(BusinessNumber number);

    /** 세 값이 등록 정보와 모두 같은지. 무엇이 다른지는 알 수 없다. */
    boolean matches(BusinessInfo info);
}
