package com.carbonbridge.chat.entity;

import com.carbonbridge.company.entity.Company;
import com.carbonbridge.negotiation.entity.NegotiationRoom;
import jakarta.persistence.*;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Entity
@Table(name = "chat_messages")
public class ChatMessage {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "message_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "negotiation_id", nullable = false)
    private NegotiationRoom room;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "sender_company_id", nullable = false)
    private Company senderCompany;

    @Column(nullable = false, length = 2000)
    private String content;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    protected ChatMessage() {
    }

    public ChatMessage(NegotiationRoom room, Company senderCompany, String content) {
        this.room = room;
        this.senderCompany = senderCompany;
        this.content = content;
        this.createdAt = LocalDateTime.now();
    }
}