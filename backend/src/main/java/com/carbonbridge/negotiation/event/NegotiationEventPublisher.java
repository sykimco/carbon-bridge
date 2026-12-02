package com.carbonbridge.negotiation.event;

import com.carbonbridge.negotiation.dto.NegotiationEventMessage;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class NegotiationEventPublisher {
    private final SimpMessagingTemplate messaging;

    public NegotiationEventPublisher(SimpMessagingTemplate messaging) {
        this.messaging = messaging;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void deliver(NegotiationEvent event) {
        NegotiationEventMessage message = new NegotiationEventMessage(
                event.type(),
                event.roomId(),
                event.postId(),
                event.actorCompanyId(),
                event.proposalId());

        for (String loginId : event.recipientLoginIds()) {
            messaging.convertAndSendToUser(
                    loginId,
                    "/queue/negotiations",
                    message);
        }
    }
}