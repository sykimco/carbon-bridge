package com.carbonbridge.auth.controller;

import com.carbonbridge.auth.business.BusinessCheckRateLimiter;
import com.carbonbridge.auth.dto.BusinessCheckRequest;
import com.carbonbridge.auth.dto.BusinessCheckResponse;
import com.carbonbridge.auth.service.BusinessChecker;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 가입 전에 사업자 정보를 확인한다. 가입할 수 없으면 이유를 오류로 돌려준다. */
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
    public BusinessCheckResponse check(
            @Valid @RequestBody BusinessCheckRequest request, HttpServletRequest httpRequest) {
        rateLimiter.acquire(httpRequest.getRemoteAddr());
        return new BusinessCheckResponse(checker.check(request.toBusinessInfo()));
    }
}
