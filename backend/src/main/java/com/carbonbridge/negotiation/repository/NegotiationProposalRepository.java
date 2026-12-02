package com.carbonbridge.negotiation.repository;

import com.carbonbridge.negotiation.entity.NegotiationProposal;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface NegotiationProposalRepository
                extends JpaRepository<NegotiationProposal, Long> {

        Optional<NegotiationProposal> findFirstByRoom_IdAndProposerCompany_IdOrderByIdDesc(
                        Long roomId,
                        Long companyId);

        List<NegotiationProposal> findByRoom_IdOrderByIdAsc(Long roomId);
}