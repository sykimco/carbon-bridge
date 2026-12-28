package com.carbonbridge.auth.service;

import com.carbonbridge.auth.business.BusinessInfo;
import com.carbonbridge.auth.dto.SignupRequest;
import com.carbonbridge.user.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.Locale;

/**
 * 회원가입 순서를 정한다: 이메일 확인 → 사업자 확인 → 저장.
 * 외부 응답을 기다리는 동안 트랜잭션을 잡지 않도록 저장만 CompanyAccountCreator에 맡긴다.
 */
@Service
public class SignupService {
    private final UserRepository users;
    private final BusinessChecker businesses;
    private final CompanyAccountCreator accounts;

    public SignupService(
            UserRepository users,
            BusinessChecker businesses,
            CompanyAccountCreator accounts) {
        this.users = users;
        this.businesses = businesses;
        this.accounts = accounts;
    }

    public void register(SignupRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        BusinessInfo business = request.toBusinessInfo();

        if (users.existsByLoginId(email)) {
            throw new SignupConflictException(
                    "DUPLICATE_EMAIL", "email", "이미 사용 중인 이메일입니다.");
        }
        boolean verified = businesses.check(business);

        accounts.create(email, business, verified, request);
    }
}
