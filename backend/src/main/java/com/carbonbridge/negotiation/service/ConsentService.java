package com.carbonbridge.negotiation.service;

import com.carbonbridge.moderation.service.ModerationAccessService;

import com.carbonbridge.company.entity.Company;
import com.carbonbridge.negotiation.event.NegotiationEvent;
import com.carbonbridge.company.repository.CompanyRepository;
import com.carbonbridge.listing.entity.TradePost;
import com.carbonbridge.negotiation.dto.ConsentRequest;
import com.carbonbridge.negotiation.dto.ConsentStateResponse;
import com.carbonbridge.negotiation.entity.NegotiationConsent;
import com.carbonbridge.negotiation.entity.NegotiationProposal;
import com.carbonbridge.negotiation.entity.NegotiationRoom;
import com.carbonbridge.negotiation.repository.NegotiationConsentRepository;
import com.carbonbridge.negotiation.repository.NegotiationProposalRepository;
import com.carbonbridge.negotiation.repository.NegotiationRoomRepository;
import com.carbonbridge.trade.concurrency.TradeLockStrategy;
import com.carbonbridge.trade.entity.TradeAgreement;
import com.carbonbridge.trade.repository.TradeAgreementRepository;
import com.carbonbridge.notification.NotificationPublisher;
import jakarta.persistence.EntityManager;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
public class ConsentService {
    private final CompanyRepository companies;
    private final TradeLockStrategy lockStrategy;
    private final NegotiationRoomRepository rooms;
    private final NegotiationProposalRepository proposals;
    private final TradeAgreementRepository agreements;
    private final NegotiationConsentRepository consents;
    private final ApplicationEventPublisher events;
    private final EntityManager entityManager;
    private final NotificationPublisher notifications;

    private final ModerationAccessService moderation;

    public ConsentService(
            CompanyRepository companies,
            TradeLockStrategy lockStrategy,
            NegotiationRoomRepository rooms,
            NegotiationProposalRepository proposals,
            TradeAgreementRepository agreements,
            NegotiationConsentRepository consents,
            ApplicationEventPublisher events,
            EntityManager entityManager,
            NotificationPublisher notifications,
            ModerationAccessService moderation) {
        this.companies = companies;
        this.lockStrategy = lockStrategy;
        this.rooms = rooms;
        this.proposals = proposals;
        this.agreements = agreements;
        this.consents = consents;
        this.events = events;
        this.entityManager = entityManager;
        this.notifications = notifications;
        this.moderation = moderation;
    }

    @Transactional(readOnly = true)
    public ConsentStateResponse state(String loginId, Long roomId) {
        Company me = myCompany(loginId);
        NegotiationRoom room = rooms.findById(roomId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "협의방을 찾을 수 없습니다."));
        Company other = otherParticipant(room, me);

