package com.carbonbridge.auth.business;

import org.springframework.stereotype.Component;

/** 어떤 사업자가 가입할 수 있는지 판단한다. */
@Component
public class BusinessVerifier {
    private final BusinessRegistry registry;

    public BusinessVerifier(BusinessRegistry registry) {
        this.registry = registry;
    }

    /** 번호가 없는 것과 정보가 다른 것을 구분하려고 번호부터 본다. */
    public void verify(BusinessInfo info) {
        requireActive(info.number());
        switch (registry.match(info)) {
            case MATCHED -> {
            }
            case OWNER_MISMATCH ->
                throw new BusinessCheckException(BusinessCheckFailure.BUSINESS_INFO_MISMATCH);
            case NAME_MISMATCH ->
                throw new BusinessCheckException(BusinessCheckFailure.BUSINESS_NAME_MISMATCH);
        }
    }

    private void requireActive(BusinessNumber number) {
        switch (registry.findState(number)) {
            case ACTIVE -> {
            }
            case SUSPENDED -> throw new BusinessCheckException(BusinessCheckFailure.BUSINESS_SUSPENDED);
            case CLOSED -> throw new BusinessCheckException(BusinessCheckFailure.BUSINESS_CLOSED);
            case NOT_REGISTERED ->
                throw new BusinessCheckException(BusinessCheckFailure.BUSINESS_NOT_REGISTERED);
        }
    }
}
