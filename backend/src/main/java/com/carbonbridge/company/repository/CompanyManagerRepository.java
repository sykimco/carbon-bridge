// company/repository/CompanyManagerRepository.java
package com.carbonbridge.company.repository;

import com.carbonbridge.company.entity.CompanyManager;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CompanyManagerRepository extends JpaRepository<CompanyManager, Long> {
}