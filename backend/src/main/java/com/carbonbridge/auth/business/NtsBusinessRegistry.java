package com.carbonbridge.auth.business;

import java.time.Duration;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import com.fasterxml.jackson.annotation.JsonProperty;

/** 국세청 사업자등록정보 API와 통신하고, 응답 코드를 우리 쪽 값으로 바꾼다. */
@Component
public class NtsBusinessRegistry implements BusinessRegistry {
    private final RestClient client;
    private final String serviceKey;

    public NtsBusinessRegistry(
            @Value("${business.verification.base-url}") String baseUrl,
            @Value("${business.verification.service-key}") String serviceKey) {
        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(3));
        factory.setReadTimeout(Duration.ofSeconds(5));

        this.client = RestClient.builder()
                .baseUrl(baseUrl)
                .requestFactory(factory)
                .build();
        this.serviceKey = serviceKey.strip();
    }

    @Override
    public BusinessState findState(BusinessNumber number) {
        StatusRow row = post(
                "/status",
                Map.of("b_no", List.of(number.value())),
                new ParameterizedTypeReference<NtsResponse<StatusRow>>() {},
                number);
        return toState(row.stateCode(), row.taxType());
    }

    @Override
    public boolean matches(BusinessInfo info) {
        ValidationRow row = post(
                "/validate",
                Map.of("businesses", List.of(Map.of(
                        "b_no", info.number().value(),
                        "p_nm", info.representativeName(),
                        "start_dt", info.startDate()))),
                new ParameterizedTypeReference<NtsResponse<ValidationRow>>() {},
                info.number());
        return switch (row.valid() == null ? "" : row.valid()) {
            case "01" -> true;
            case "02" -> false;
            default -> throw unavailable();
        };
    }

    /** 등록되지 않은 번호는 상태 코드가 비어 있고 tax_type에 안내 문구가 온다. */
    static BusinessState toState(String stateCode, String taxType) {
        return switch (stateCode == null ? "" : stateCode) {
            case "01" -> BusinessState.ACTIVE;
            case "02" -> BusinessState.SUSPENDED;
            case "03" -> BusinessState.CLOSED;
            case "" -> {
                if (taxType != null && taxType.contains("등록되지 않은")) {
                    yield BusinessState.NOT_REGISTERED;
                }
                throw unavailable();
            }
            default -> throw unavailable();
        };
    }

    private <T extends NtsRow> T post(
            String path,
            Map<String, ?> payload,
            ParameterizedTypeReference<NtsResponse<T>> type,
            BusinessNumber number) {
        if (serviceKey.isBlank()) {
            throw unavailable();
        }

        NtsResponse<T> response;
        try {
            response = client.post()
                    .uri(uri -> uri.path(path)
                            .queryParam("serviceKey", "{key}")
                            .build(serviceKey))
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .body(type);
        } catch (RestClientException exception) {
            // 외부 예외 메시지에는 인증키가 포함된 URL이 들어갈 수 있다.
            throw unavailable();
        }

        if (response == null
                || !"OK".equals(response.statusCode())
                || response.data() == null
                || response.data().size() != 1
                || !number.value().equals(response.data().getFirst().businessNumber())) {
            throw unavailable();
        }
        return response.data().getFirst();
    }

    private static BusinessCheckException unavailable() {
        return new BusinessCheckException(BusinessCheckFailure.BUSINESS_CHECK_UNAVAILABLE);
    }

    interface NtsRow {
        String businessNumber();
    }

    record NtsResponse<T>(
            @JsonProperty("status_code") String statusCode,
            @JsonProperty("data") List<T> data) {
    }

    record StatusRow(
            @JsonProperty("b_no") String businessNumber,
            @JsonProperty("b_stt_cd") String stateCode,
            @JsonProperty("tax_type") String taxType) implements NtsRow {
    }

    record ValidationRow(
            @JsonProperty("b_no") String businessNumber,
            @JsonProperty("valid") String valid) implements NtsRow {
    }
}
