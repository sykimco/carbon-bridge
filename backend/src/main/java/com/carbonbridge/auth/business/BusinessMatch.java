package com.carbonbridge.auth.business;

/** 등록 정보와 대조한 결과. OWNER는 대표자명과 개업일자를 함께 가리킨다. */
public enum BusinessMatch {
    MATCHED, OWNER_MISMATCH, NAME_MISMATCH
}
