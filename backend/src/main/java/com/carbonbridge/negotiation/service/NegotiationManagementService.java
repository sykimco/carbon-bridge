package com.carbonbridge.negotiation.service;

import com.carbonbridge.moderation.service.ModerationAccessService;

import com.carbonbridge.company.entity.Company;
import com.carbonbridge.company.repository.CompanyRepository;
import com.carbonbridge.negotiation.dto.NegotiationSummaryResponse;
import com.carbonbridge.negotiation.entity.NegotiationProposal;
import com.carbonbridge.negotiation.entity.NegotiationRoom;
import com.carbonbridge.negotiation.repository.NegotiationProposalRepository;
import com.carbonbridge.negotiation.repository.NegotiationRoomRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.carbonbridge.notification.service.NotificationService;
import com.carbonbridge.notification.NotificationPublisher;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class NegotiationManagementService {
    private final CompanyRepository companies;
    private final NegotiationRoomRepository rooms;
    private final NegotiationProposalRepository proposals;
    private final NotificationService notifications;
    private final NotificationPublisher notificationPublisher;

    private final ModerationAccessService moderation;

    public NegotiationManagementService(
            CompanyRepository companies,
            NegotiationRoomRepository rooms,
            NegotiationProposalRepository proposals,
            NotificationService notifications,
            NotificationPublisher notificationPublisher,
            ModerationAccessService moderation) {
        this.companies = companies;
        this.rooms = rooms;
        this.proposals = proposals;
        this.notifications = notifications;
        this.notificationPublisher = notificationPublisher;
        this.moderation = moderation;
    }

    @Transactional(readOnly = true)
    public List<NegotiationSummaryResponse> mine(String loginId) {
        Company me = findMyCompany(loginId);

        List<NegotiationRoom> myRooms = rooms
                .findByRequesterCompany_IdOrRecipientCompany_IdOrderByUpdatedAtDesc(
                        me.getId(), me.getId());
        if (myRooms.isEmpty()) {
            return List.of();
        }

        Map<Long, List<NegotiationProposal>> latestByRoom = proposals
                .findLatestByRoomIds(myRooms.stream().map(NegotiationRoom::getId).toList())
                .stream()
                .collect(Collectors.groupingBy(proposal -> proposal.getRoom().getId()));

        return myRooms.stream()
                .map(room -> NegotiationSummaryResponse.from(
                        room,
                        me.getId(),
                        latestByRoom.getOrDefault(room.getId(), List.of())))
                .toList();
    }

    @Transactional
    public void accept(String loginId, Long roomId) {
        Company me = findMyCompany(loginId);
        NegotiationRoom room = findPendingRoomForUpdate(roomId);

        if (!room.getRecipientCompany().getId().equals(me.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "요청을 받은 기업만 수락할 수 있습니다.");
        }

        if (room.getPost().getDeletedAt() != null
                || !"OPEN".equals(room.getPost().getStatus())
                || !"PUBLIC".equals(room.getPost().getVisibility())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "더 이상 협의할 수 없는 매물입니다.");
        }

        moderation.requireTradingAllowed(me.getId());
        room.accept();
        notificationPublisher.negotiationAccepted(room);
    }

    @Transactional
    public void reject(String loginId, Long roomId, String reason) {
        Company me = findMyCompany(loginId);
        NegotiationRoom room = findPendingRoomForUpdate(roomId);

        if (!room.getRecipientCompany().getId().equals(me.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "요청을 받은 기업만 거절할 수 있습니다.");
        }

        room.reject(reason == null || reason.isBlank() ? null : reason.trim());
    }

    @Transactional
    public void cancel(String loginId, Long roomId) {
        Company me = findMyCompany(loginId);
        NegotiationRoom room = findPendingRoomForUpdate(roomId);

        if (!room.getRequesterCompany().getId().equals(me.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "요청한 기업만 취소할 수 있습니다.");
        }

        // PENDING 요청의 알림이 협의방을 FK로 참조하므로 먼저 삭제한다.
        notifications.deleteRequestForRoom(roomId);
        rooms.delete(room);
    }

    private NegotiationRoom findPendingRoomForUpdate(Long roomId) {
        NegotiationRoom room = rooms.findByIdForUpdate(roomId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "협의 요청을 찾을 수 없습니다."));

        if (room.getStatus() != NegotiationRoom.Status.PENDING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "이미 처리된 협의 요청입니다.");
        }
        return room;
    }

    private Company findMyCompany(String loginId) {
        return companies.findByUser_LoginId(loginId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "기업 정보를 찾을 수 없습니다."));
    }
}
