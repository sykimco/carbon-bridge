package com.carbonbridge.chat.service;

import com.carbonbridge.chat.dto.ChatMessageResponse;
import com.carbonbridge.chat.dto.ChatRoomResponse;
import com.carbonbridge.chat.entity.ChatMessage;
import com.carbonbridge.chat.repository.ChatMessageRepository;
import com.carbonbridge.company.entity.Company;
import com.carbonbridge.company.repository.CompanyRepository;
import com.carbonbridge.negotiation.entity.NegotiationRoom;
import com.carbonbridge.negotiation.repository.NegotiationRoomRepository;
import com.carbonbridge.listing.entity.TradePost;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import com.carbonbridge.notification.NotificationPublisher;

import java.util.List;

@Service
public class ChatService {
        private final CompanyRepository companyRepository;
        private final NegotiationRoomRepository roomRepository;
        private final ChatMessageRepository messageRepository;
        private final NotificationPublisher notifications;

        public ChatService(
                        CompanyRepository companyRepository,
                        NegotiationRoomRepository roomRepository,
                        ChatMessageRepository messageRepository,
                        NotificationPublisher notifications) {
                this.companyRepository = companyRepository;
                this.roomRepository = roomRepository;
                this.messageRepository = messageRepository;
                this.notifications = notifications;
        }

        @Transactional(readOnly = true)
        public ChatRoomResponse getRoom(String loginId, Long roomId) {
                Company me = myCompany(loginId);
                NegotiationRoom room = accessibleRoom(roomId, me);
                Company other = otherCompany(room, me);
                TradePost post = room.getPost();
                boolean listingOwnerIsMe = post.getCompany().getId().equals(me.getId());
                boolean sellerIsMe = post.getSide() == TradePost.Side.SELL
                                ? listingOwnerIsMe
                                : !listingOwnerIsMe;

                return new ChatRoomResponse(
                                room.getId(),
                                post.getId(),
                                post.getTitle(),
                                other.getCompanyName(),
                                me.getId(),
                                me.getCompanyName(),
                                sellerIsMe ? me.getCompanyName() : other.getCompanyName(),
                                sellerIsMe ? other.getCompanyName() : me.getCompanyName(),
                                sellerIsMe,
                                post.getVintageYear(),
                                post.getQuantity(),
                                post.getUnitPrice());
        }

        @Transactional(readOnly = true)
        public List<ChatMessageResponse> getMessages(String loginId, Long roomId) {
                Company me = myCompany(loginId);
                accessibleRoom(roomId, me);

                return messageRepository.findByRoom_IdOrderByIdAsc(roomId)
                                .stream()
                                .map(this::toResponse)
                                .toList();
        }

        @Transactional
        public ChatDelivery send(String loginId, Long roomId, String rawContent) {
                Company me = myCompany(loginId);
                NegotiationRoom room = accessibleRoom(roomId, me);

                String content = rawContent == null ? "" : rawContent.trim();
                if (content.isEmpty() || content.length() > 2000) {
                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST, "메시지는 1~2000자로 입력해 주세요.");
                }

                ChatMessage saved = messageRepository.save(
                                new ChatMessage(room, me, content));

                Company recipient = otherCompany(room, me);
                notifications.chatReceived(saved.getId(), room.getId(), me.getCompanyName(),
                                recipient.getUser().getLoginId());

                return new ChatDelivery(
                                toResponse(saved),
                                room.getRequesterCompany().getUser().getLoginId(),
                                room.getRecipientCompany().getUser().getLoginId());
        }

        private Company myCompany(String loginId) {
                return companyRepository.findByUser_LoginId(loginId)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.FORBIDDEN, "기업 계정을 찾을 수 없습니다."));
        }

        private NegotiationRoom accessibleRoom(Long roomId, Company me) {
                NegotiationRoom room = roomRepository.findById(roomId)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "협의실을 찾을 수 없습니다."));

                boolean participant = room.getRequesterCompany().getId().equals(me.getId())
                                || room.getRecipientCompany().getId().equals(me.getId());

                if (!participant) {
                        throw new ResponseStatusException(
                                        HttpStatus.FORBIDDEN, "이 협의실의 참여자가 아닙니다.");
                }
                if (room.getStatus() != NegotiationRoom.Status.ACTIVE) {
                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT, "수락된 협의실에서만 채팅할 수 있습니다.");
                }
                return room;
        }

        private Company otherCompany(NegotiationRoom room, Company me) {
                return room.getRequesterCompany().getId().equals(me.getId())
                                ? room.getRecipientCompany()
                                : room.getRequesterCompany();
        }

        private ChatMessageResponse toResponse(ChatMessage message) {
                return new ChatMessageResponse(
                                message.getId(),
                                message.getRoom().getId(),
                                message.getSenderCompany().getId(),
                                message.getSenderCompany().getCompanyName(),
                                message.getContent(),
                                message.getCreatedAt());
        }

        public record ChatDelivery(
                        ChatMessageResponse message,
                        String requesterLoginId,
                        String recipientLoginId) {
        }
}
