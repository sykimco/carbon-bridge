package com.carbonbridge.auth.controller;

import com.carbonbridge.auth.business.BusinessCheckRateLimiter;
import com.carbonbridge.auth.dto.BusinessCheckRequest;
import com.carbonbridge.auth.service.BusinessChecker;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** 가입 전에 사업자 정보를 확인한다. 가입할 수 있으면 204, 아니면 이유를 돌려준다. */
@RestController
@RequestMapping("/api/auth/business")
public class BusinessCheckController {
    private final BusinessChecker checker;
    private final BusinessCheckRateLimiter rateLimiter;

    public BusinessCheckController(
            BusinessChecker checker, BusinessCheckRateLimiter rateLimiter) {
        this.checker = checker;
        this.rateLimiter = rateLimiter;
    }

    @PostMapping("/check")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void check(
            @Valid @RequestBody BusinessCheckRequest request, HttpServletRequest httpRequest) {
        rateLimiter.acquire(httpRequest.getRemoteAddr());
        checker.check(request.toBusinessInfo());
    }
}
