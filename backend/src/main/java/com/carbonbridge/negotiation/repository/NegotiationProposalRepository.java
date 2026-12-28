package com.carbonbridge.negotiation.repository;

import com.carbonbridge.negotiation.entity.NegotiationProposal;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface NegotiationProposalRepository
                extends JpaRepository<NegotiationProposal, Long> {

        Optional<NegotiationProposal> findFirstByRoom_IdAndProposerCompany_IdOrderByIdDesc(
                        Long roomId,
                        Long companyId);

        List<NegotiationProposal> findByRoom_IdOrderByIdAsc(Long roomId);

        // 여러 협의방의 기업별 최신 제안을 한 번에 조회
        @Query("""
                        select proposal from NegotiationProposal proposal
                        where proposal.id in (
                            select max(latest.id) from NegotiationProposal latest
                            where latest.room.id in :roomIds
                            group by latest.room.id, latest.proposerCompany.id
                        )
                        """)
        List<NegotiationProposal> findLatestByRoomIds(
                        @Param("roomIds") Collection<Long> roomIds);
}