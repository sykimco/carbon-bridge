package com.carbonbridge.report.entity;

import jakarta.persistence.*;
import com.carbonbridge.report.service.ModerationPolicy.ViolationType;
import lombok.Getter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.MapKeyJdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Getter
@Entity
@Table(name = "report_ai_analyses")
public class ReportAiAnalysis {

    public enum Status {
        PENDING, READY, FAILED, SKIPPED
    }

    public enum Outcome {
        DETECTED, NONE, UNCERTAIN
    }

    public enum Label {
        FRAUD, SPAM, ABUSE, IMPERSONATION
    }

    @Id
    @Column(name = "report_id")
    private Long reportId;

    @MapsId
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "report_id", nullable = false)
    private Report report;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private Status status;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(length = 20)
    private Outcome outcome;

    @Column(name = "model_version", length = 100)
    private String modelVersion;

    @Column(name = "analyzed_at")
    private LocalDateTime analyzedAt;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "ollama_result")
    private OllamaResult ollamaResult;

    public record OllamaResult(String verdict, List<Long> evidenceMessageIds, List<OllamaFinding> findings) {
        public OllamaResult {
            evidenceMessageIds = evidenceMessageIds == null ? List.of() : List.copyOf(evidenceMessageIds);
            findings = findings == null ? List.of() : List.copyOf(findings);
        }
    }

    public record OllamaFinding(ViolationType type, List<Long> evidenceMessageIds) {
        public OllamaFinding {
            Objects.requireNonNull(type);
            evidenceMessageIds = List.copyOf(evidenceMessageIds);
            if (evidenceMessageIds.isEmpty()) {
                throw new IllegalArgumentException("위반 정황에는 근거 메시지가 필요합니다.");
            }
        }
    }

    @ElementCollection
    @CollectionTable(name = "report_ai_analysis_labels", joinColumns = @JoinColumn(name = "report_id"))
    @MapKeyEnumerated(EnumType.STRING)
    @MapKeyJdbcTypeCode(SqlTypes.VARCHAR)
    @MapKeyColumn(name = "label", nullable = false, length = 20)
    @Column(name = "prediction_score", nullable = false, precision = 6, scale = 5)
    private Map<Label, BigDecimal> labelScores = new HashMap<>();

    protected ReportAiAnalysis() {
    }

    public ReportAiAnalysis(Report report) {
        this.report = Objects.requireNonNull(report, "신고가 필요합니다.");
        this.status = Status.PENDING;
    }

    public Map<Label, BigDecimal> getLabelScores() {
        return Map.copyOf(labelScores);
    }

    public void complete(
            Outcome outcome,
            String modelVersion,
            Map<Label, BigDecimal> labelScores) {
        requirePending();

        Objects.requireNonNull(outcome, "분석 결과가 필요합니다.");
        Map<Label, BigDecimal> scores = Map.copyOf(labelScores);

        if (modelVersion == null || modelVersion.isBlank() || modelVersion.length() > 100) {
            throw new IllegalArgumentException("모델 버전이 올바르지 않습니다.");
        }

        if ((outcome == Outcome.DETECTED) != !scores.isEmpty()) {
            throw new IllegalArgumentException("탐지 결과와 라벨 목록이 일치하지 않습니다.");
        }

        for (BigDecimal score : scores.values()) {
            if (score.signum() < 0 || score.compareTo(BigDecimal.ONE) > 0) {
                throw new IllegalArgumentException("라벨 점수는 0부터 1 사이여야 합니다.");
            }
        }

        this.outcome = outcome;
        this.modelVersion = modelVersion;
        this.analyzedAt = LocalDateTime.now(ZoneOffset.UTC);
        this.labelScores.putAll(scores);
        this.status = Status.READY;
    }

    public void markFailed() {
        requirePending();
        this.status = Status.FAILED;
    }

    public void completeOllama(String model, String verdict, List<OllamaFinding> findings) {
        requirePending();
        Outcome result = switch (verdict) {
            case "DETECTED" -> Outcome.DETECTED;
            case "NONE" -> Outcome.NONE;
            case "UNCERTAIN" -> Outcome.UNCERTAIN;
            default -> throw new IllegalArgumentException("알 수 없는 Ollama 판정입니다.");
        };
        if ((result == Outcome.DETECTED) != !findings.isEmpty()) {
            throw new IllegalArgumentException("조사 판정과 위반 정황이 일치하지 않습니다.");
        }
        this.outcome = result;
        this.ollamaResult = new OllamaResult(verdict, List.of(), findings);
        this.modelVersion = model;
        this.analyzedAt = LocalDateTime.now(ZoneOffset.UTC);
        this.status = Status.READY;
    }

    public void markSkipped() {
        requirePending();
        this.status = Status.SKIPPED;
    }

    private void requirePending() {
        if (status != Status.PENDING) {
            throw new IllegalStateException("분석 대기 상태에서만 결과를 기록할 수 있습니다.");
        }
    }
}
