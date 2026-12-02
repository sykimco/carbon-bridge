package com.carbonbridge.support.service;

import com.carbonbridge.company.entity.Company;
import com.carbonbridge.company.repository.CompanyRepository;
import com.carbonbridge.notification.NotificationPublisher;
import com.carbonbridge.support.dto.InquiryRequest;
import com.carbonbridge.support.dto.InquiryResponse;
import com.carbonbridge.support.entity.Inquiry;
import com.carbonbridge.support.entity.InquiryReply;
import com.carbonbridge.support.repository.InquiryRepository;
import com.carbonbridge.support.repository.InquiryReplyRepository;
import com.carbonbridge.user.entity.User;
import com.carbonbridge.user.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class InquiryService {
    private final CompanyRepository companies;
    private final UserRepository users;
    private final InquiryRepository inquiries;
    private final InquiryReplyRepository replies;
    private final NotificationPublisher notifications;

    public InquiryService(
            CompanyRepository companies,
            UserRepository users,
            InquiryRepository inquiries,
            InquiryReplyRepository replies,
            NotificationPublisher notifications) {
        this.companies = companies;
        this.users = users;
        this.inquiries = inquiries;
        this.replies = replies;
        this.notifications = notifications;
    }

    @Transactional
    public InquiryResponse create(String loginId, InquiryRequest request) {
        Company company = myCompany(loginId);
        Inquiry inquiry = inquiries.save(new Inquiry(
                company,
                request.category().trim(),
                request.title().trim(),
                request.body().trim()));
        return InquiryResponse.from(inquiry, List.of());
    }

    @Transactional(readOnly = true)
    public List<InquiryResponse> mine(String loginId) {
        Long companyId = myCompany(loginId).getId();
        return inquiries.findByCompany_IdOrderByCreatedAtDescIdDesc(companyId)
                .stream()
                .map(this::response)
                .toList();
    }

    @Transactional(readOnly = true)
    public InquiryResponse myDetail(String loginId, Long id) {
        Long companyId = myCompany(loginId).getId();
        Inquiry inquiry = inquiries.findByIdAndCompany_Id(id, companyId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "문의를 찾을 수 없습니다."));
        return response(inquiry);
    }

    @Transactional(readOnly = true)
    public List<InquiryResponse> allForAdmin() {
        return inquiries.findAllByOrderByCreatedAtDescIdDesc()
                .stream()
                .map(this::response)
                .toList();
    }

    @Transactional
    public InquiryResponse reply(String adminLoginId, Long inquiryId, String body) {
        User admin = users.findByLoginId(adminLoginId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "관리자 계정을 찾을 수 없습니다."));

        if (!"ADMIN".equals(admin.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }

        Inquiry inquiry = inquiries.findById(inquiryId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "문의를 찾을 수 없습니다."));

        String content = body.trim();
        if (content.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "답변 내용을 입력하세요.");
        }

        InquiryReply saved = replies.save(new InquiryReply(inquiry, admin, content));
        inquiry.markAnswered();

        // 답변과 알림 저장은 같은 트랜잭션.
        notifications.inquiryAnswered(saved, inquiry.getCompany());

        return response(inquiry);
    }

    private InquiryResponse response(Inquiry inquiry) {
        return InquiryResponse.from(
                inquiry,
                replies.findByInquiry_IdOrderByCreatedAtAscIdAsc(inquiry.getId()));
    }

    private Company myCompany(String loginId) {
        return companies.findByUser_LoginId(loginId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "기업 계정을 찾을 수 없습니다."));
    }
}