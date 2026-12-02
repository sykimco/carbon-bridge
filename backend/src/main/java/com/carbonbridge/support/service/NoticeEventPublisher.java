package com.carbonbridge.support.service;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class NoticeEventPublisher {
    private final SimpMessagingTemplate messaging;

    public NoticeEventPublisher(SimpMessagingTemplate messaging) {
        this.messaging = messaging;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void publish(NoticeService.NoticeChanged event) {
        messaging.convertAndSend("/topic/notices", event);
    }
}