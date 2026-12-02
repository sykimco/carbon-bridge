package com.carbonbridge.support.controller;

import com.carbonbridge.support.dto.NoticeRequest;
import com.carbonbridge.support.dto.NoticeResponse;
import com.carbonbridge.support.service.NoticeService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/notices")
public class AdminNoticeController {
    private final NoticeService notices;

    public AdminNoticeController(NoticeService notices) {
        this.notices = notices;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public NoticeResponse create(@Valid @RequestBody NoticeRequest request) {
        return notices.create(request);
    }

    @PutMapping("/{id}")
    public NoticeResponse update(
            @PathVariable Long id,
            @Valid @RequestBody NoticeRequest request) {
        return notices.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        notices.delete(id);
    }
}