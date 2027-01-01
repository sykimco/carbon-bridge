package com.carbonbridge.company.repository;

import com.carbonbridge.company.entity.Company;
import org.springframework.data.jpa.repository.JpaRepository;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;
import java.util.List;

public interface CompanyRepository extends JpaRepository<Company, Long> {
    List<Company> findAllByOrderByCreatedAtDescIdDesc();
    boolean existsByBusinessNumber(String businessNumber);

    Optional<Company> findByUser_LoginId(String loginId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select company from Company company where company.id = :id")
    Optional<Company> findByIdForModerationUpdate(@Param("id") Long id);
}
