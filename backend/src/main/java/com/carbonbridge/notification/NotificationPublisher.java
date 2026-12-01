package com.carbonbridge.notification;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.time.LocalDateTime;

@Component
public class NotificationPublisher {
    private final ApplicationEventPublisher events;
    private final SimpMessagingTemplate messaging;

    public NotificationPublisher(
            ApplicationEventPublisher events,
            SimpMessagingTemplate messaging) {
        this.events = events;
        this.messaging = messaging;
    }

    public void negotiationRequested(
            Long roomId,
            String requesterCompanyName,
            String recipientLoginId) {
        events.publishEvent(new Delivery(
                recipientLoginId,
                new NotificationMessage(
                        "request-" + roomId,
                        "NEGOTIATION_REQUEST",
                        roomId,
                        requesterCompanyName,
                        "거래 협의를 요청했습니다.",
                        LocalDateTime.now())));
    }

    public void chatReceived(
            Long messageId,
            Long roomId,
            String senderCompanyName,
            String recipientLoginId) {
        events.publishEvent(new Delivery(
                recipientLoginId,
                new NotificationMessage(
                        "chat-" + messageId,
                        "CHAT_MESSAGE",
                        roomId,
                        senderCompanyName,
                        "새 메시지를 보냈습니다.",
                        LocalDateTime.now())));
    }

    // 협의 요청·채팅 저장 트랜잭션이 성공한 뒤에만 전송
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void deliver(Delivery delivery) {
        messaging.convertAndSendToUser(
                delivery.recipientLoginId(),
                "/queue/notifications",
                delivery.message());
    }

    public record NotificationMessage(
            String id,
            String type,
            Long roomId,
            String companyName,
            String text,
            LocalDateTime createdAt) {
    }

    private record Delivery(
            String recipientLoginId,
            NotificationMessage message) {
    }
}