package com.carbonbridge.report.service;

import com.carbonbridge.chat.repository.ChatMessageRepository;
import com.carbonbridge.company.entity.Company;
import com.carbonbridge.company.repository.CompanyRepository;
import com.carbonbridge.negotiation.entity.NegotiationRoom;
import com.carbonbridge.negotiation.repository.NegotiationRoomRepository;
import com.carbonbridge.report.dto.CreateReportRequest;
import com.carbonbridge.report.dto.ReportResponse;
import com.carbonbridge.report.dto.ResolveReportRequest;
import com.carbonbridge.report.entity.Report;
import com.carbonbridge.report.repository.ReportRepository;
import com.carbonbridge.user.entity.User;
import com.carbonbridge.user.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import com.carbonbridge.report.dto.ReportAiAnalysisResponse;
import com.carbonbridge.report.repository.ReportAiAnalysisRepository;

import java.util.List;

@Service
public class ReportService {
    private final ReportRepository reports;
    private final NegotiationRoomRepository rooms;
    private final CompanyRepository companies;
    private final UserRepository users;
    private final ChatMessageRepository messages;
    private final ReportAiAnalysisService aiAnalysisService;
    private final ReportAiAnalysisRepository aiAnalyses;

    public ReportService(
            ReportRepository reports,
            NegotiationRoomRepository rooms,
            CompanyRepository companies,
            UserRepository users,
            ChatMessageRepository messages,
            ReportAiAnalysisService aiAnalysisService,
            ReportAiAnalysisRepository aiAnalyses) {
        this.reports = reports;
        this.rooms = rooms;
        this.companies = companies;
        this.users = users;
        this.messages = messages;
        this.aiAnalysisService = aiAnalysisService;
        this.aiAnalyses = aiAnalyses;
    }

    @Transactional
    public Long create(String loginId, Long roomId, CreateReportRequest request) {
        Company reporter = companies.findByUser_LoginId(loginId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN));

        NegotiationRoom room = rooms.findById(roomId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));

        Long reporterId = reporter.getId();
        Company target;

        if (room.getRequesterCompany().getId().equals(reporterId)) {
            target = room.getRecipientCompany();
        } else if (room.getRecipientCompany().getId().equals(reporterId)) {
            target = room.getRequesterCompany();
        } else {
            // 다른 회사가 협의방 번호만 알아내어 신고하는 것을 막는다.
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }

        Report report = reports.save(new Report(
                room,
                reporter,
                target,
                request.reason(),
                request.description().trim()));
        aiAnalysisService.requestAnalysis(report);
        return report.getId();
    }

    @Transactional(readOnly = true)
    public List<ReportResponse> list() {
        return reports.findAllByOrderByCreatedAtDescIdDesc()
                .stream()
                .map(report -> ReportResponse.from(report, List.of(), null))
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

    private ReportResponse response(Report report) {
        ReportAiAnalysisResponse aiAnalysis = aiAnalyses.findById(report.getId())
                .map(ReportAiAnalysisResponse::from)
                .orElse(null);

        return ReportResponse.from(
                report,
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