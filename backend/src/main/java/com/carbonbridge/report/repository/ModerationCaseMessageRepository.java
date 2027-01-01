package com.carbonbridge.report.repository;

import com.carbonbridge.report.entity.ModerationCaseMessage;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ModerationCaseMessageRepository
        extends JpaRepository<ModerationCaseMessage, Long> {
}
