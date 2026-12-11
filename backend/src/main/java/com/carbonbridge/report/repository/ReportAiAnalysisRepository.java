package com.carbonbridge.report.repository;

import com.carbonbridge.report.entity.ReportAiAnalysis;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReportAiAnalysisRepository
        extends JpaRepository<ReportAiAnalysis, Long> {
}