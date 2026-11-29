package com.carbonbridge.auth.service;

public class SignupConflictException extends RuntimeException {
    private final String code;
    private final String field;

    public SignupConflictException(String code, String field, String message) {
        super(message);
        this.code = code;
        this.field = field;
    }

    public String getCode() {
        return code;
    }

    public String getField() {
        return field;
    }
}