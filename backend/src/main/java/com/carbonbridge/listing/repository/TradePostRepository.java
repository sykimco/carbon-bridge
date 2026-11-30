package com.carbonbridge.listing.repository;

import com.carbonbridge.listing.entity.TradePost;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TradePostRepository extends JpaRepository<TradePost, Long> {
}