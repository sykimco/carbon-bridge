package com.carbonbridge.trade.controller;

import com.carbonbridge.trade.dto.TradeAgreementResponse;
import com.carbonbridge.trade.service.TradeAgreementService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/trades")
public class TradeAgreementController {
    private final TradeAgreementService agreements;

    public TradeAgreementController(TradeAgreementService agreements) {
        this.agreements = agreements;
    }

    @GetMapping
    public List<TradeAgreementResponse> mine(Authentication authentication) {
        return agreements.mine(authentication.getName());
    }

    @GetMapping("/{id}")
    public TradeAgreementResponse detail(
            Authentication authentication,
            @PathVariable Long id) {
        return agreements.detail(authentication.getName(), id);
    }
}