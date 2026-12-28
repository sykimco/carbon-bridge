package com.carbonbridge.admin.service;

import com.carbonbridge.admin.dto.AdminListingResponse;
import com.carbonbridge.listing.entity.TradePost;
import com.carbonbridge.listing.repository.TradePostRepository;
import com.carbonbridge.listing.service.ListingRemover;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class AdminListingService {
    private final TradePostRepository posts;
    private final ListingRemover remover;

    public AdminListingService(TradePostRepository posts, ListingRemover remover) {
        this.posts = posts;
        this.remover = remover;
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

    @Transactional
    public AdminListingResponse hide(Long id, String reason) {
        TradePost post = lockedPost(id);
        post.hide(reason);
        return AdminListingResponse.from(post);
    }

    @Transactional
    public AdminListingResponse show(Long id) {
        TradePost post = lockedPost(id);
        post.show();
        return AdminListingResponse.from(post);
    }

    @Transactional
    public void delete(Long id) {
        TradePost post = lockedPost(id);
        if (!"OPEN".equals(post.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "합의가 끝난 게시물은 삭제할 수 없습니다.");
        }
        remover.remove(post);
    }

    // 합의로 모집이 종료되는 순간과 겹쳐도 예전 상태로 덮어쓰지 않게 행을 잠그고 읽는다.
    private TradePost lockedPost(Long id) {
        return posts.findByIdForUpdate(id)
                .filter(post -> post.getDeletedAt() == null)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "게시물을 찾을 수 없습니다."));
    }
}
