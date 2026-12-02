package com.carbonbridge.admin.service;

import com.carbonbridge.admin.dto.AdminCompanyResponse;
import com.carbonbridge.company.entity.Company;
import com.carbonbridge.company.repository.CompanyRepository;
import com.carbonbridge.listing.repository.TradePostRepository;
import com.carbonbridge.negotiation.entity.NegotiationRoom;
import com.carbonbridge.negotiation.repository.NegotiationRoomRepository;
import com.carbonbridge.report.repository.ReportRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class AdminCompanyService {
    private final CompanyRepository companies;
    private final TradePostRepository posts;
    private final NegotiationRoomRepository rooms;
    private final ReportRepository reports;

    public AdminCompanyService(
            CompanyRepository companies,
            TradePostRepository posts,
            NegotiationRoomRepository rooms,
            ReportRepository reports) {
        this.companies = companies;
        this.posts = posts;
        this.rooms = rooms;
        this.reports = reports;
    }

    @Transactional(readOnly = true)
    public List<AdminCompanyResponse> all() {
        return companies.findAllByOrderByCreatedAtDescIdDesc().stream()
                .map(this::response)
                .toList();
    }

    @Transactional(readOnly = true)
    public AdminCompanyResponse detail(Long id) {
        Company company = companies.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "기업을 찾을 수 없습니다."));
        return response(company);
    }

    private AdminCompanyResponse response(Company company) {
        Long id = company.getId();
        return AdminCompanyResponse.from(
                company,
                posts.countByCompany_IdAndDeletedAtIsNull(id),
                rooms.countForCompanyByStatus(id, NegotiationRoom.Status.ACTIVE),
                reports.countByReportedCompany_Id(id));
    }
}
