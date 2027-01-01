package com.carbonbridge.report.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;

@Getter
@Entity
@Table(name = "moderation_case_messages")
public class ModerationCaseMessage {

    @Id
    @Column(name = "message_id")
    private Long messageId;

    @Column(name = "case_key", nullable = false, length = 100)
    private String caseKey;

    protected ModerationCaseMessage() {
    }

    public ModerationCaseMessage(Long messageId, String caseKey) {
        this.messageId = messageId;
        this.caseKey = caseKey;
    }
}