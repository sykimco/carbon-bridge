package com.carbonbridge.support.service;

import com.carbonbridge.support.dto.NoticeRequest;
import com.carbonbridge.support.dto.NoticeResponse;
import com.carbonbridge.support.entity.Notice;
import com.carbonbridge.support.repository.NoticeRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class NoticeService {
    private final NoticeRepository notices;
    private final ApplicationEventPublisher events;

    public NoticeService(NoticeRepository notices, ApplicationEventPublisher events) {
        this.notices = notices;
        this.events = events;
    }

    @Transactional(readOnly = true)
    public List<NoticeResponse> list() {
        return notices.findAllByOrderByImportantDescCreatedAtDescIdDesc()
                .stream()
                .map(NoticeResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public NoticeResponse detail(Long id) {
        return NoticeResponse.from(find(id));
    }

    @Transactional
    public NoticeResponse create(NoticeRequest request) {
        Notice notice = notices.save(new Notice(
                request.title().trim(),
                request.body().trim(),
                request.important()));
        events.publishEvent(new NoticeChanged(notice.getId(), "CREATED"));
        return NoticeResponse.from(notice);
    }

    @Transactional
    public NoticeResponse update(Long id, NoticeRequest request) {
        Notice notice = find(id);
        notice.update(
                request.title().trim(),
                request.body().trim(),
                request.important());
        events.publishEvent(new NoticeChanged(id, "UPDATED"));
        return NoticeResponse.from(notice);
    }

    @Transactional
    public void delete(Long id) {
        Notice notice = find(id);
        notices.delete(notice);
        events.publishEvent(new NoticeChanged(id, "DELETED"));
    }

    private Notice find(Long id) {
        return notices.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "공지를 찾을 수 없습니다."));
    }

    public record NoticeChanged(Long noticeId, String action) {
    }
}