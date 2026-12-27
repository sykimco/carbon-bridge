package com.carbonbridge.allowance.service;

import com.carbonbridge.allowance.dto.AllowancePriceItem;
import com.carbonbridge.allowance.dto.AllowancePriceResponse;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.List;

/** 마지막으로 받은 시세를 메모리에 보관한다. 하루 한 번 바뀌는 값이라 DB에는 저장하지 않는다. */
@Service
public class AllowancePriceService {
    private static final String SOURCE = "금융위원회 일반상품시세정보(공공데이터포털)";

    // 갱신 스레드가 바꾼 값을 요청 스레드가 바로 볼 수 있어야 한다.
    private volatile AllowancePriceResponse latest =
            new AllowancePriceResponse(SOURCE, null, List.of());

    public AllowancePriceResponse latest() {
        return latest;
    }

    public void replace(List<AllowancePriceItem> items) {
        if (items.isEmpty()) {
            return;
        }
        List<AllowancePriceItem> sorted = items.stream()
                .sorted(Comparator.comparing(AllowancePriceItem::date))
                .toList();
        latest = new AllowancePriceResponse(SOURCE, sorted.getLast().date(), sorted);
    }
}