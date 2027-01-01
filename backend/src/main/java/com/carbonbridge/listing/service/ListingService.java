package com.carbonbridge.listing.service;

import com.carbonbridge.moderation.service.ModerationAccessService;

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

import com.carbonbridge.listing.dto.ListingResponse;
import java.util.List;

import java.time.LocalDateTime;

@Service
public class ListingService {
    private final CompanyRepository companies;
    private final TradePostRepository posts;
    private final ListingRemover remover;

    private final ModerationAccessService moderation;

    public ListingService(
            CompanyRepository companies,
            TradePostRepository posts,
            ListingRemover remover,
            ModerationAccessService moderation) {
        this.companies = companies;
        this.posts = posts;
        this.remover = remover;
        this.moderation = moderation;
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

        moderation.requireTradingAllowed(company.getId());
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

    @Transactional(readOnly = true)
    public List<ListingResponse> market(String loginId) {
        Company me = findMyCompany(loginId);

        return posts
                .findByStatusAndVisibilityAndDeletedAtIsNullOrderByCreatedAtDesc(
                        "OPEN", "PUBLIC")
                .stream()
                .map(post -> ListingResponse.from(post, me.getId()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ListingResponse> mine(String loginId) {
        Company me = findMyCompany(loginId);

        return posts
                .findByCompany_IdAndDeletedAtIsNullOrderByCreatedAtDesc(me.getId())
                .stream()
                .map(post -> ListingResponse.from(post, me.getId()))
                .toList();
    }

    @Transactional(readOnly = true)
    public ListingResponse detail(String loginId, Long id) {
        Company me = findMyCompany(loginId);

        TradePost post = posts.findById(id)
                .filter(item -> item.getDeletedAt() == null)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "매물을 찾을 수 없습니다."));

        boolean owned = post.getCompany().getId().equals(me.getId());

        if (!owned && !"PUBLIC".equals(post.getVisibility())) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "매물을 찾을 수 없습니다.");
        }

        return ListingResponse.from(post, me.getId());
    }

    private Company findMyCompany(String loginId) {
        return companies.findByUser_LoginId(loginId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "기업 정보를 찾을 수 없습니다."));
    }

    @Transactional
    public ListingResponse update(
            String loginId,
            Long id,
            CreateListingRequest request) {
        Company me = findMyCompany(loginId);

        TradePost post = posts.findById(id)
                .filter(item -> item.getDeletedAt() == null)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "매물을 찾을 수 없습니다."));

        if (!post.getCompany().getId().equals(me.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "다른 기업의 매물은 수정할 수 없습니다.");
        }

        if (!"OPEN".equals(post.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "모집이 종료된 매물은 수정할 수 없습니다.");
        }

        if (request.side() == TradePost.Side.SELL && !request.sellerAttested()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "매도 가능 수량 확인이 필요합니다.");
        }

        moderation.requireTradingAllowed(me.getId());
        post.update(
                request.side(),
                request.title().trim(),
                request.vintageYear(),
                request.quantity(),
                request.unitPrice(),
                request.description().trim(),
                request.side() == TradePost.Side.SELL ? LocalDateTime.now() : null);

        return ListingResponse.from(post, me.getId());
    }

    @Transactional
    public void delete(String loginId, Long id) {
        Company me = findMyCompany(loginId);

        TradePost post = posts.findByIdForUpdate(id)
                .filter(item -> item.getDeletedAt() == null)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "매물을 찾을 수 없습니다."));

        if (!post.getCompany().getId().equals(me.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "다른 기업의 매물은 삭제할 수 없습니다.");
        }

        remover.remove(post);
    }
}