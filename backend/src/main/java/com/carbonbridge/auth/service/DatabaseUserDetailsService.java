package com.carbonbridge.auth.service;

import com.carbonbridge.user.entity.User;
import com.carbonbridge.user.repository.UserRepository;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.Locale;

@Service
public class DatabaseUserDetailsService implements UserDetailsService {

    private final UserRepository users;

    public DatabaseUserDetailsService(UserRepository users) {
        this.users = users;
    }

    @Override
    public UserDetails loadUserByUsername(String email) {

        String loginId = email.trim().toLowerCase(Locale.ROOT);

        User user = users.findByLoginId(loginId)
                .orElseThrow(() -> new UsernameNotFoundException("계정을 찾을 수 없습니다."));

        return org.springframework.security.core.userdetails.User
                .withUsername(user.getLoginId())
                .password(user.getPasswordHash())
                .roles(user.getRole())
                .build();
    }
}