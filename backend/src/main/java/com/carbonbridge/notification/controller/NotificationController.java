package com.carbonbridge.notification.controller;

import com.carbonbridge.notification.dto.NotificationResponse;
import com.carbonbridge.notification.dto.ReadRoomMessagesRequest;
import com.carbonbridge.notification.dto.ReadRoomProposalsRequest;
import com.carbonbridge.notification.service.NotificationService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {
    private final NotificationService notifications;

    public NotificationController(NotificationService notifications) {
        this.notifications = notifications;
    }

    @GetMapping("/unread")
    public List<NotificationResponse> unread(Authentication authentication) {
        return notifications.unread(authentication.getName());
    }

    @PostMapping("/{notificationId}/read")
    public ResponseEntity<Void> markOneRead(
            Authentication authentication,
            @PathVariable Long notificationId) {
        notifications.markOneRead(
                authentication.getName(),
                notificationId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/read-all")
    public ResponseEntity<Void> markAllRead(
            Authentication authentication) {
        notifications.markAllRead(authentication.getName());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/rooms/{roomId}/read")
    public ResponseEntity<Void> markRoomMessagesRead(
            Authentication authentication,
            @PathVariable Long roomId,
            @Valid @RequestBody ReadRoomMessagesRequest request) {
        notifications.markRoomMessagesRead(
                authentication.getName(),
                roomId,
                request.messageIds());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/rooms/{roomId}/proposals/read")
    public ResponseEntity<Void> markRoomProposalsRead(
            Authentication authentication,
            @PathVariable Long roomId,
            @Valid @RequestBody ReadRoomProposalsRequest request) {
        notifications.markRoomProposalsRead(
                authentication.getName(),
                roomId,
                request.proposalIds());
        return ResponseEntity.noContent().build();
    }
}
