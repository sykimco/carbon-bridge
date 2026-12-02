package com.carbonbridge.notification;

import com.carbonbridge.chat.entity.ChatMessage;
import com.carbonbridge.company.entity.Company;
import com.carbonbridge.negotiation.entity.NegotiationRoom;
import com.carbonbridge.negotiation.entity.NegotiationProposal;
import com.carbonbridge.notification.dto.NotificationResponse;
import com.carbonbridge.notification.entity.Notification;
import com.carbonbridge.notification.repository.NotificationRepository;
import com.carbonbridge.support.entity.InquiryReply;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class NotificationPublisher {
        private final NotificationRepository notifications;
        private final ApplicationEventPublisher events;
        private final SimpMessagingTemplate messaging;

        public NotificationPublisher(
                        NotificationRepository notifications,
                        ApplicationEventPublisher events,
                        SimpMessagingTemplate messaging) {
                this.notifications = notifications;
                this.events = events;
                this.messaging = messaging;
        }

        @Transactional(propagation = Propagation.MANDATORY)
        public void negotiationRequested(
                        NegotiationRoom room,
                        Company recipient) {
                Notification saved = notifications.save(
                                Notification.request(recipient, room));

                events.publishEvent(new Delivery(
                                recipient.getUser().getLoginId(),
                                NotificationResponse.from(saved)));
        }

        @Transactional(propagation = Propagation.MANDATORY)
        public void negotiationAccepted(NegotiationRoom room) {
                Company requester = room.getRequesterCompany();
                Notification saved = notifications.save(Notification.accepted(requester, room));
                events.publishEvent(new Delivery(
                                requester.getUser().getLoginId(),
                                NotificationResponse.from(saved)));
        }

        @Transactional(propagation = Propagation.MANDATORY)
        public void chatReceived(
                        ChatMessage message,
                        Company recipient) {
                Notification saved = notifications.save(
                                Notification.chat(recipient, message));

                events.publishEvent(new Delivery(
                                recipient.getUser().getLoginId(),
                                NotificationResponse.from(saved)));
        }

        @Transactional(propagation = Propagation.MANDATORY)
        public void proposalReceived(
                        NegotiationProposal proposal,
                        Company recipient) {
                Notification saved = notifications.save(
                                Notification.proposal(recipient, proposal));
                events.publishEvent(new Delivery(
                                recipient.getUser().getLoginId(),
                                NotificationResponse.from(saved)));
        }

        @Transactional(propagation = Propagation.MANDATORY)
        public void consentGiven(NegotiationRoom room, Company recipient) {
                Notification saved = notifications.save(Notification.consentGiven(recipient, room));
                events.publishEvent(new Delivery(
                                recipient.getUser().getLoginId(),
                                NotificationResponse.from(saved)));
        }

        @Transactional(propagation = Propagation.MANDATORY)
        public void agreementCompleted(NegotiationRoom room, Company recipient) {
                Notification saved = notifications.save(Notification.agreementCompleted(recipient, room));
                events.publishEvent(new Delivery(
                                recipient.getUser().getLoginId(),
                                NotificationResponse.from(saved)));
        }

        // 협의방·채팅 메시지·알림 저장이 모두 커밋된 뒤에만 전송한다.
        @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
        public void deliver(Delivery delivery) {
                messaging.convertAndSendToUser(
                                delivery.recipientLoginId(),
                                "/queue/notifications",
                                delivery.notification());
        }

        @Transactional(propagation = Propagation.MANDATORY)
        public void inquiryAnswered(InquiryReply reply, Company recipient) {
                Notification saved = notifications.save(
                                Notification.inquiryAnswered(recipient, reply));

                events.publishEvent(new Delivery(
                                recipient.getUser().getLoginId(),
                                NotificationResponse.from(saved)));
        }

        private record Delivery(
                        String recipientLoginId,
                        NotificationResponse notification) {
        }
}
