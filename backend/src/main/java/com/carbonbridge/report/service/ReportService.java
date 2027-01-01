package com.carbonbridge.report.service;

import com.carbonbridge.chat.repository.ChatMessageRepository;
import com.carbonbridge.company.entity.Company;
import com.carbonbridge.company.repository.CompanyRepository;
import com.carbonbridge.negotiation.entity.NegotiationRoom;
import com.carbonbridge.negotiation.repository.NegotiationRoomRepository;
import com.carbonbridge.report.dto.CreateReportRequest;
import com.carbonbridge.report.dto.ReportAiAnalysisResponse;
import com.carbonbridge.report.dto.ReportPenalty;
import com.carbonbridge.report.dto.ReportResponse;
import com.carbonbridge.report.dto.ResolveReportRequest;
import com.carbonbridge.report.entity.Report;
import com.carbonbridge.report.entity.ReportAiAnalysis;
import com.carbonbridge.report.repository.ModerationViolationPointRepository;
import com.carbonbridge.report.repository.ReportAiAnalysisRepository;
import com.carbonbridge.report.repository.ReportRepository;
import com.carbonbridge.report.service.ModerationPolicy.Decision;
import com.carbonbridge.report.service.ModerationPolicy.ViolationType;
import com.carbonbridge.user.entity.User;
import com.carbonbridge.user.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class ReportService {
    private final ReportRepository reports;
    private final NegotiationRoomRepository rooms;
    private final CompanyRepository companies;
    private final UserRepository users;
    private final ChatMessageRepository messages;
    private final ReportAiAnalysisService aiAnalysisService;
    private final ReportAiAnalysisRepository aiAnalyses;
    private final ModerationConfirmationService confirmations;
    private final ModerationViolationPointRepository points;

    public ReportService(
            ReportRepository reports,
            NegotiationRoomRepository rooms,
            CompanyRepository companies,
            UserRepository users,
            ChatMessageRepository messages,
            ReportAiAnalysisService aiAnalysisService,
            ReportAiAnalysisRepository aiAnalyses,
            ModerationConfirmationService confirmations,
            ModerationViolationPointRepository points) {
        this.reports = reports;
        this.rooms = rooms;
        this.companies = companies;
        this.users = users;
        this.messages = messages;
        this.aiAnalysisService = aiAnalysisService;
        this.aiAnalyses = aiAnalyses;
        this.confirmations = confirmations;
        this.points = points;
    }

    @Transactional
    public Long create(String loginId, Long roomId, CreateReportRequest request) {
        Company reporter = companies.findByUser_LoginId(loginId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN));

        NegotiationRoom room = rooms.findById(roomId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));

        Company target = counterparty(room, reporter.getId());

        Long targetMessageId = request.targetMessageId();

        if (targetMessageId != null
                && messages.findByIdAndRoom_IdAndSenderCompany_Id(
                        targetMessageId, room.getId(), target.getId()).isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "이 협의방에서 상대 기업이 보낸 메시지를 선택해 주세요.");
        }

        Report report = reports.save(new Report(
                room, reporter, target, request.reason(),
                request.description().trim(), targetMessageId));
        // 조사는 커밋 뒤에 시작한다. AI 서버 상태와 관계없이 신고는 저장된다.
        if (aiAnalysisService.usesOllama()) {
            aiAnalysisService.requestOllamaAnalysis(
                    report,
                    aiAnalysisService.evidenceFor(roomId, targetMessageId, target.getId()));
        } else {
            aiAnalysisService.requestAnalysis(report);
        }
        return report.getId();
    }

    private Company counterparty(NegotiationRoom room, Long companyId) {
        if (room.getRequesterCompany().getId().equals(companyId)) {
            return room.getRecipientCompany();
        }
        if (room.getRecipientCompany().getId().equals(companyId)) {
            return room.getRequesterCompany();
        }
        throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }

    @Transactional(readOnly = true)
    public List<ReportResponse> list() {
        Map<Long, ReportAiAnalysisResponse> analysisByReport = aiAnalyses.findAllWithLabelScores()
                .stream()
                .collect(Collectors.toMap(
                        ReportAiAnalysis::getReportId, ReportAiAnalysisResponse::from));
        Map<Long, List<ReportPenalty>> penaltiesByReport = points.findAllReportPenalties()
                .stream()
                .collect(Collectors.groupingBy(ReportPenalty::reportId));

        return reports.findAllByOrderByCreatedAtDescIdDesc()
                .stream()
                .map(report -> ReportResponse.from(
                        report,
                        penaltiesByReport.getOrDefault(report.getId(), List.of()),
                        List.of(),
                        analysisByReport.get(report.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public ReportResponse detail(Long id) {
        Report report = reports.findWithRoomById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));

        return response(report);
    }

    @Transactional
    public ReportResponse startReview(String adminLoginId, Long reportId) {
        Report report = lockedReport(reportId);
        User admin = admin(adminLoginId);

        if (report.getStatus() != Report.Status.PENDING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "이미 검토가 시작된 신고입니다.");
        }

        report.startReview(admin);
        return response(report);
    }

    @Transactional
    public ReportResponse resolve(
            String adminLoginId,
            Long reportId,
            ResolveReportRequest request) {
        Report report = lockedReport(reportId);
        User admin = admin(adminLoginId);

        if (report.getStatus() != Report.Status.REVIEWING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "검토 중인 신고만 처리할 수 있습니다.");
        }
        if (!report.getReviewer().getId().equals(admin.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "검토를 시작한 관리자가 처리해야 합니다.");
        }
        if (request.decision() == Report.Decision.BANNED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "영구 이용제한은 이 처리 화면에서 선택할 수 없습니다.");
        }

        report.resolve(request.decision(), request.memo().trim());

        // SUSPENDED일 때 아래 6단계의 계정 상태 및 제재 이력을
        // 같은 트랜잭션에서 저장해야 한다.
        return response(report);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Optional<Decision> confirmIncident(
            String adminLoginId,
            Long reportId,
            Set<ViolationType> confirmedTypes
    ) {
        User reviewer = admin(adminLoginId);
        Report report = lockedReport(reportId);

        if (report.getStatus() != Report.Status.REVIEWING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "검토 중인 신고만 위반을 확정할 수 있습니다.");
        }

        if (!report.getReviewer().getId().equals(reviewer.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "검토를 시작한 관리자만 위반을 확정할 수 있습니다.");
        }

        if (confirmedTypes.stream().anyMatch(type -> type.points() <= 0)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "점수를 부과할 수 있는 위반 유형을 선택해 주세요.");
        }

        return confirmations.recordConfirmedIncident(reportId, confirmedTypes);
    }

    private ReportResponse response(Report report) {
        ReportAiAnalysisResponse aiAnalysis = aiAnalyses.findById(report.getId())
                .map(ReportAiAnalysisResponse::from)
                .orElse(null);

        return ReportResponse.from(
                report,
                points.findReportPenalties(report.getId()),
                messages.findByRoom_IdOrderByIdAsc(report.getRoom().getId()),
                aiAnalysis);
    }

    private Report lockedReport(Long id) {
        return reports.findByIdForUpdate(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    private User admin(String loginId) {
        User user = users.findByLoginId(loginId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN));

        if (!"ADMIN".equals(user.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        return user;
    }
}
