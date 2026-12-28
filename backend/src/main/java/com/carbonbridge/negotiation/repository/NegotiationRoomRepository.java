package com.carbonbridge.negotiation.repository;

import com.carbonbridge.negotiation.entity.NegotiationRoom;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.carbonbridge.company.dto.CompanyActivityCount;

import java.util.Optional;

public interface NegotiationRoomRepository
                extends JpaRepository<NegotiationRoom, Long> {

        @Query("select count(room) from NegotiationRoom room where room.status = :status and (room.requesterCompany.id = :companyId or room.recipientCompany.id = :companyId)")
        long countForCompanyByStatus(@Param("companyId") Long companyId,
                        @Param("status") NegotiationRoom.Status status);

        // 동일 매물에 대한 기업의 협의 요청 중복확인
        boolean existsByPost_IdAndRequesterCompany_Id(
                        Long postId, Long requesterCompanyId);

        // 기존 협의 요청 조회
        Optional<NegotiationRoom> findByPost_IdAndRequesterCompany_Id(
                        Long postId, Long requesterCompanyId);

        // 같은 매물의 다른 협의방 조회
        @EntityGraph(attributePaths = {
                        "post", "requesterCompany", "recipientCompany"
        })
        List<NegotiationRoom> findByPost_IdOrderByIdAsc(Long postId);

        // 요청하거나 받은 협의 목록
        @EntityGraph(attributePaths = {
                        "post", "requesterCompany", "recipientCompany"
        })
        List<NegotiationRoom> findByRequesterCompany_IdOrRecipientCompany_IdOrderByUpdatedAtDesc(
                        Long requesterCompanyId,
                        Long recipientCompanyId);

        // 수락, 거절 처리 시 잠금 조회
        @Lock(LockModeType.PESSIMISTIC_WRITE)
        @Query("select room from NegotiationRoom room where room.id = :id")
        Optional<NegotiationRoom> findByIdForUpdate(@Param("id") Long id);

        @Query(value = """
                                SELECT roles.company_id AS companyId,
                                CAST(SUM(roles.room_count) AS SIGNED) AS total
                                FROM (
                                        SELECT requester_company_id AS company_id, COUNT(*) AS room_count
                                        FROM negotiation_rooms
                                        WHERE status = :status
                                        GROUP BY requester_company_id

                                        UNION ALL

                                        SELECT recipient_company_id AS company_id, COUNT(*) AS room_count
                                        FROM negotiation_rooms
                                        WHERE status = :status
                                        GROUP BY recipient_company_id
                                ) roles
                                GROUP BY roles.company_id
                        """, nativeQuery = true)
        List<CompanyActivityCount> countParticipatingRoomsByCompany(
                        @Param("status") String status);
}
