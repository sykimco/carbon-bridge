package com.carbonbridge.company.repository;

import com.carbonbridge.company.entity.VerificationDocument;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

/** 파일 내용이 커서, 이름만 보거나 지울 때는 내용을 읽지 않는다. */
public interface VerificationDocumentRepository extends JpaRepository<VerificationDocument, Long> {
    @Query("select d.fileName from VerificationDocument d where d.companyId = :companyId")
    Optional<String> findFileName(@Param("companyId") Long companyId);

    @Modifying
    @Query("delete from VerificationDocument d where d.companyId = :companyId")
    void deleteByCompany(@Param("companyId") Long companyId);
}
