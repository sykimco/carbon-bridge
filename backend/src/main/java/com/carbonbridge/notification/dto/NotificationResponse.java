package com.carbonbridge.notification.dto;

import com.carbonbridge.notification.entity.Notification;

import java.time.LocalDateTime;

public record NotificationResponse(
                Long id,
                Notification.Type type,
                Long roomId,
                Long chatMessageId,
                Long proposalId,
                Long inquiryId,
                String companyName,
                String text,
                LocalDateTime createdAt) {
        public static NotificationResponse from(Notification notification) {
                if (notification.getType() == Notification.Type.INQUIRY_ANSWERED) {
            return new NotificationResponse(
                    notification.getId(),
                    notification.getType(),
                    null,
                    null,
                    null,
                    notification.getInquiryReply().getInquiry().getId(),
                    "Carbon Bridge 운영팀",
                    "문의에 답변을 등록했습니다.",
                    notification.getCreatedAt()
            );
        }
                boolean request = notification.getType() == Notification.Type.NEGOTIATION_REQUEST;
                boolean accepted = notification.getType() == Notification.Type.NEGOTIATION_ACCEPTED;
                boolean consent = notification.getType() == Notification.Type.CONSENT_GIVEN;
                boolean agreement = notification.getType() == Notification.Type.AGREEMENT_COMPLETED;
                boolean chat = notification.getType() == Notification.Type.CHAT_MESSAGE;

                return new NotificationResponse(
                                notification.getId(),
                                notification.getType(),
                                notification.getRoom().getId(),
                                chat ? notification.getChatMessage().getId() : null,
                                notification.getProposal() == null ? null : notification.getProposal().getId(),
                                null,
                                (consent || agreement)
                                                ? notification.getRoom().getRecipientCompany().getId()
                                                                .equals(notification.getRecipientCompany().getId())
                                                                                ? notification.getRoom()
                                                                                                .getRequesterCompany()
                                                                                                .getCompanyName()
                                                                                : notification.getRoom()
                                                                                                .getRecipientCompany()
                                                                                                .getCompanyName()
                                                : accepted
                                                                ? notification.getRoom().getRecipientCompany()
                                                                                .getCompanyName()
                                                                : request
                                                                                ? notification.getRoom()
                                                                                                .getRequesterCompany()
                                                                                                .getCompanyName()
                                                                                : chat
                                                                                                ? notification.getChatMessage()
                                                                                                                .getSenderCompany()
                                                                                                                .getCompanyName()
                                                                                                : notification.getProposal()
                                                                                                                .getProposerCompany()
                                                                                                                .getCompanyName(),
                                agreement
                                                ? "거래 조건 합의가 완료되었습니다."
                                                : consent
                                                                ? "기업이 거래 조건에 동의했습니다."
                                                                : accepted
                                                                                ? "협의 요청을 수락했습니다. 협의가 시작되었습니다."
                                                                                : request
                                                                                                ? "거래 협의를 요청했습니다."
                                                                                                : chat
                                                                                                                ? "새 메시지를 보냈습니다."
                                                                                                                : "새 거래 조건을 제안했습니다.",
                                notification.getCreatedAt());
        }
}
