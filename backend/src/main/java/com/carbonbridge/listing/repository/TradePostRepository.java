package com.carbonbridge.listing.repository;

import com.carbonbridge.listing.entity.TradePost;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;
import java.util.List;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.carbonbridge.company.dto.CompanyActivityCount;
import java.util.Optional;

public interface TradePostRepository extends JpaRepository<TradePost, Long> {
        long countByCompany_IdAndDeletedAtIsNull(Long companyId);


        @EntityGraph(attributePaths = "company")
        List<TradePost> findByStatusAndVisibilityAndDeletedAtIsNullOrderByCreatedAtDesc(
                        String status, String visibility);

        List<TradePost> findByCompany_IdAndDeletedAtIsNullOrderByCreatedAtDesc(
                        Long companyId);

        // 매물 행 잠금 조회
        @Lock(LockModeType.PESSIMISTIC_WRITE)
        @Query("select post from TradePost post where post.id = :id")
        Optional<TradePost> findByIdForUpdate(@Param("id") Long id);

        @EntityGraph(attributePaths = "company")
        List<TradePost> findByDeletedAtIsNullOrderByCreatedAtDescIdDesc();

        @EntityGraph(attributePaths = "company")
        Optional<TradePost> findByIdAndDeletedAtIsNull(Long id);

        @Query("""
                        select post.company.id as companyId, count(post) as total
                        from TradePost post
                        where post.deletedAt is null
                        group by post.company.id
                        """)
        List<CompanyActivityCount> countActiveListingsByCompany();
}
