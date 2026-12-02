package com.carbonbridge.support.controller;

import com.carbonbridge.support.dto.NoticeResponse;
import com.carbonbridge.support.service.NoticeService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notices")
public class NoticeController {
    private final NoticeService notices;

    public NoticeController(NoticeService notices) {
        this.notices = notices;
    }

    @GetMapping
    public List<NoticeResponse> list() {
        return notices.list();
    }

    @GetMapping("/{id}")
    public NoticeResponse detail(@PathVariable Long id) {
        return notices.detail(id);
    }
}