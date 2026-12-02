package com.carbonbridge.notification.entity;

import com.carbonbridge.chat.entity.ChatMessage;
import com.carbonbridge.company.entity.Company;
import com.carbonbridge.negotiation.entity.NegotiationRoom;
import com.carbonbridge.support.entity.InquiryReply;
import com.carbonbridge.negotiation.entity.NegotiationProposal;
import jakarta.persistence.*;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Entity
@Table(name = "notifications")
public class Notification {
    public enum Type {
        NEGOTIATION_REQUEST,
        NEGOTIATION_ACCEPTED,
        CHAT_MESSAGE,
        PROPOSAL_SUBMITTED,
        CONSENT_GIVEN,
        AGREEMENT_COMPLETED,
        INQUIRY_ANSWERED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "notification_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "recipient_company_id")
    private Company recipientCompany;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "negotiation_id")
    private NegotiationRoom room;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "inquiry_reply_id")
    private InquiryReply inquiryReply;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "chat_message_id")
    private ChatMessage chatMessage;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "proposal_id")
    private NegotiationProposal proposal;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private Type type;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "read_at")
    private LocalDateTime readAt;

    protected Notification() {
    }

    public static Notification request(Company recipient, NegotiationRoom room) {
        Notification notification = new Notification();
        notification.recipientCompany = recipient;
        notification.room = room;
        notification.type = Type.NEGOTIATION_REQUEST;
        notification.createdAt = LocalDateTime.now();
        return notification;
    }

    public static Notification accepted(Company recipient, NegotiationRoom room) {
        Notification notification = new Notification();
        notification.recipientCompany = recipient;
        notification.room = room;
        notification.type = Type.NEGOTIATION_ACCEPTED;
        notification.createdAt = LocalDateTime.now();
        return notification;
    }

    public static Notification chat(Company recipient, ChatMessage message) {
        Notification notification = new Notification();
        notification.recipientCompany = recipient;
        notification.room = message.getRoom();
        notification.chatMessage = message;
        notification.type = Type.CHAT_MESSAGE;
        notification.createdAt = LocalDateTime.now();
        return notification;
    }

    public static Notification proposal(Company recipient, NegotiationProposal proposal) {
        Notification notification = new Notification();
        notification.recipientCompany = recipient;
        notification.room = proposal.getRoom();
        notification.proposal = proposal;
        notification.type = Type.PROPOSAL_SUBMITTED;
        notification.createdAt = LocalDateTime.now();
        return notification;
    }

    public static Notification consentGiven(Company recipient, NegotiationRoom room) {
        Notification notification = new Notification();
        notification.recipientCompany = recipient;
        notification.room = room;
        notification.type = Type.CONSENT_GIVEN;
        notification.createdAt = LocalDateTime.now();
        return notification;
    }

    public static Notification agreementCompleted(Company recipient, NegotiationRoom room) {
        Notification notification = new Notification();
        notification.recipientCompany = recipient;
        notification.room = room;
        notification.type = Type.AGREEMENT_COMPLETED;
        notification.createdAt = LocalDateTime.now();
        return notification;
    }

    public void markRead() {
        if (readAt == null) {
            readAt = LocalDateTime.now();
        }
    }

    public static Notification inquiryAnswered(
            Company recipient,
            InquiryReply reply) {
        Notification notification = new Notification();
        notification.recipientCompany = recipient;
        notification.inquiryReply = reply;
        notification.type = Type.INQUIRY_ANSWERED;
        notification.createdAt = LocalDateTime.now();
        return notification;
    }
}
