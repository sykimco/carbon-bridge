package com.carbonbridge.negotiation.repository;

import com.carbonbridge.negotiation.entity.NegotiationConsent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface NegotiationConsentRepository
        extends JpaRepository<NegotiationConsent, Long> {

    Optional<NegotiationConsent> findByRoom_IdAndCompany_Id(
            Long roomId,
            Long companyId);
}