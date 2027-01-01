package com.carbonbridge.moderation.service;

import com.carbonbridge.report.repository.ModerationRestrictionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.LocalDateTime;

@Service
public class ModerationAccessService {

    private final ModerationRestrictionRepository restrictions;

    public ModerationAccessService(ModerationRestrictionRepository restrictions) {
        this.restrictions = restrictions;
    }

    public void requireTradingAllowed(Long companyId) {
        if (!restrictions.findActiveTypes(companyId, now()).isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "제재 기간에는 매물 등록·수정, 채팅 및 협의 기능을 이용할 수 없습니다."
            );
        }
    }

    private LocalDateTime now() {
        return LocalDateTime.now(Clock.systemUTC());
    }
}