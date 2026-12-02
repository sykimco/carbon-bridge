package com.carbonbridge.admin.service;

import com.carbonbridge.admin.dto.AdminListingResponse;
import com.carbonbridge.listing.repository.TradePostRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class AdminListingService {
    private final TradePostRepository posts;

    public AdminListingService(TradePostRepository posts) {
        this.posts = posts;
    }

    @Transactional(readOnly = true)
    public List<AdminListingResponse> all() {
        return posts.findByDeletedAtIsNullOrderByCreatedAtDescIdDesc()
                .stream()
                .map(AdminListingResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public AdminListingResponse detail(Long id) {
        return posts.findByIdAndDeletedAtIsNull(id)
                .map(AdminListingResponse::from)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "게시물을 찾을 수 없습니다."));
    }
}