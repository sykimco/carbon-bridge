package com.carbonbridge.negotiation.service;

import com.carbonbridge.moderation.service.ModerationAccessService;

import com.carbonbridge.negotiation.event.NegotiationEvent;
import com.carbonbridge.notification.NotificationPublisher;
import com.carbonbridge.company.entity.Company;
import com.carbonbridge.company.repository.CompanyRepository;
import com.carbonbridge.listing.entity.TradePost;
import com.carbonbridge.listing.repository.TradePostRepository;
import com.carbonbridge.negotiation.dto.CreateProposalRequest;
import com.carbonbridge.negotiation.dto.ProposalResponse;
import com.carbonbridge.negotiation.dto.SubmitProposalResponse;
import com.carbonbridge.negotiation.entity.NegotiationProposal;
import com.carbonbridge.negotiation.entity.NegotiationRoom;
import com.carbonbridge.negotiation.repository.NegotiationProposalRepository;
import com.carbonbridge.negotiation.repository.NegotiationRoomRepository;
import com.carbonbridge.trade.repository.TradeAgreementRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class ProposalService {
    private final CompanyRepository companies;
    private final TradePostRepository posts;
    private final NegotiationRoomRepository rooms;
    private final NegotiationProposalRepository proposals;
    private final TradeAgreementRepository agreements;
    private final ApplicationEventPublisher events;
    private final NotificationPublisher notifications;

    private final ModerationAccessService moderation;

    public ProposalService(
            CompanyRepository companies,
            TradePostRepository posts,
            NegotiationRoomRepository rooms,
            NegotiationProposalRepository proposals,
            TradeAgreementRepository agreements,
            ApplicationEventPublisher events,
            NotificationPublisher notifications,
            ModerationAccessService moderation) {
        this.companies = companies;
        this.posts = posts;
        this.rooms = rooms;
        this.proposals = proposals;
        this.agreements = agreements;
        this.events = events;
        this.notifications = notifications;
        this.moderation = moderation;
    }

    @Transactional(readOnly = true)
    public List<ProposalResponse> history(String loginId, Long roomId) {
        Company me = myCompany(loginId);
        NegotiationRoom room = rooms.findById(roomId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "협의방을 찾을 수 없습니다."));

        requireParticipant(room, me);

        return proposals.findByRoom_IdOrderByIdAsc(roomId)
                .stream()
                .map(ProposalResponse::from)
                .toList();
    }

    @Transactional
    public SubmitProposalResponse submit(
            String loginId,
            Long roomId,
            CreateProposalRequest request) {
        Company me = myCompany(loginId);
        NegotiationRoom existingRoom = rooms.findById(roomId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "협의방을 찾을 수 없습니다."));

        // 합의 처리와 같은 순서로 매물, 협의방을 잠근다.
        TradePost post = posts.findByIdForUpdate(existingRoom.getPost().getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "매물을 찾을 수 없습니다."));
        NegotiationRoom room = rooms.findByIdForUpdate(roomId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "협의방을 찾을 수 없습니다."));

        requireParticipant(room, me);

        if (!room.getPost().getId().equals(post.getId())
                || room.getStatus() != NegotiationRoom.Status.ACTIVE
                || !"OPEN".equals(post.getStatus())
                || post.getDeletedAt() != null
                || agreements.existsByPost_Id(post.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "이미 종료되었거나 제안할 수 없는 협의입니다.");
        }

        moderation.requireTradingAllowed(me.getId());
        NegotiationProposal saved = proposals.saveAndFlush(
                new NegotiationProposal(
                        room,
                        me,
                        request.quantity(),
                        request.unitPrice()));

        Company recipient = room.getRequesterCompany().getId().equals(me.getId())
                ? room.getRecipientCompany()
                : room.getRequesterCompany();
        notifications.proposalReceived(saved, recipient);

        events.publishEvent(new NegotiationEvent(
                "PROPOSAL_SUBMITTED",
                room.getId(),
                post.getId(),
                me.getId(),
                saved.getId(),
                List.of(
                        room.getRequesterCompany().getUser().getLoginId(),
                        room.getRecipientCompany().getUser().getLoginId())));

        // 제안 저장만으로는 합의하지 않는다. 양쪽의 명시적 동의를 기다린다.
        return new SubmitProposalResponse(
                ProposalResponse.from(saved),
                false,
                null);
    }

    private void requireParticipant(NegotiationRoom room, Company me) {
        boolean participant = room.getRequesterCompany().getId().equals(me.getId())
                || room.getRecipientCompany().getId().equals(me.getId());
        if (!participant) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "이 협의방의 참여자가 아닙니다.");
        }
    }

    private Company myCompany(String loginId) {
        return companies.findByUser_LoginId(loginId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "기업 계정을 찾을 수 없습니다."));
    }

}
