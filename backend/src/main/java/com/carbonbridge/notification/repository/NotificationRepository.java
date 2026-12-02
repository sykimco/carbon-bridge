package com.carbonbridge.notification.repository;

import com.carbonbridge.notification.entity.Notification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface NotificationRepository
        extends JpaRepository<Notification, Long> {

    @EntityGraph(attributePaths = {
            "room",
            "room.requesterCompany",
            "chatMessage",
            "chatMessage.senderCompany",
            "proposal",
            "proposal.proposerCompany"
    })
    List<Notification> findByRecipientCompany_IdAndReadAtIsNullOrderByCreatedAtDescIdDesc(
            Long companyId);

    Optional<Notification> findByIdAndRecipientCompany_Id(
            Long notificationId,
            Long companyId);

    @Modifying
    @Query("""
            update Notification n
               set n.readAt = :readAt
             where n.recipientCompany.id = :companyId
               and n.readAt is null
            """)
    int markAllRead(
            @Param("companyId") Long companyId,
            @Param("readAt") LocalDateTime readAt);

    @Modifying
    @Query("""
            update Notification n
               set n.readAt = :readAt
             where n.recipientCompany.id = :companyId
               and n.room.id = :roomId
               and n.type = :type
               and n.chatMessage.id in :messageIds
               and n.readAt is null
            """)
    int markChatMessagesRead(
            @Param("companyId") Long companyId,
            @Param("roomId") Long roomId,
            @Param("type") Notification.Type type,
            @Param("messageIds") Collection<Long> messageIds,
            @Param("readAt") LocalDateTime readAt);

    @Modifying
    @Query("""
            update Notification n
               set n.readAt = :readAt
             where n.recipientCompany.id = :companyId
               and n.room.id = :roomId
               and n.type = :type
               and n.proposal.id in :proposalIds
               and n.readAt is null
            """)
    int markProposalsRead(
            @Param("companyId") Long companyId,
            @Param("roomId") Long roomId,
            @Param("type") Notification.Type type,
            @Param("proposalIds") Collection<Long> proposalIds,
            @Param("readAt") LocalDateTime readAt);

    @Modifying
    @Query("""
            delete from Notification n
             where n.room.id = :roomId
               and n.type = :type
            """)
    int deleteRequestForRoom(
            @Param("roomId") Long roomId,
            @Param("type") Notification.Type type);
}
