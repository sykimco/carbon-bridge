package com.carbonbridge.listing.repository;

import com.carbonbridge.listing.entity.TradePost;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TradePostRepository extends JpaRepository<TradePost, Long> {
    List<TradePost> findByStatusAndVisibilityAndDeletedAtIsNullOrderByCreatedAtDesc(
            String status, String visibility);

    List<TradePost> findByCompany_IdAndDeletedAtIsNullOrderByCreatedAtDesc(
            Long companyId);
}