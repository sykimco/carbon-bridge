package com.carbonbridge.admin.service;

import com.carbonbridge.admin.dto.AdminCompanyDetailResponse;
import com.carbonbridge.admin.dto.AdminCompanyResponse;
import com.carbonbridge.admin.dto.VerificationDecisionRequest.Decision;
import com.carbonbridge.allocation.AllocationListService;
import com.carbonbridge.company.CompanyName;
import com.carbonbridge.company.entity.Company;
import com.carbonbridge.company.repository.CompanyManagerRepository;
import com.carbonbridge.company.repository.CompanyRepository;
import com.carbonbridge.company.repository.VerificationDocumentRepository;
import com.carbonbridge.company.service.CompanyVerificationService;
import com.carbonbridge.listing.repository.TradePostRepository;
import com.carbonbridge.negotiation.entity.NegotiationRoom;
import com.carbonbridge.negotiation.repository.NegotiationRoomRepository;
import com.carbonbridge.report.repository.ReportRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import com.carbonbridge.company.dto.CompanyActivityCount;

import java.util.Map;
import java.util.stream.Collectors;

import java.util.List;

@Service
public class AdminCompanyService {
    private final CompanyRepository companies;
    private final CompanyManagerRepository managers;
    private final TradePostRepository posts;
    private final NegotiationRoomRepository rooms;
    private final ReportRepository reports;
    private final AllocationListService allocationList;
    private final CompanyVerificationService verifications;
    private final VerificationDocumentRepository documents;

    public AdminCompanyService(
            CompanyRepository companies,
            CompanyManagerRepository managers,
            TradePostRepository posts,
            NegotiationRoomRepository rooms,
            ReportRepository reports,
            AllocationListService allocationList,
            CompanyVerificationService verifications,
            VerificationDocumentRepository documents) {
        this.companies = companies;
        this.managers = managers;
        this.posts = posts;
        this.rooms = rooms;
        this.reports = reports;
        this.allocationList = allocationList;
        this.verifications = verifications;
        this.documents = documents;
    }

    @Transactional(readOnly = true)
    public List<AdminCompanyResponse> all() {
        List<Company> companyList = companies.findAllByOrderByCreatedAtDescIdDesc();
        if (companyList.isEmpty()) {
            return List.of();
        }

        Map<Long, Long> listingCounts = toCountMap(posts.countActiveListingsByCompany());
        Map<Long, Long> negotiationCounts = toCountMap(
                rooms.countParticipatingRoomsByCompany(NegotiationRoom.Status.ACTIVE.name()));
        Map<Long, Long> reportCounts = toCountMap(reports.countReceivedReportsByCompany());

        return companyList.stream()
                .map(company -> {
                    Long companyId = company.getId();
                    return AdminCompanyResponse.from(
                            company,
                            listingCounts.getOrDefault(companyId, 0L),
                            negotiationCounts.getOrDefault(companyId, 0L),
                            reportCounts.getOrDefault(companyId, 0L));
                })
                .toList();
    }

    private static Map<Long, Long> toCountMap(List<CompanyActivityCount> rows) {
        return rows.stream()
                .collect(Collectors.toMap(
                        CompanyActivityCount::getCompanyId,
                        CompanyActivityCount::getTotal));
    }

    @Transactional(readOnly = true)
    public AdminCompanyDetailResponse detail(Long id) {
        return response(findCompany(id));
    }

    @Transactional
    public AdminCompanyDetailResponse decideVerification(Long id, Decision decision) {
        if (decision == Decision.APPROVED) {
            verifications.approve(id);
        } else {
            verifications.reject(id);
        }
        return response(findCompany(id));
    }

    private Company findCompany(Long id) {
        return companies.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "기업을 찾을 수 없습니다."));
    }

    private AdminCompanyDetailResponse response(Company company) {
        Long id = company.getId();
        return AdminCompanyDetailResponse.from(
                company,
                managers.findByCompany_Id(id).orElse(null),
                allocationList.find(new CompanyName(company.getCompanyName())).orElse(null),
                documents.findFileName(id).orElse(null),
                posts.countByCompany_IdAndDeletedAtIsNull(id),
                rooms.countForCompanyByStatus(id, NegotiationRoom.Status.ACTIVE),
                reports.countByReportedCompany_Id(id));
    }
}
