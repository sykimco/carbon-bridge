package com.carbonbridge.auth.controller;

import com.carbonbridge.auth.dto.SignupRequest;
import com.carbonbridge.auth.service.SignupService;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import com.carbonbridge.auth.dto.LoginRequest;
import com.carbonbridge.auth.dto.LoginResponse;
import com.carbonbridge.user.entity.User;
import com.carbonbridge.user.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.SecurityContextRepository;

import java.util.Locale;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final SignupService signupService;
    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository securityContextRepository;
    private final SessionAuthenticationStrategy sessionAuthenticationStrategy;
    private final UserRepository users;

    public AuthController(
            SignupService signupService,
            AuthenticationManager authenticationManager,
            SecurityContextRepository securityContextRepository,
            SessionAuthenticationStrategy sessionAuthenticationStrategy,
            UserRepository users) {
        this.signupService = signupService;
        this.authenticationManager = authenticationManager;
        this.securityContextRepository = securityContextRepository;
        this.sessionAuthenticationStrategy = sessionAuthenticationStrategy;
        this.users = users;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public void register(@Valid @RequestBody SignupRequest request) {
        signupService.register(request);
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);

        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(email, request.password()));

            sessionAuthenticationStrategy.onAuthentication(
                    authentication, httpRequest, httpResponse);

            SecurityContext context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(authentication);
            SecurityContextHolder.setContext(context);
            securityContextRepository.saveContext(context, httpRequest, httpResponse);

            User user = users.findByLoginId(email).orElseThrow();
            return ResponseEntity.ok(new LoginResponse(user.getId(), user.getRole()));
        } catch (AuthenticationException error) {
            return ResponseEntity.status(401)
                    .body("이메일 또는 비밀번호가 일치하지 않습니다.");
        }
    }

    // 세션 확인
    @GetMapping("/me")
    public LoginResponse me(Authentication authentication) {
        User user = users.findByLoginId(authentication.getName())
                .orElseThrow();

        return new LoginResponse(user.getId(), user.getRole());
    }
}