package com.carbonbridge.company.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;

/** 심사 중인 기업이 올린 PDF. 심사가 끝나면 삭제한다. */
@Getter
@Entity
@Table(name = "verification_documents")
public class VerificationDocument {
    @Id
    @Column(name = "company_id")
    private Long companyId;

    @Column(name = "file_name", nullable = false, length = 255)
    private String fileName;

    @Column(name = "content", nullable = false, columnDefinition = "MEDIUMBLOB")
    private byte[] content;

    protected VerificationDocument() {
    }

    public VerificationDocument(Long companyId, String fileName, byte[] content) {
        this.companyId = companyId;
        this.fileName = fileName;
        this.content = content;
    }
}
