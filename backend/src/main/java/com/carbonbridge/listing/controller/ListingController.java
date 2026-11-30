package com.carbonbridge.listing.controller;

import com.carbonbridge.listing.dto.ListingResponse;
import java.util.List;

import com.carbonbridge.listing.dto.CreateListingRequest;
import com.carbonbridge.listing.dto.CreateListingResponse;
import com.carbonbridge.listing.service.ListingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/listings")
public class ListingController {
    private final ListingService listings;

    public ListingController(ListingService listings) {
        this.listings = listings;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CreateListingResponse create(
            Authentication authentication,
            @Valid @RequestBody CreateListingRequest request) {
        return listings.create(authentication.getName(), request);
    }

    @GetMapping
    public List<ListingResponse> market(Authentication authentication) {
        return listings.market(authentication.getName());
    }

    @GetMapping("/mine")
    public List<ListingResponse> mine(Authentication authentication) {
        return listings.mine(authentication.getName());
    }

    @GetMapping("/{id}")
    public ListingResponse detail(
            Authentication authentication,
            @PathVariable Long id) {
        return listings.detail(authentication.getName(), id);
    }

    @PutMapping("/{id}")
    public ListingResponse update(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody CreateListingRequest request) {
        return listings.update(authentication.getName(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            Authentication authentication,
            @PathVariable Long id) {
        listings.delete(authentication.getName(), id);
    }
}