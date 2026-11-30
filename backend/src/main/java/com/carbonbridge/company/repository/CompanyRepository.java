// company/repository/CompanyRepository.java
package com.carbonbridge.company.repository;

import com.carbonbridge.company.entity.Company;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface CompanyRepository extends JpaRepository<Company, Long> {
    boolean existsByBusinessNumber(String businessNumber);

    Optional<Company> findByUser_LoginId(String loginId);
}