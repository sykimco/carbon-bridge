package com.carbonbridge.chat.controller;

import com.carbonbridge.chat.dto.ChatMessageResponse;
import com.carbonbridge.chat.dto.ChatRoomResponse;
import com.carbonbridge.chat.service.ChatService;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/negotiations/{roomId}/chat")
public class ChatRestController {
    private final ChatService chatService;

    public ChatRestController(ChatService chatService) {
        this.chatService = chatService;
    }

    @GetMapping
    public ChatRoomResponse room(
            @PathVariable Long roomId,
            Principal principal) {
        return chatService.getRoom(principal.getName(), roomId);
    }

    @GetMapping("/messages")
    public List<ChatMessageResponse> messages(
            @PathVariable Long roomId,
            Principal principal) {
        return chatService.getMessages(principal.getName(), roomId);
    }
}