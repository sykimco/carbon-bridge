// backend/src/main/java/com/carbonbridge/auth/SignupService.java
package com.carbonbridge.auth.service;

import com.carbonbridge.auth.dto.SignupRequest;
import com.carbonbridge.company.entity.Company;
import com.carbonbridge.company.entity.CompanyManager;
import com.carbonbridge.company.repository.CompanyManagerRepository;
import com.carbonbridge.company.repository.CompanyRepository;
import com.carbonbridge.user.entity.User;
import com.carbonbridge.user.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
public class SignupService {
    private final UserRepository users;
    private final CompanyRepository companies;
    private final CompanyManagerRepository managers;
    private final PasswordEncoder passwordEncoder;

    public SignupService(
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
    public void register(SignupRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        String businessNumber = request.businessRegistrationNumber().replaceAll("[^0-9]", "");

        if (!businessNumber.matches("[0-9]{10}")) {
            throw new IllegalArgumentException("사업자등록번호는 숫자 10자리여야 합니다.");
        }

        if (users.existsByLoginId(email)) {
            throw new SignupConflictException(
                    "DUPLICATE_EMAIL", "email", "이미 사용 중인 이메일입니다.");
        }

        if (companies.existsByBusinessNumber(businessNumber)) {
            throw new SignupConflictException(
                    "DUPLICATE_BUSINESS_NUMBER",
                    "businessRegistrationNumber",
                    "이미 등록된 사업자등록번호입니다.");
        }

        User user = users.save(
                new User(email, passwordEncoder.encode(request.password())));

        Company company = companies.save(
                new Company(user, request.companyName().trim(), businessNumber));

        managers.save(new CompanyManager(
                company,
                request.managerName().trim(),
                request.managerPhone().trim()));
    }
}