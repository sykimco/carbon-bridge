package com.carbonbridge.report.repository;

import com.carbonbridge.report.entity.Report;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.carbonbridge.company.dto.CompanyActivityCount;

import java.util.List;
import java.util.Optional;

public interface ReportRepository extends JpaRepository<Report, Long> {
        long countByReportedCompany_Id(Long companyId);

        @EntityGraph(attributePaths = {
                        "room", "reporterCompany", "reportedCompany"
        })
        List<Report> findAllByOrderByCreatedAtDescIdDesc();

        @EntityGraph(attributePaths = {
                        "room", "reporterCompany", "reportedCompany"
        })
        Optional<Report> findWithRoomById(Long id);

        @Lock(LockModeType.PESSIMISTIC_WRITE)
        @Query("select r from Report r where r.id = :id")
        Optional<Report> findByIdForUpdate(@Param("id") Long id);

        @Query("""
                        select report.reportedCompany.id as companyId, count(report) as total
                        from Report report
                        group by report.reportedCompany.id
                        """)
        List<CompanyActivityCount> countReceivedReportsByCompany();
}
