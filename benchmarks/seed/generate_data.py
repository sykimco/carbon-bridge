"""관리자 기업 목록 벤치마크용 테스트 데이터 생성.

같은 규모 + seed + 파라미터면 항상 같은 행(id, 시각, 개수)을 만든다.
그래서 개선 전(baseline)과 개선 후(optimized)가 똑같은 데이터로 측정된다.

만드는 데이터: 기업 계정(users, companies), 매물(trade_posts, 일부 soft delete),
협의(negotiation_rooms, 상태 분포 포함), 신고(reports), 관리자 계정 1개.
분포는 config/scenarios.json의 data 항목으로 조절한다.
비밀번호는 실행마다 무작위로 만들고 어디에도 저장하지 않는다.
"""
from __future__ import annotations

import random
import secrets
from collections import Counter
from dataclasses import dataclass, field
from datetime import datetime, timedelta

import bcrypt

ADMIN_LOGIN_ID = "bench-admin@example.invalid"
BASE_TIME = datetime(2026, 1, 1, 9, 0, 0)
REPORT_REASONS = ["FRAUD", "SPAM", "ABUSE", "IMPERSONATION", "OTHER"]


@dataclass
class GeneratedData:
    """생성 결과. 관리자 비밀번호(로그인용, 저장 안 함)와 검증에 쓸 기대값을 담는다."""
    admin_password: str
    expected_table_counts: dict[str, int]
    # 기업 ID -> (매물 수, ACTIVE 협의 수, 피신고 건수)
    expected_company_counts: dict[int, tuple[int, int, int]] = field(default_factory=dict)


def _weighted(rng: random.Random, weights: dict[str, float]) -> str:
    """가중치에 따라 값 하나를 고른다(고정 seed RNG 사용)."""
    keys = list(weights)
    return rng.choices(keys, weights=[weights[k] for k in keys], k=1)[0]


def _hash(password: str) -> str:
    """Spring DelegatingPasswordEncoder 형식의 BCrypt 해시."""
    return "{bcrypt}" + bcrypt.hashpw(password.encode(), bcrypt.gensalt(rounds=10)).decode()


