package com.carbonbridge.company.service;

import com.carbonbridge.company.entity.Company;
import com.carbonbridge.company.entity.VerificationDocument;
import com.carbonbridge.company.repository.CompanyRepository;
import com.carbonbridge.company.repository.VerificationDocumentRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.function.Consumer;

/** 기업 인증 신청과 심사. 서류는 심사하는 동안에만 보관한다. */
@Service
public class CompanyVerificationService {
    private final CompanyRepository companies;
    private final VerificationDocumentRepository documents;

    public CompanyVerificationService(
            CompanyRepository companies, VerificationDocumentRepository documents) {
        this.companies = companies;
        this.documents = documents;
    }

    @Transactional
    public void request(String loginId, PdfFile file) {
        Company company = companies.findByUser_LoginId(loginId)
                .orElseThrow(() -> notFound("기업 정보를 찾을 수 없습니다."));

        change(company, Company::requestVerification);
        documents.save(new VerificationDocument(company.getId(), file.name(), file.content()));
    }

    @Transactional
    public void approve(Long companyId) {
        decide(companyId, Company::approveVerification);
    }

    @Transactional
    public void reject(Long companyId) {
        decide(companyId, Company::rejectVerification);
    }

    @Transactional(readOnly = true)
    public VerificationDocument document(Long companyId) {
        return documents.findById(companyId)
                .orElseThrow(() -> notFound("제출한 서류가 없습니다."));
    }

    private void decide(Long companyId, Consumer<Company> decision) {
        Company company = companies.findById(companyId)
                .orElseThrow(() -> notFound("기업을 찾을 수 없습니다."));

        change(company, decision);
        documents.deleteByCompany(companyId);
    }

    private static void change(Company company, Consumer<Company> change) {
        try {
            change.accept(company);
        } catch (IllegalStateException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, exception.getMessage());
        }
    }

    private static ResponseStatusException notFound(String message) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, message);
    }
}
