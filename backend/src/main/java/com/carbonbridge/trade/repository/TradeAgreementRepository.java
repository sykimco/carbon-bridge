package com.carbonbridge.trade.repository;

import com.carbonbridge.trade.entity.TradeAgreement;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface TradeAgreementRepository
        extends JpaRepository<TradeAgreement, Long> {

    boolean existsByPost_Id(Long postId);

    Optional<TradeAgreement> findByRoom_Id(Long roomId);
}