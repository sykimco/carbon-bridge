package com.carbonbridge.allowance.client;

import com.carbonbridge.allowance.dto.AllowancePriceItem;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.time.Duration;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Component
@ConditionalOnProperty(name = "allowance.price.enabled", havingValue = "true")
public class AllowancePriceClient {
    private static final int PAGE_SIZE = 1000;

    private final RestClient client;
    private final String serviceKey;

    public AllowancePriceClient(
            @Value("${allowance.price.base-url}") String baseUrl,
            @Value("${allowance.price.service-key}") String serviceKey) {
        if (serviceKey.isBlank()) {
            throw new IllegalStateException(
                    "ALLOWANCE_PRICE_ENABLED=true이면 ALLOWANCE_PRICE_SERVICE_KEY가 필요합니다.");
        }

        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(3));
        requestFactory.setReadTimeout(Duration.ofSeconds(10));

        this.serviceKey = serviceKey;
        this.client = RestClient.builder()
                .baseUrl(baseUrl)
                .requestFactory(requestFactory)
                .build();
    }

    /** from부터 to까지(양 끝 포함) KAU 종가를 가져온다. */
    public List<AllowancePriceItem> fetch(LocalDate from, LocalDate to) {
        List<AllowancePriceItem> prices = new ArrayList<>();
        int received = 0;
        for (int pageNo = 1; ; pageNo++) {
            AllowancePriceParser.Page page = AllowancePriceParser.parse(request(from, to, pageNo));
            prices.addAll(page.prices());
            received += page.rowCount();
            if (page.rowCount() == 0 || received >= page.totalCount()) {
                return prices;
            }
        }
    }

    private Map<String, Object> request(LocalDate from, LocalDate to, int pageNo) {
        Map<String, Object> body;
        try {
            body = client.get()
                    .uri(uri -> uri
                            .path("/getCertifiedEmissionReductionPriceInfo_V3")
                            .queryParam("serviceKey", "{serviceKey}")
                            .queryParam("resultType", "json")
                            .queryParam("numOfRows", PAGE_SIZE)
                            .queryParam("pageNo", pageNo)
                            .queryParam("likeItmsNm", "KAU")
                            .queryParam("beginBasDt", format(from))
                            // 끝 날짜가 결과에서 빠지는 경우가 있어 하루 뒤를 넘긴다.
                            .queryParam("endBasDt", format(to.plusDays(1)))
                            .build(serviceKey))
                    .retrieve()
                    .body(new ParameterizedTypeReference<Map<String, Object>>() {
                    });
        } catch (RestClientException exception) {
            // 원본 예외에는 인증키가 든 주소가 담길 수 있어 종류만 남긴다.
            throw new IllegalStateException(
                    "시세 API 호출 실패: " + exception.getClass().getSimpleName());
        }
        if (body == null) {
            throw new IllegalStateException("시세 API가 빈 응답을 보냈습니다.");
        }
        return body;
    }

    private String format(LocalDate date) {
        return date.format(DateTimeFormatter.BASIC_ISO_DATE);
    }
}