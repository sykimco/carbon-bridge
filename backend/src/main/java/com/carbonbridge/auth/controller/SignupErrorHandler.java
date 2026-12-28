package com.carbonbridge.auth.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import com.carbonbridge.auth.business.BusinessCheckException;
import com.carbonbridge.auth.business.BusinessCheckFailure;
import com.carbonbridge.auth.service.SignupConflictException;

@RestControllerAdvice
public class SignupErrorHandler {
    public record ErrorResponse(String code, String field, String message) {
    }

    @ExceptionHandler(SignupConflictException.class)
    public ResponseEntity<ErrorResponse> conflict(SignupConflictException error) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(new ErrorResponse(
                        error.getCode(), error.getField(), error.getMessage()));
    }

    @ExceptionHandler(BusinessCheckException.class)
    public ResponseEntity<ErrorResponse> businessCheck(BusinessCheckException error) {
        BusinessCheckFailure failure = error.getFailure();
        return ResponseEntity.status(failure.status())
                .body(new ErrorResponse(
                        failure.name(), "businessRegistrationNumber", failure.message()));
    }
}