def generate_admin_companies(conn, scale: int, seed: int, params: dict) -> GeneratedData:
    """마이그레이션만 적용된 빈 스키마에 기업, 매물, 협의, 신고, 관리자 계정을 넣는다."""
    rng = random.Random(f"{seed}:{scale}")
    admin_password = secrets.token_urlsafe(24)
    company_password_hash = _hash(secrets.token_urlsafe(24))  # 기업 계정으로는 로그인하지 않음

    users = [(f"bench-company-{i:04d}@example.invalid", company_password_hash, "COMPANY")
             for i in range(1, scale + 1)]
    companies = []
    for i in range(1, scale + 1):
        # 10번째마다 이전 기업과 생성 시각을 같게 해서 정렬의 id 보조 기준도 검증되게 한다.
        minute = (i - 1) * 37 - (37 if i % 10 == 0 else 0)
        companies.append((
            i, f"BENCH Company {i:04d}", f"98{seed % 1000:03d}{i:05d}",
            _weighted(rng, params["account_status_weights"]),
            BASE_TIME + timedelta(minutes=minute),
        ))

    posts = []  # (매물 ID, 기업 ID, 매수/매도, 제목, 연도, 수량, 단가, 생성 시각, 삭제 시각)
    post_id = 0
    for company_id in range(1, scale + 1):
        for _ in range(int(_weighted(rng, params["listing_count_weights"]))):
            post_id += 1
            created = BASE_TIME + timedelta(days=30, minutes=post_id * 11)
            deleted = created + timedelta(days=3) if rng.random() < params["listing_deleted_ratio"] else None
            posts.append((post_id, company_id, rng.choice(["BUY", "SELL"]), f"[BENCH] Listing {post_id}",
                          rng.choice([2025, 2026, 2027]), rng.randint(10, 5000),
                          rng.randint(9000, 30000), created, deleted))

    rooms = []  # (협의 ID, 매물 ID, 요청 기업, 매물 등록 기업, 상태, 응답 시각, 생성 시각)
    room_id = 0
    for post in posts:
        if post[8] is not None:
            continue  # 삭제된 매물에는 협의를 만들지 않음
        owner = post[1]
        count = min(int(_weighted(rng, params["requesters_per_listing_weights"])), scale - 1)
        for pick in rng.sample(range(1, scale), count):
            requester = pick if pick < owner else pick + 1
            room_id += 1
            status = _weighted(rng, params["negotiation_status_weights"])
            created = post[7] + timedelta(hours=room_id % 48 + 1)
            responded = None if status == "PENDING" else created + timedelta(hours=2)
            rooms.append((room_id, post[0], requester, owner, status, responded, created))

    reports = []  # (협의 ID, 신고 기업, 피신고 기업, 사유, 내용, 생성 시각)
    for room in rooms:
        if room[4] == "PENDING" or rng.random() >= params["report_ratio_per_negotiation"]:
            continue
        reporter, reported = (room[2], room[3]) if rng.random() < 0.5 else (room[3], room[2])
        reports.append((room[0], reporter, reported, rng.choice(REPORT_REASONS),
                        "Synthetic benchmark report.", room[6] + timedelta(days=1)))

    with conn.cursor() as cur:
        cur.executemany("INSERT INTO users (login_id, password_hash, role) VALUES (%s, %s, %s)", users)
        cur.execute("SELECT user_id, login_id FROM users")
        user_ids = {login: uid for uid, login in cur.fetchall()}
        cur.executemany(
            "INSERT INTO companies (company_id, user_id, company_name, business_number, "
            "verification_status, account_status, created_at, updated_at) "
            "VALUES (%s, %s, %s, %s, 'APPROVED', %s, %s, %s)",
            [(c[0], user_ids[users[c[0] - 1][0]], c[1], c[2], c[3], c[4], c[4]) for c in companies],
        )
        cur.executemany(
            "INSERT INTO trade_posts (post_id, company_id, side, title, vintage_year, quantity, unit_price, "
            "description, created_at, updated_at, deleted_at) "
            "VALUES (%s, %s, %s, %s, %s, %s, %s, 'Synthetic benchmark listing.', %s, %s, %s)",
            [(*p[:7], p[7], p[7], p[8]) for p in posts],
        )
        cur.executemany(
            "INSERT INTO negotiation_rooms (negotiation_id, post_id, requester_company_id, "
            "recipient_company_id, status, responded_at, created_at, updated_at) "
            "VALUES (%s, %s, %s, %s, %s, %s, %s, %s)",
            [(*r, r[6]) for r in rooms],
        )
        cur.executemany(
            "INSERT INTO reports (negotiation_id, reporter_company_id, reported_company_id, reason, "
            "description, created_at) VALUES (%s, %s, %s, %s, %s, %s)",
            reports,
        )
        # 관리자는 마지막에 넣어 기업 계정의 user_id가 1..N으로 유지되게 한다.
        cur.execute("INSERT INTO users (login_id, password_hash, role) VALUES (%s, %s, 'ADMIN')",
                    (ADMIN_LOGIN_ID, _hash(admin_password)))
    conn.commit()

    listing = Counter(p[1] for p in posts if p[8] is None)
    active = Counter()
    for r in rooms:
        if r[4] == "ACTIVE":
            active[r[2]] += 1
            active[r[3]] += 1
    received = Counter(r[2] for r in reports)
    return GeneratedData(
        admin_password=admin_password,
        expected_table_counts={
            "users": scale + 1, "companies": scale, "trade_posts": len(posts),
            "negotiation_rooms": len(rooms), "reports": len(reports),
        },
        expected_company_counts={
            cid: (listing[cid], active[cid], received[cid]) for cid in range(1, scale + 1)
        },
    )
