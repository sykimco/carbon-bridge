package com.carbonbridge.negotiation.service;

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
import com.carbonbridge.trade.entity.TradeAgreement;
import com.carbonbridge.trade.repository.TradeAgreementRepository;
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

    public ProposalService(
            CompanyRepository companies,
            TradePostRepository posts,
            NegotiationRoomRepository rooms,
            NegotiationProposalRepository proposals,
            TradeAgreementRepository agreements) {
        this.companies = companies;
        this.posts = posts;
        this.rooms = rooms;
        this.proposals = proposals;
        this.agreements = agreements;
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

        // 첫 조회는 변경하지 않는 post_id 조회
        NegotiationRoom existingRoom = rooms.findById(roomId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "협의방을 찾을 수 없습니다."));

        // 모든 합의 시도가 같은 매물 행을 먼저 잠금
        TradePost post = posts.findByIdForUpdate(
                existingRoom.getPost().getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "매물을 찾을 수 없습니다."));

        // 잠금을 얻은 뒤 상태와 권한을 재검사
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

        NegotiationProposal mine = proposals.saveAndFlush(
                new NegotiationProposal(
                        room,
                        me,
                        request.quantity(),
                        request.unitPrice()));

        Company other = room.getRequesterCompany().getId().equals(me.getId())
                ? room.getRecipientCompany()
                : room.getRequesterCompany();

        var theirLatest = proposals
                .findFirstByRoom_IdAndProposerCompany_IdOrderByIdDesc(
                        roomId, other.getId());

        if (theirLatest.isEmpty()
                || !sameTerms(mine, theirLatest.get())) {
            return new SubmitProposalResponse(
                    ProposalResponse.from(mine),
                    false,
                    null);
        }

        Company seller = post.getSide() == TradePost.Side.SELL
                ? post.getCompany()
                : otherCompany(post.getCompany(), room);
        Company buyer = post.getSide() == TradePost.Side.BUY
                ? post.getCompany()
                : otherCompany(post.getCompany(), room);

        TradeAgreement agreement = agreements.saveAndFlush(
                new TradeAgreement(
                        room,
                        post,
                        seller,
                        buyer,
                        mine.getQuantity(),
                        mine.getUnitPrice()));

        room.agree();

        // 사용자 정책: 같은 매물의 나머지 방은 기존 상태와 관계없이 CLOSED.
        for (NegotiationRoom otherRoom : rooms.findByPost_IdOrderByIdAsc(post.getId())) {
            if (!otherRoom.getId().equals(roomId)) {
                otherRoom.close();
            }
        }

        post.close();

        return new SubmitProposalResponse(
                ProposalResponse.from(mine),
                true,
                agreement.getId());
    }

    private boolean sameTerms(
            NegotiationProposal a,
            NegotiationProposal b) {
        return a.getQuantity().equals(b.getQuantity())
                && a.getUnitPrice().compareTo(b.getUnitPrice()) == 0;
    }

    private Company otherCompany(
            Company listingCompany,
            NegotiationRoom room) {
        return room.getRequesterCompany().getId()
                .equals(listingCompany.getId())
                        ? room.getRecipientCompany()
                        : room.getRequesterCompany();
    }

    private void requireParticipant(
            NegotiationRoom room,
            Company me) {
        boolean participant = room.getRequesterCompany().getId().equals(me.getId())
                || room.getRecipientCompany().getId().equals(me.getId());

        if (!participant) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "이 협의방의 참여자가 아닙니다.");
        }
    }

    private Company myCompany(String loginId) {
        return companies.findByUser_LoginId(loginId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "기업 계정을 찾을 수 없습니다."));
    }
}