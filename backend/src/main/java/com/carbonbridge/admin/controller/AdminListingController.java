package com.carbonbridge.admin.controller;

import com.carbonbridge.admin.dto.AdminListingResponse;
import com.carbonbridge.admin.dto.HideListingRequest;
import com.carbonbridge.admin.service.AdminListingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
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

    @PostMapping("/{id}/hide")
    public AdminListingResponse hide(
            @PathVariable Long id,
            @Valid @RequestBody HideListingRequest request) {
        return listings.hide(id, request.reason().trim());
    }

    @PostMapping("/{id}/show")
    public AdminListingResponse show(@PathVariable Long id) {
        return listings.show(id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        listings.delete(id);
    }
}