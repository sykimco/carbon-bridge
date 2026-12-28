package com.carbonbridge.auth.service;

import com.carbonbridge.auth.business.BusinessInfo;
import com.carbonbridge.auth.dto.SignupRequest;
import com.carbonbridge.company.entity.Company;
import com.carbonbridge.company.entity.CompanyManager;
import com.carbonbridge.company.repository.CompanyManagerRepository;
import com.carbonbridge.company.repository.CompanyRepository;
import com.carbonbridge.user.entity.User;
import com.carbonbridge.user.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** 확인이 끝난 가입 정보를 계정, 기업, 담당자로 한 번에 저장한다. */
@Component
public class CompanyAccountCreator {
    private final UserRepository users;
    private final CompanyRepository companies;
    private final CompanyManagerRepository managers;
    private final PasswordEncoder passwordEncoder;

    public CompanyAccountCreator(
            UserRepository users,
            CompanyRepository companies,
            CompanyManagerRepository managers,
            PasswordEncoder passwordEncoder) {
        this.users = users;
        this.companies = companies;
        this.managers = managers;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public void create(String email, BusinessInfo business, boolean verified, SignupRequest request) {
        User user = users.save(
                new User(email, passwordEncoder.encode(request.password())));

        Company company = new Company(
                user,
                business.companyName().value(),
                business.number().value(),
                business.representativeName());
        if (verified) {
            company.verifyOnSignup();
        }
        companies.save(company);

        managers.save(new CompanyManager(
                company,
                request.managerName().trim(),
                request.managerPhone().trim()));
    }
}
