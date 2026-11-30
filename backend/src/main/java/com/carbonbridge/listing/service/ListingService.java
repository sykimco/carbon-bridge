package com.carbonbridge.listing.service;

import com.carbonbridge.company.entity.Company;
import com.carbonbridge.company.repository.CompanyRepository;
import com.carbonbridge.listing.dto.CreateListingRequest;
import com.carbonbridge.listing.dto.CreateListingResponse;
import com.carbonbridge.listing.entity.TradePost;
import com.carbonbridge.listing.repository.TradePostRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;

@Service
public class ListingService {
    private final CompanyRepository companies;
    private final TradePostRepository posts;

    public ListingService(CompanyRepository companies, TradePostRepository posts) {
        this.companies = companies;
        this.posts = posts;
    }

    @Transactional
    public CreateListingResponse create(String loginId, CreateListingRequest request) {
        Company company = companies.findByUser_LoginId(loginId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "기업 정보를 찾을 수 없습니다."));

        if (request.side() == TradePost.Side.SELL && !request.sellerAttested()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "매도 가능 수량 확인이 필요합니다.");
        }

        TradePost post = new TradePost(
                company,
                request.side(),
                request.title().trim(),
                request.vintageYear(),
                request.quantity(),
                request.unitPrice(),
                request.description().trim(),
                request.side() == TradePost.Side.SELL ? LocalDateTime.now() : null);

        return new CreateListingResponse(posts.save(post).getId());
    }
}