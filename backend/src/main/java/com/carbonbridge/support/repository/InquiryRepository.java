package com.carbonbridge.support.repository;

import com.carbonbridge.support.entity.Inquiry;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface InquiryRepository extends JpaRepository<Inquiry, Long> {
    @EntityGraph(attributePaths = "company")
    List<Inquiry> findByCompany_IdOrderByCreatedAtDescIdDesc(Long companyId);

    @EntityGraph(attributePaths = "company")
    List<Inquiry> findAllByOrderByCreatedAtDescIdDesc();

    @EntityGraph(attributePaths = "company")
    Optional<Inquiry> findByIdAndCompany_Id(Long id, Long companyId);
}