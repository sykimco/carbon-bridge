package com.carbonbridge.admin.controller;

import com.carbonbridge.admin.dto.AdminListingResponse;
import com.carbonbridge.admin.service.AdminListingService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/listings")
public class AdminListingController {
    private final AdminListingService listings;

    public AdminListingController(AdminListingService listings) {
        this.listings = listings;
    }

    @GetMapping
    public List<AdminListingResponse> all() {
        return listings.all();
    }

    @GetMapping("/{id}")
    public AdminListingResponse detail(@PathVariable Long id) {
        return listings.detail(id);
    }
}