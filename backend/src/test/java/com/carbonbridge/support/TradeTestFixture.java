package com.carbonbridge.support;

import com.carbonbridge.company.entity.Company;
import com.carbonbridge.listing.entity.TradePost;
import com.carbonbridge.negotiation.dto.ConsentRequest;
import com.carbonbridge.negotiation.entity.NegotiationConsent;
import com.carbonbridge.negotiation.entity.NegotiationProposal;
import com.carbonbridge.negotiation.entity.NegotiationRoom;
import com.carbonbridge.user.entity.User;
import jakarta.persistence.EntityManager;
import org.springframework.jdbc.core.JdbcTemplate;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.ArrayList;

import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

public record TradeTestFixture(
                Long postId,
                Long sellerId,
                List<Candidate> candidates,
                List<Long> companyIds,
                List<Long> userIds) {
        public static final long QUANTITY = 100L;
        public static final BigDecimal UNIT_PRICE = new BigDecimal("14000.00");

        public static TradeTestFixture create(EntityManager em) {
                return create(em, 2);
        }

        public static TradeTestFixture create(EntityManager em, int roomCount) {
                if (roomCount < 1) {
                        throw new IllegalArgumentException("협의방은 최소 1개 필요합니다.");
                }

                Company seller = createCompany(em, "seller");
                TradePost post = new TradePost(
                                seller, TradePost.Side.SELL, "동시 합의 테스트 매물", (short) 2026,
                                QUANTITY, UNIT_PRICE, "통합 테스트용 매물", LocalDateTime.now());
                em.persist(post);

                List<Candidate> candidates = new ArrayList<>(roomCount);
                List<Company> companies = new ArrayList<>(roomCount + 1);
                companies.add(seller);

                for (int index = 0; index < roomCount; index++) {
                        Company buyer = createCompany(em, "buyer-" + (index + 1));
                        companies.add(buyer);
                        candidates.add(createCandidate(em, post, seller, buyer));
                }

                em.flush();

                return new TradeTestFixture(
                                post.getId(),
                                seller.getId(),
                                List.copyOf(candidates),
                                companies.stream().map(Company::getId).toList(),
                                companies.stream().map(company -> company.getUser().getId()).toList());
        }

        public void cleanUp(JdbcTemplate jdbc) {
                for (Candidate candidate : candidates) {
                        Long roomId = candidate.roomId();
                        jdbc.update("DELETE FROM notifications WHERE negotiation_id = ?", roomId);
                        jdbc.update("DELETE FROM trade_agreements WHERE negotiation_id = ?", roomId);
                        jdbc.update("DELETE FROM negotiation_consents WHERE negotiation_id = ?", roomId);
                        jdbc.update("DELETE FROM negotiation_proposals WHERE negotiation_id = ?", roomId);
                        jdbc.update("DELETE FROM negotiation_rooms WHERE negotiation_id = ?", roomId);
                }

                jdbc.update("DELETE FROM trade_posts WHERE post_id = ?", postId);
                companyIds.forEach(id -> jdbc.update("DELETE FROM companies WHERE company_id = ?", id));
                userIds.forEach(id -> jdbc.update("DELETE FROM users WHERE user_id = ?", id));
        }

        private static Company createCompany(EntityManager em, String label) {
                User user = new User(
                                "consent-" + label + "-" + UUID.randomUUID() + "@example.invalid",
                                "unused-test-password-hash");
                em.persist(user);

                String businessNumber = Long.toString(
                                ThreadLocalRandom.current().nextLong(1_000_000_000L, 10_000_000_000L));
                Company company = new Company(user, "동시 합의 테스트 " + label, businessNumber);
                em.persist(company);
                return company;
        }

        private static Candidate createCandidate(
                        EntityManager em, TradePost post, Company seller, Company buyer) {
                NegotiationRoom room = new NegotiationRoom(post, buyer, seller);
                room.accept();
                em.persist(room);

                NegotiationProposal sellerProposal = new NegotiationProposal(room, seller, QUANTITY, UNIT_PRICE);
                NegotiationProposal buyerProposal = new NegotiationProposal(room, buyer, QUANTITY, UNIT_PRICE);
                em.persist(sellerProposal);
                em.persist(buyerProposal);
                em.persist(new NegotiationConsent(room, seller, sellerProposal, buyerProposal));

                return new Candidate(
                                room.getId(),
                                buyer.getId(),
                                buyer.getUser().getLoginId(),
                                new ConsentRequest(buyerProposal.getId(), sellerProposal.getId()));
        }

        public Candidate first() {
                return candidates.getFirst();
        }

        public Candidate second() {
                return candidates.get(1);
        }

        public record Candidate(
                        Long roomId, Long buyerId, String loginId, ConsentRequest request) {
        }
}