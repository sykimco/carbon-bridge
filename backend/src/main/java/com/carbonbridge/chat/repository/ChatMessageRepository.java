package com.carbonbridge.chat.repository;

import com.carbonbridge.chat.entity.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
    List<ChatMessage> findByRoom_IdOrderByIdAsc(Long roomId);

    List<ChatMessage> findTop500ByRoom_IdOrderByIdDesc(Long roomId);

    Optional<ChatMessage> findByIdAndRoom_IdAndSenderCompany_Id(
        Long id, Long roomId, Long senderCompanyId
    );
}
