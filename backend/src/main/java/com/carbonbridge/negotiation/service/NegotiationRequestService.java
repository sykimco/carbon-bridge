package com.carbonbridge.negotiation.service;

import com.carbonbridge.moderation.service.ModerationAccessService;

import com.carbonbridge.company.entity.Company;
import com.carbonbridge.notification.NotificationPublisher;
import com.carbonbridge.company.repository.CompanyRepository;
import com.carbonbridge.listing.entity.TradePost;
import com.carbonbridge.listing.repository.TradePostRepository;
import com.carbonbridge.negotiation.dto.NegotiationRequestResponse;
import com.carbonbridge.negotiation.entity.NegotiationRoom;
import com.carbonbridge.negotiation.repository.NegotiationRoomRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

@Service
public class NegotiationRequestService {
        private final CompanyRepository companies;
        private final TradePostRepository posts;
        private final NegotiationRoomRepository rooms;
        private final NotificationPublisher notifications;

        private final ModerationAccessService moderation;

        public NegotiationRequestService(
                        CompanyRepository companies,
                        TradePostRepository posts,
                        NegotiationRoomRepository rooms,
                        NotificationPublisher notifications,
                        ModerationAccessService moderation) {
                this.companies = companies;
                this.posts = posts;
                this.rooms = rooms;
                this.notifications = notifications;
                this.moderation = moderation;
        }

        @Transactional
        public NegotiationRequestResponse request(String loginId, Long listingId) {
                Company requester = findMyCompany(loginId);

                TradePost post = posts.findByIdForUpdate(listingId)
                                .filter(item -> item.getDeletedAt() == null)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "매물을 찾을 수 없습니다."));

                if (!"OPEN".equals(post.getStatus())
                                || !"PUBLIC".equals(post.getVisibility())) {
                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT, "현재 협의를 요청할 수 없는 매물입니다.");
                }

                Company recipient = post.getCompany();
                if (recipient.getId().equals(requester.getId())) {
                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST, "본인의 매물에는 협의를 요청할 수 없습니다.");
                }

                if (rooms.existsByPost_IdAndRequesterCompany_Id(
                                listingId, requester.getId())) {
                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT, "이미 협의를 요청한 매물입니다.");
                }

                moderation.requireTradingAllowed(requester.getId());
                try {
                        NegotiationRoom room = rooms.saveAndFlush(
                                        new NegotiationRoom(post, requester, recipient));
                        notifications.negotiationRequested(room, recipient);
                        return NegotiationRequestResponse.from(room);
                } catch (DataIntegrityViolationException error) {
                        // 거의 동시에 두 번 요청한 경우 DB 고유 제약이 마지막으로 막는다.
                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT, "이미 협의를 요청한 매물입니다.", error);
                }
        }

        @Transactional(readOnly = true)
        public Optional<NegotiationRequestResponse> myRequest(
                        String loginId, Long listingId) {
                Company requester = findMyCompany(loginId);

                return rooms.findByPost_IdAndRequesterCompany_Id(
                                listingId, requester.getId())
                                .map(NegotiationRequestResponse::from);
        }

        private Company findMyCompany(String loginId) {
                return companies.findByUser_LoginId(loginId)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "기업 정보를 찾을 수 없습니다."));
        }
}