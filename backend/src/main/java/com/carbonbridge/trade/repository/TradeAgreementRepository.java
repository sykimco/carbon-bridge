package com.carbonbridge.trade.repository;

import com.carbonbridge.trade.entity.TradeAgreement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

import java.util.Optional;

public interface TradeAgreementRepository
        extends JpaRepository<TradeAgreement, Long> {

    boolean existsByPost_Id(Long postId);

    Optional<TradeAgreement> findByRoom_Id(Long roomId);

    @EntityGraph(attributePaths = { "sellerCompany", "buyerCompany", "post", "room" })
    @Query("""
            select a from TradeAgreement a
            where a.sellerCompany.id = :companyId
            or a.buyerCompany.id = :companyId
            order by a.agreedAt desc, a.id desc
            """)
    List<TradeAgreement> findMine(@Param("companyId") Long companyId);

    @EntityGraph(attributePaths = { "sellerCompany", "buyerCompany", "post", "room" })
    @Query("""
            select a from TradeAgreement a
            where a.id = :agreementId
            and (a.sellerCompany.id = :companyId
                or a.buyerCompany.id = :companyId)
            """)
    Optional<TradeAgreement> findMineById(
            @Param("agreementId") Long agreementId,
            @Param("companyId") Long companyId);
}