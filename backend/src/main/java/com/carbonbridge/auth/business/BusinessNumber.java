package com.carbonbridge.auth.business;

/** 하이픈을 뺀 숫자 10자리 사업자등록번호. */
public record BusinessNumber(String value) {
    public BusinessNumber {
        if (!value.matches("[0-9]{10}")) {
            throw new BusinessCheckException(BusinessCheckFailure.INVALID_BUSINESS_NUMBER);
        }
    }

    public static BusinessNumber parse(String input) {
        return new BusinessNumber(input.replaceAll("[^0-9]", ""));
    }
}
