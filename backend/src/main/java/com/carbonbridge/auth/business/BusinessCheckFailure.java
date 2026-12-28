package com.carbonbridge.auth.business;

import org.springframework.http.HttpStatus;

/** 사업자 확인이 실패한 이유. 이름이 그대로 응답의 code가 된다. */
public enum BusinessCheckFailure {
    INVALID_BUSINESS_NUMBER(HttpStatus.BAD_REQUEST, "사업자등록번호는 숫자 10자리여야 합니다."),
    BUSINESS_NOT_REGISTERED(HttpStatus.UNPROCESSABLE_CONTENT, "국세청에 등록되지 않은 사업자등록번호입니다."),
    BUSINESS_SUSPENDED(HttpStatus.UNPROCESSABLE_CONTENT, "휴업 중인 사업자는 가입할 수 없습니다."),
    BUSINESS_CLOSED(HttpStatus.UNPROCESSABLE_CONTENT, "폐업한 사업자는 가입할 수 없습니다."),
    BUSINESS_INFO_MISMATCH(HttpStatus.UNPROCESSABLE_CONTENT, "대표자명이나 개업일자가 국세청 등록 정보와 다릅니다."),
    BUSINESS_NAME_MISMATCH(HttpStatus.UNPROCESSABLE_CONTENT, "기업명이 국세청 등록 정보와 다릅니다."),
    TOO_MANY_BUSINESS_CHECKS(HttpStatus.TOO_MANY_REQUESTS, "조회 요청이 많습니다. 잠시 후 다시 시도해 주세요."),
    BUSINESS_CHECK_UNAVAILABLE(HttpStatus.SERVICE_UNAVAILABLE, "사업자 정보를 확인할 수 없습니다. 잠시 후 다시 시도해 주세요.");

    private final HttpStatus status;
    private final String message;

    BusinessCheckFailure(HttpStatus status, String message) {
        this.status = status;
        this.message = message;
    }

    public HttpStatus status() {
        return status;
    }

    public String message() {
        return message;
    }
}
