package com.carbonbridge.auth.business;

public class BusinessCheckException extends RuntimeException {
    private final BusinessCheckFailure failure;

    public BusinessCheckException(BusinessCheckFailure failure) {
        super(failure.message());
        this.failure = failure;
    }

    public BusinessCheckFailure getFailure() {
        return failure;
    }
}
