package com.carbonbridge.auth.business;

import java.time.Duration;
import java.util.ArrayList;
import java.util.HashMap;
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
        List<StatusRow> rows = post(
                "/status",
                Map.of("b_no", List.of(number.value())),
                new ParameterizedTypeReference<NtsResponse<StatusRow>>() {},
                number,
                1);
        StatusRow row = rows.getFirst();
        return toState(row.stateCode(), row.taxType());
    }

    @Override
    public BusinessMatch match(BusinessInfo info) {
        List<Map<String, String>> questions = questions(info);
        List<ValidationRow> rows = post(
                "/validate",
                Map.of("businesses", questions),
                new ParameterizedTypeReference<NtsResponse<ValidationRow>>() {},
                info.number(),
                questions.size());
        return toMatch(rows.stream().map(ValidationRow::valid).toList());
    }

    /**
     * 국세청은 무엇이 다른지 알려주지 않고 기업명은 띄어쓰기까지 비교한다.
     * 그래서 기업명을 뺀 질문 하나와 표기별 질문을 한 번에 보낸다.
     */
    static List<Map<String, String>> questions(BusinessInfo info) {
        Map<String, String> owner = Map.of(
                "b_no", info.number().value(),
                "p_nm", info.representativeName(),
                "start_dt", info.startDate());

        List<Map<String, String>> questions = new ArrayList<>();
        questions.add(owner);
        for (String name : info.companyName().spellings()) {
            Map<String, String> withName = new HashMap<>(owner);
            withName.put("b_nm", name);
            questions.add(withName);
        }
        return questions;
    }

    /** 답은 질문한 순서대로 온다. 첫 번째가 기업명을 뺀 답이다. */
    static BusinessMatch toMatch(List<String> answers) {
        if (!answers.stream().allMatch(answer -> "01".equals(answer) || "02".equals(answer))) {
            throw unavailable();
        }
        if ("02".equals(answers.getFirst())) {
            return BusinessMatch.OWNER_MISMATCH;
        }
        return answers.subList(1, answers.size()).contains("01")
                ? BusinessMatch.MATCHED
                : BusinessMatch.NAME_MISMATCH;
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

    private <T extends NtsRow> List<T> post(
            String path,
            Map<String, ?> payload,
            ParameterizedTypeReference<NtsResponse<T>> type,
            BusinessNumber number,
            int expectedRows) {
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
                || response.data().size() != expectedRows
                || !response.data().stream()
                        .allMatch(row -> number.value().equals(row.businessNumber()))) {
            throw unavailable();
        }
        return response.data();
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
