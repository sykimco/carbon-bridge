package com.carbonbridge.listing.controller;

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
}