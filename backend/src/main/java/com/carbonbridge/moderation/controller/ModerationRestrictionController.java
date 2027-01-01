package com.carbonbridge.moderation.controller;

import com.carbonbridge.moderation.dto.CompanyRestrictionResponse;
import com.carbonbridge.moderation.service.ModerationAppealService;
import com.carbonbridge.moderation.service.ModerationRestrictionQueryService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/companies/me/moderation/restrictions")
public class ModerationRestrictionController {

    private final ModerationRestrictionQueryService restrictions;
    private final ModerationAppealService appeals;

    public ModerationRestrictionController(
            ModerationRestrictionQueryService restrictions,
            ModerationAppealService appeals
    ) {
        this.restrictions = restrictions;
        this.appeals = appeals;
    }

    @GetMapping
    public List<CompanyRestrictionResponse> mine(Authentication authentication) {
        return restrictions.findMine(authentication.getName());
    }

    public record SubmitAppealRequest(
            @NotBlank @Size(max = 2000) String reason
    ) {}

    @PostMapping("/{restrictionId}/appeals")
    @ResponseStatus(HttpStatus.CREATED)
    public ModerationAppealService.Receipt submitAppeal(
            Authentication authentication,
            @PathVariable Long restrictionId,
            @Valid @RequestBody SubmitAppealRequest request
    ) {
        return appeals.submit(authentication.getName(), restrictionId, request.reason());
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ProblemDetail> moderationError(ResponseStatusException exception) {
        return ResponseEntity.status(exception.getStatusCode()).body(exception.getBody());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ProblemDetail> invalidAppeal() {
        return ResponseEntity.badRequest().body(ProblemDetail.forStatusAndDetail(
                HttpStatus.BAD_REQUEST, "이의제기 사유를 1~2000자로 입력해 주세요."));
    }
}
