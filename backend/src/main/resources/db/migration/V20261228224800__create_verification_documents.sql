-- 기업 인증을 신청할 때 올린 PDF. 심사가 끝나면 삭제하므로 기업마다 한 건만 둔다.
CREATE TABLE verification_documents (
    company_id BIGINT NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    content MEDIUMBLOB NOT NULL,

    CONSTRAINT pk_verification_documents
        PRIMARY KEY (company_id),

    CONSTRAINT fk_verification_documents_company
        FOREIGN KEY (company_id)
        REFERENCES companies (company_id)
);
