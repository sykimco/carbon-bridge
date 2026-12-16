package com.carbonbridge.negotiation.repository;

import com.carbonbridge.negotiation.entity.NegotiationConsent;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface NegotiationConsentRepository
        extends JpaRepository<NegotiationConsent, Long> {

    Optional<NegotiationConsent> findByRoom_IdAndCompany_Id(
            Long roomId,
            Long companyId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select consent from NegotiationConsent consent
            where consent.room.id = :roomId and consent.company.id = :companyId
            """)
    Optional<NegotiationConsent> findByRoomAndCompanyForUpdate(
            @Param("roomId") Long roomId,
            @Param("companyId") Long companyId);
}