        if (room.getStatus() == NegotiationRoom.Status.AGREED) {
            TradeAgreement agreement = agreements.findByRoom_Id(roomId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.CONFLICT, "합의 기록을 찾을 수 없습니다."));
            return new ConsentStateResponse(true, true, true, true,
                    agreement.getId(), agreement.getQuantity(),
                    agreement.getUnitPrice(), agreement.getAgreedAt());
        }
        if (room.getStatus() != NegotiationRoom.Status.ACTIVE) {
            return new ConsentStateResponse(false, false, false, false, null, null, null, null);
        }

        var mine = proposals.findFirstByRoom_IdAndProposerCompany_IdOrderByIdDesc(
                roomId, me.getId());
        var theirs = proposals.findFirstByRoom_IdAndProposerCompany_IdOrderByIdDesc(
                roomId, other.getId());
        if (mine.isEmpty() || theirs.isEmpty() || !sameTerms(mine.get(), theirs.get())) {
            return new ConsentStateResponse(false, false, false, false, null, null, null, null);
        }

        boolean myConsent = consents.findByRoom_IdAndCompany_Id(roomId, me.getId())
                .map(value -> value.matches(mine.get().getId(), theirs.get().getId()))
                .orElse(false);
        boolean theirConsent = consents.findByRoom_IdAndCompany_Id(roomId, other.getId())
                .map(value -> value.matches(theirs.get().getId(), mine.get().getId()))
                .orElse(false);
        return new ConsentStateResponse(true, myConsent, theirConsent, false, null, null, null, null);
    }

    @Transactional
    public ConsentStateResponse consent(
            String loginId,
            Long roomId,
            ConsentRequest request) {
        Company me = myCompany(loginId);
        NegotiationRoom initial = rooms.findById(roomId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "협의방을 찾을 수 없습니다."));

        // 제안 저장과 같은 순서로 잠금을 잡는다.
        TradePost post = lockStrategy.loadPost(initial.getPost().getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "매물을 찾을 수 없습니다."));
        NegotiationRoom room = lockStrategy.loadRoom(roomId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "협의방을 찾을 수 없습니다."));
        entityManager.refresh(room);
        Company other = otherParticipant(room, me);

        if (!room.getPost().getId().equals(post.getId())
                || room.getStatus() != NegotiationRoom.Status.ACTIVE
                || !"OPEN".equals(post.getStatus())
                || post.getDeletedAt() != null
                || agreements.existsByPost_Id(post.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "이미 종료된 협의입니다.");
        }

        NegotiationProposal mine = proposals
                .findFirstByRoom_IdAndProposerCompany_IdOrderByIdDesc(roomId, me.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.CONFLICT, "먼저 제안을 보내야 합니다."));
        NegotiationProposal theirs = proposals
                .findFirstByRoom_IdAndProposerCompany_IdOrderByIdDesc(roomId, other.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.CONFLICT, "상대 제안을 기다려 주세요."));

        if (!mine.getId().equals(request.ownProposalId())
                || !theirs.getId().equals(request.otherProposalId())
                || !sameTerms(mine, theirs)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "조건이 변경되었습니다. 최신 제안을 다시 확인해 주세요.");
        }

        // 협의방 잠금을 기다리는 동안 커밋된 동의도 조회한다.
        moderation.requireTradingAllowed(me.getId());
        NegotiationConsent myConsent = lockStrategy
                .loadConsent(roomId, me.getId())
                .orElse(null);
        if (myConsent != null && myConsent.matches(mine.getId(), theirs.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "이미 이 조건에 동의했습니다.");
        }
        if (myConsent == null) {
            consents.save(new NegotiationConsent(room, me, mine, theirs));
        } else {
            myConsent.update(mine, theirs);
        }

        NegotiationConsent otherConsent = lockStrategy
                .loadConsent(roomId, other.getId())
                .orElse(null);
        if (otherConsent == null
                || !otherConsent.matches(theirs.getId(), mine.getId())) {
            notifications.consentGiven(room, other);
            events.publishEvent(new NegotiationEvent(
                    "CONSENT_UPDATED", roomId, post.getId(), me.getId(), null,
                    List.of(
                            room.getRequesterCompany().getUser().getLoginId(),
                            room.getRecipientCompany().getUser().getLoginId())));
            return new ConsentStateResponse(true, true, false, false, null, null, null, null);
        }

        // 매물 소유 기업을 기준으로 매도·매수 당사자를 정한다.
        Company listingCompany = post.getCompany();
        Company tradingPartner = room.getRequesterCompany().getId()
                .equals(listingCompany.getId())
                ? room.getRecipientCompany()
                : room.getRequesterCompany();

        Company seller = post.getSide() == TradePost.Side.SELL
                ? listingCompany
                : tradingPartner;

        Company buyer = post.getSide() == TradePost.Side.BUY
                ? listingCompany
                : tradingPartner;

        moderation.requireTradingAllowed(other.getId());
        TradeAgreement agreement = agreements.saveAndFlush(
                new TradeAgreement(room, post, seller, buyer,
                        mine.getQuantity(), mine.getUnitPrice()));
        room.agree();
        notifications.agreementCompleted(room, other);

        List<NegotiationRoom> postRooms = rooms.findByPost_IdOrderByIdAsc(post.getId());
        Set<String> recipients = new LinkedHashSet<>();
        for (NegotiationRoom postRoom : postRooms) {
            if (!postRoom.getId().equals(roomId)) {
                postRoom.close();
            }
            recipients.add(postRoom.getRequesterCompany().getUser().getLoginId());
            recipients.add(postRoom.getRecipientCompany().getUser().getLoginId());
        }
        post.close();

        events.publishEvent(new NegotiationEvent(
                "AGREEMENT_COMPLETED", roomId, post.getId(), me.getId(), null,
                List.copyOf(recipients)));
        return new ConsentStateResponse(true, true, true, true, agreement.getId(),
                agreement.getQuantity(), agreement.getUnitPrice(), agreement.getAgreedAt());
    }

    private Company otherParticipant(NegotiationRoom room, Company me) {
        if (room.getRequesterCompany().getId().equals(me.getId())) {
            return room.getRecipientCompany();
        }
        if (room.getRecipientCompany().getId().equals(me.getId())) {
            return room.getRequesterCompany();
        }
        throw new ResponseStatusException(
                HttpStatus.FORBIDDEN, "이 협의방의 참여자가 아닙니다.");
    }

    private boolean sameTerms(NegotiationProposal first, NegotiationProposal second) {
        return first.getQuantity().equals(second.getQuantity())
                && first.getUnitPrice().compareTo(second.getUnitPrice()) == 0;
    }

    private Company myCompany(String loginId) {
        return companies.findByUser_LoginId(loginId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "기업 계정을 찾을 수 없습니다."));
    }

}
