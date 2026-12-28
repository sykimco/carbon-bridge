package com.carbonbridge.global.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.authentication.session.ChangeSessionIdAuthenticationStrategy;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;

@Configuration
public class SecurityConfig {

        @Bean
        SecurityFilterChain securityFilterChain(
                        HttpSecurity http,
                        SecurityContextRepository securityContextRepository) throws Exception {
                http
                                .securityContext(context -> context
                                                .securityContextRepository(securityContextRepository))
                                .csrf(csrf -> csrf
                                                .csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse())
                                                .csrfTokenRequestHandler(new CsrfTokenRequestAttributeHandler()))
                                .authorizeHttpRequests(authorize -> authorize
                                                .requestMatchers("/ws", "/api/negotiations/*/chat/**")
                                                .hasRole("COMPANY")
                                                .requestMatchers("/api/notifications/**").hasRole("COMPANY")
                                                .requestMatchers("/api/negotiations/*/proposals/**")
                                                .hasRole("COMPANY")
                                                .requestMatchers("/api/auth/csrf", "/api/auth/login",
                                                                "/api/auth/register",
                                                                "/api/auth/business/check")
                                                .permitAll()
                                                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                                                .requestMatchers("/api/inquiries/**").hasRole("COMPANY")
                                                .requestMatchers("/api/companies/**").hasRole("COMPANY")
                                                .requestMatchers(
                                                                "/api/listings/*/negotiations",
                                                                "/api/listings/*/negotiations/mine")
                                                .hasRole("COMPANY")
                                                .requestMatchers("/api/**").hasAnyRole("COMPANY", "ADMIN")
                                                .anyRequest().denyAll())
                                .exceptionHandling(exceptions -> exceptions
                                                .authenticationEntryPoint(
                                                                new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                                .logout(logout -> logout
                                                .logoutUrl("/api/auth/logout")
                                                .logoutSuccessHandler((request, response, authentication) -> response
                                                                .setStatus(HttpStatus.NO_CONTENT.value())))
                                .formLogin(AbstractHttpConfigurer::disable)
                                .httpBasic(AbstractHttpConfigurer::disable);

                return http.build();
        }

        @Bean
        PasswordEncoder passwordEncoder() {
                return PasswordEncoderFactories.createDelegatingPasswordEncoder();
        }

        @Bean
        AuthenticationManager authenticationManager(
                        AuthenticationConfiguration configuration) throws Exception {
                return configuration.getAuthenticationManager();
        }

        @Bean
        SecurityContextRepository securityContextRepository() {
                return new HttpSessionSecurityContextRepository();
        }

        @Bean
        SessionAuthenticationStrategy sessionAuthenticationStrategy() {
                return new ChangeSessionIdAuthenticationStrategy();
        }
}
