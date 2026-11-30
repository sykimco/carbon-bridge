// company/repository/CompanyManagerRepository.java
package com.carbonbridge.company.repository;

import com.carbonbridge.company.entity.CompanyManager;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface CompanyManagerRepository extends JpaRepository<CompanyManager, Long> {
    Optional<CompanyManager> findFirstByCompany_IdAndPrimaryTrueOrderByIdAsc(
            Long companyId);
}