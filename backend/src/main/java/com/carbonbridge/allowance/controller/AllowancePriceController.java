package com.carbonbridge.allowance.controller;

import com.carbonbridge.allowance.dto.AllowancePriceResponse;
import com.carbonbridge.allowance.service.AllowancePriceService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/allowance-prices")
public class AllowancePriceController {
    private final AllowancePriceService service;

    public AllowancePriceController(AllowancePriceService service) {
        this.service = service;
    }

    @GetMapping
    public AllowancePriceResponse latest() {
        return service.latest();
    }
}