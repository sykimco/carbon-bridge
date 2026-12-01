package com.carbonbridge.chat.controller;

import com.carbonbridge.chat.dto.ChatSendRequest;
import com.carbonbridge.chat.service.ChatService;
import jakarta.validation.Valid;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.security.Principal;

@Controller
public class ChatSocketController {
    private final ChatService chatService;
    private final SimpMessagingTemplate messagingTemplate;

    public ChatSocketController(
            ChatService chatService,
            SimpMessagingTemplate messagingTemplate) {
        this.chatService = chatService;
        this.messagingTemplate = messagingTemplate;
    }

    @MessageMapping("/chat/{roomId}/send")
    public void send(
            @DestinationVariable Long roomId,
            @Payload @Valid ChatSendRequest request,
            Principal principal) {
        ChatService.ChatDelivery delivery = chatService.send(principal.getName(), roomId, request.content());

        messagingTemplate.convertAndSendToUser(
                delivery.requesterLoginId(),
                "/queue/chat",
                delivery.message());
        messagingTemplate.convertAndSendToUser(
                delivery.recipientLoginId(),
                "/queue/chat",
                delivery.message());
    }
}