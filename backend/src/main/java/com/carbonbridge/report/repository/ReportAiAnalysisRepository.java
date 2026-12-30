package com.carbonbridge.report.repository;

import com.carbonbridge.report.entity.ReportAiAnalysis;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface ReportAiAnalysisRepository
        extends JpaRepository<ReportAiAnalysis, Long> {

    /** 신고 목록용. 신고마다 라벨을 따로 조회하지 않게 한 번에 읽는다. */
    @Query("SELECT analysis FROM ReportAiAnalysis analysis LEFT JOIN FETCH analysis.labelScores")
    List<ReportAiAnalysis> findAllWithLabelScores();
}