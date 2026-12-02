// company/repository/CompanyRepository.java
package com.carbonbridge.company.repository;

import com.carbonbridge.company.entity.Company;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.List;

public interface CompanyRepository extends JpaRepository<Company, Long> {
    List<Company> findAllByOrderByCreatedAtDescIdDesc();
    boolean existsByBusinessNumber(String businessNumber);

    Optional<Company> findByUser_LoginId(String loginId);
}
