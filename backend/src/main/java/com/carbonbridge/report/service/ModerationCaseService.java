package com.carbonbridge.report.service;

import com.carbonbridge.chat.entity.ChatMessage;
import com.carbonbridge.chat.repository.ChatMessageRepository;
import com.carbonbridge.company.repository.CompanyRepository;
import com.carbonbridge.report.entity.ModerationCaseMessage;
import com.carbonbridge.report.repository.ModerationCaseMessageRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class ModerationCaseService {

    private final CompanyRepository companies;
    private final ChatMessageRepository messages;
    private final ModerationCaseMessageRepository caseMessages;

    public ModerationCaseService(
            CompanyRepository companies,
            ChatMessageRepository messages,
            ModerationCaseMessageRepository caseMessages
    ) {
        this.companies = companies;
        this.messages = messages;
        this.caseMessages = caseMessages;
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Optional<String> resolveCaseKey(
            Long roomId,
            Long reportedCompanyId,
            Set<Long> evidenceMessageIds
    ) {
        if (evidenceMessageIds.isEmpty()) {
            return Optional.empty();
        }

        companies.findByIdForModerationUpdate(reportedCompanyId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "피신고 기업을 찾을 수 없습니다."));

        List<ChatMessage> evidence = messages.findAllById(evidenceMessageIds);
        if (evidence.size() != evidenceMessageIds.size()
                || evidence.stream().anyMatch(message ->
                        !roomId.equals(message.getRoom().getId())
                        || !reportedCompanyId.equals(message.getSenderCompany().getId()))) {
            return Optional.empty();
        }

        List<ModerationCaseMessage> existing = caseMessages.findAllById(evidenceMessageIds);
        Set<String> existingKeys = existing.stream()
                .map(ModerationCaseMessage::getCaseKey)
                .collect(Collectors.toSet());

        // 이미 별도로 기록된 두 사건을 연결하는 증거라면 자동 병합을 보류한다.
        if (existingKeys.size() > 1) {
            return Optional.empty();
        }

        String caseKey = existingKeys.stream().findFirst().orElseGet(() ->
                "chat:" + evidenceMessageIds.stream().min(Long::compareTo).orElseThrow());

        Set<Long> linkedIds = existing.stream()
                .map(ModerationCaseMessage::getMessageId)
                .collect(Collectors.toSet());

        List<ModerationCaseMessage> newLinks = evidenceMessageIds.stream()
                .filter(messageId -> !linkedIds.contains(messageId))
                .map(messageId -> new ModerationCaseMessage(messageId, caseKey))
                .toList();

        caseMessages.saveAll(newLinks);
        return Optional.of(caseKey);
    }
}
