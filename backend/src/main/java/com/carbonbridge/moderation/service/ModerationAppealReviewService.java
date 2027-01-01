package com.carbonbridge.moderation.service;

import com.carbonbridge.moderation.entity.ModerationAppeal;
import com.carbonbridge.moderation.repository.ModerationAppealRepository;
import com.carbonbridge.moderation.repository.ModerationAppealRepository.ReviewItem;
import com.carbonbridge.report.service.ModerationPolicy.ViolationType;
import com.carbonbridge.user.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
public class ModerationAppealReviewService {

    private final ModerationAppealRepository appeals;
    private final UserRepository users;
    private final ModerationRestrictionCorrectionService corrections;

    public ModerationAppealReviewService(
            ModerationAppealRepository appeals,
            UserRepository users,
            ModerationRestrictionCorrectionService corrections
    ) {
        this.appeals = appeals;
        this.users = users;
        this.corrections = corrections;
    }

    @Transactional(readOnly = true)
    public List<ReviewItem> list() {
        return appeals.findReviewItems();
    }

    public record Result(
            Long id,
            ModerationAppeal.Status status,
            ModerationAppeal.Decision decision,
            Instant reviewedAt
    ) {}

    @Transactional
    public Result uphold(String loginId, Long appealId, String note) {
        return review(loginId, appealId, note, ModerationAppeal.Decision.UPHELD, null);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Result overturn(String loginId, Long appealId, String note) {
        return review(loginId, appealId, note, ModerationAppeal.Decision.OVERTURNED, null);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Result change(String loginId, Long appealId, String note, ViolationType correctedType) {
        return review(loginId, appealId, note, ModerationAppeal.Decision.CHANGED, correctedType);
    }

    private Result review(
            String loginId, Long appealId, String note,
            ModerationAppeal.Decision decision, ViolationType correctedType
    ) {
        var reviewer = users.findByLoginId(loginId)
                .filter(user -> "ADMIN".equals(user.getRole()))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "관리자만 재심할 수 있습니다."));

        var appeal = appeals.findByIdForUpdate(appealId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "이의제기를 찾을 수 없습니다."));

        if (appeal.getStatus() != ModerationAppeal.Status.PENDING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "이미 처리된 이의제기입니다.");
        }

        LocalDateTime now;
        if (decision == ModerationAppeal.Decision.CHANGED) {
            var change = corrections.change(appeal.getRestrictionId(), correctedType);
            now = change.appliedAt();
            appeal.resolveChange(reviewer.getId(), note.strip(), now, change.audit());
        } else {
            now = decision == ModerationAppeal.Decision.OVERTURNED
                    ? corrections.overturn(appeal.getRestrictionId())
                    : LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS);
            appeal.resolve(decision, reviewer.getId(), note.strip(), now);
        }

        return new Result(
                appeal.getId(), appeal.getStatus(),
                appeal.getDecision(), now.toInstant(ZoneOffset.UTC));
    }
}
