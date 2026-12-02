package com.carbonbridge.notification.service;

import com.carbonbridge.company.entity.Company;
import com.carbonbridge.company.repository.CompanyRepository;
import com.carbonbridge.notification.dto.NotificationResponse;
import com.carbonbridge.notification.entity.Notification;
import com.carbonbridge.notification.repository.NotificationRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class NotificationService {
    private final NotificationRepository notifications;
    private final CompanyRepository companies;

    public NotificationService(
            NotificationRepository notifications,
            CompanyRepository companies) {
        this.notifications = notifications;
        this.companies = companies;
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> unread(String loginId) {
        Long companyId = myCompany(loginId).getId();

        return notifications
                .findByRecipientCompany_IdAndReadAtIsNullOrderByCreatedAtDescIdDesc(
                        companyId)
                .stream()
                .map(NotificationResponse::from)
                .toList();
    }

    @Transactional
    public void markOneRead(String loginId, Long notificationId) {
        Long companyId = myCompany(loginId).getId();

        Notification notification = notifications
                .findByIdAndRecipientCompany_Id(notificationId, companyId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "알림을 찾을 수 없습니다."));

        notification.markRead();
    }

    @Transactional
    public void markAllRead(String loginId) {
        notifications.markAllRead(
                myCompany(loginId).getId(),
                LocalDateTime.now());
    }

    @Transactional
    public void markRoomMessagesRead(
            String loginId,
            Long roomId,
            List<Long> messageIds) {
        notifications.markChatMessagesRead(
                myCompany(loginId).getId(),
                roomId,
                Notification.Type.CHAT_MESSAGE,
                messageIds,
                LocalDateTime.now());
    }

    @Transactional
    public void markRoomProposalsRead(
            String loginId,
            Long roomId,
            List<Long> proposalIds) {
        notifications.markProposalsRead(
                myCompany(loginId).getId(),
                roomId,
                Notification.Type.PROPOSAL_SUBMITTED,
                proposalIds,
                LocalDateTime.now());
    }

    // 협의 요청 취소 트랜잭션 안에서 호출한다.
    @Transactional(propagation = Propagation.MANDATORY)
    public void deleteRequestForRoom(Long roomId) {
        notifications.deleteRequestForRoom(
                roomId,
                Notification.Type.NEGOTIATION_REQUEST);
    }

    private Company myCompany(String loginId) {
        return companies.findByUser_LoginId(loginId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "기업 정보를 찾을 수 없습니다."));
    }
}
