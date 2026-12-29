package com.carbonbridge.moderation.controller;

import com.carbonbridge.moderation.repository.ModerationAppealRepository.ReviewItem;
import com.carbonbridge.moderation.service.ModerationAppealReviewService;
import com.carbonbridge.report.service.ModerationPolicy.ViolationType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/admin/moderation/appeals")
public class AdminModerationAppealController {

    private final ModerationAppealReviewService reviews;

    public AdminModerationAppealController(ModerationAppealReviewService reviews) {
        this.reviews = reviews;
    }

    @GetMapping
    public List<ReviewItem> list() {
        return reviews.list();
    }

    public record ReviewRequest(@NotBlank @Size(max = 2000) String note) {}

    @PostMapping("/{id}/uphold")
    public ModerationAppealReviewService.Result uphold(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody ReviewRequest request
    ) {
        return reviews.uphold(authentication.getName(), id, request.note());
    }

    @PostMapping("/{id}/overturn")
    public ModerationAppealReviewService.Result overturn(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody ReviewRequest request
    ) {
        return reviews.overturn(authentication.getName(), id, request.note());
    }

    public record ChangeRequest(
            @NotNull ViolationType correctedType,
            @NotBlank @Size(max = 2000) String note
    ) {}

    @PostMapping("/{id}/change")
    public ModerationAppealReviewService.Result change(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody ChangeRequest request
    ) {
        return reviews.change(
                authentication.getName(), id, request.note(), request.correctedType());
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ProblemDetail> reviewError(ResponseStatusException exception) {
        return ResponseEntity.status(exception.getStatusCode()).body(exception.getBody());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ProblemDetail> invalidReview() {
        return ResponseEntity.badRequest().body(ProblemDetail.forStatusAndDetail(
                HttpStatus.BAD_REQUEST, "재심 사유를 1~2000자로 입력해 주세요."));
    }
}
