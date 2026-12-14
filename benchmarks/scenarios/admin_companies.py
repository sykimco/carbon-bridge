"""시나리오: 관리자 기업 목록 조회 (GET /api/admin/companies).

이 시나리오에 필요한 것들을 모아 둔다.
- 데이터 생성(seed/generate_data.py 호출)과 테이블별 행 수
- 정답 계산: 서비스 코드와 무관한 SQL로 기업별 매물 수, ACTIVE 협의 수, 피신고 건수를 계산
- 정확성 검증: API 응답을 정답과 기업 단위로 비교하고, 정렬 순서도 확인
- 응답 해시: JSON을 정규화한 뒤 SHA-256
- 데이터셋 지문: 개선 전/후가 같은 데이터인지 확인하는 해시
- 데이터 분포: 상태별·기업별 개수 통계

다른 API를 추가할 때는 이 파일과 같은 함수 이름으로 새 시나리오 파일을 만든다.
"""
from __future__ import annotations

import hashlib
import json

from seed.generate_data import ADMIN_LOGIN_ID, GeneratedData, generate_admin_companies

NAME = "admin_companies"
COUNT_FIELDS = ("listingCount", "activeNegotiationCount", "receivedReportCount")

# 데이터셋 지문에 쓰는 컬럼. updated_at과 비밀번호 해시는 실행마다 달라지므로 제외한다.
FINGERPRINT_QUERIES = {
    "users": "SELECT login_id, role FROM users ORDER BY user_id",
    "companies": "SELECT company_id, user_id, company_name, business_number, account_status, "
                 "verification_status, created_at FROM companies ORDER BY company_id",
    "trade_posts": "SELECT post_id, company_id, side, vintage_year, quantity, unit_price, status, "
                   "visibility, created_at, deleted_at FROM trade_posts ORDER BY post_id",
    "negotiation_rooms": "SELECT negotiation_id, post_id, requester_company_id, recipient_company_id, "
                         "status, created_at FROM negotiation_rooms ORDER BY negotiation_id",
    "reports": "SELECT report_id, negotiation_id, reporter_company_id, reported_company_id, reason, "
               "status, created_at FROM reports ORDER BY report_id",
}

# 정답 계산용 SQL. API와 같은 정렬(생성 시각 내림차순, id 내림차순)로 기업별 세 가지 집계를 구한다.
GROUND_TRUTH_SQL = """
SELECT c.company_id,
       (SELECT COUNT(*) FROM trade_posts p
         WHERE p.company_id = c.company_id AND p.deleted_at IS NULL) AS listing_count,
       (SELECT COUNT(*) FROM negotiation_rooms r
         WHERE r.status = 'ACTIVE'
           AND (r.requester_company_id = c.company_id OR r.recipient_company_id = c.company_id))
           AS active_negotiation_count,
       (SELECT COUNT(*) FROM reports rp WHERE rp.reported_company_id = c.company_id)
           AS received_report_count
FROM companies c
ORDER BY c.created_at DESC, c.company_id DESC
"""


def generate(conn, scale: int, seed: int, params: dict) -> GeneratedData:
    """테스트 데이터를 생성한다."""
    return generate_admin_companies(conn, scale, seed, params)


def admin_login_id() -> str:
    """측정에 쓸 관리자 로그인 ID."""
    return ADMIN_LOGIN_ID


def table_counts(conn) -> dict[str, int]:
    """테이블별 실제 행 수."""
    counts = {}
    with conn.cursor() as cur:
        for table in FINGERPRINT_QUERIES:
            cur.execute(f"SELECT COUNT(*) FROM {table}")
            counts[table] = cur.fetchone()[0]
    return counts


def dataset_fingerprint(conn) -> str:
    """데이터 내용 전체의 해시. 개선 전/후 결과를 비교할 때 이 값이 같아야 한다."""
    digest = hashlib.sha256()
    with conn.cursor() as cur:
        for table, sql in FINGERPRINT_QUERIES.items():
            cur.execute(sql)
            digest.update(table.encode())
            for row in cur.fetchall():
                digest.update(repr(tuple(str(v) for v in row)).encode())
    return digest.hexdigest()


def _spread(values: list[int]) -> dict:
    """최소, 중앙값, p95, 최대, 평균, 0인 기업 수."""
    ordered = sorted(values)
    n = len(ordered)
    return {
        "min": ordered[0], "median": ordered[n // 2], "p95": ordered[max(0, -(-95 * n // 100) - 1)],
        "max": ordered[-1], "mean": round(sum(ordered) / n, 3), "zero_companies": ordered.count(0),
    }


def distribution(conn, truth: list[tuple]) -> dict:
    """상태별 개수와 기업별 집계 값의 분포."""
    def grouped(sql):
        with conn.cursor() as cur:
            cur.execute(sql)
            return {str(k): v for k, v in cur.fetchall()}

    return {
        "companies_by_account_status": grouped(
            "SELECT account_status, COUNT(*) FROM companies GROUP BY account_status ORDER BY 1"),
        "listings_by_deleted": grouped(
            "SELECT IF(deleted_at IS NULL, 'active', 'deleted'), COUNT(*) FROM trade_posts GROUP BY 1 ORDER BY 1"),
        "negotiations_by_status": grouped(
            "SELECT status, COUNT(*) FROM negotiation_rooms GROUP BY status ORDER BY 1"),
        "reports_by_reason": grouped("SELECT reason, COUNT(*) FROM reports GROUP BY reason ORDER BY 1"),
        "per_company_listing_count": _spread([r[1] for r in truth]),
        "per_company_active_negotiation_count": _spread([r[2] for r in truth]),
        "per_company_received_report_count": _spread([r[3] for r in truth]),
    }


def ground_truth(conn) -> list[tuple]:
    """정답 행 목록: (기업 ID, 매물 수, ACTIVE 협의 수, 피신고 건수), API와 같은 순서."""
    with conn.cursor() as cur:
        cur.execute(GROUND_TRUTH_SQL)
        return [tuple(int(v) for v in row) for row in cur.fetchall()]


def normalized_hash(payload) -> str:
    """정규화 JSON(키 정렬, 공백 제거)의 SHA-256. 목록 순서도 API 결과의 일부이므로 유지한다."""
    canonical = json.dumps(payload, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def response_counts(payload) -> list[tuple]:
    """API 응답에서 (기업 ID, 세 가지 집계 값)만 뽑는다."""
    return [(int(item["id"]), *(int(item[f]) for f in COUNT_FIELDS)) for item in payload]


def counts_hash(rows: list[tuple]) -> str:
    """기업별 집계 값의 해시(순서 무관)."""
    return hashlib.sha256(json.dumps(sorted(rows)).encode()).hexdigest()


def verify(payload, truth: list[tuple], generated: GeneratedData) -> dict:
    """정렬 순서, 기업 목록, 세 가지 집계 값을 SQL 정답·생성기 기대값과 비교한다."""
    mismatches = []
    actual = response_counts(payload)
    if [r[0] for r in actual] != [r[0] for r in truth]:
        mismatches.append({"type": "order_or_company_set",
                           "expected_first_ids": [r[0] for r in truth[:5]],
                           "actual_first_ids": [r[0] for r in actual[:5]],
                           "expected_size": len(truth), "actual_size": len(actual)})
    truth_by_id = {r[0]: r[1:] for r in truth}
    for row in actual:
        expected = truth_by_id.get(row[0])
        if expected != row[1:]:
            mismatches.append({"type": "counts", "company_id": row[0],
                               "expected": expected, "actual": row[1:]})
    generator_mismatch = [cid for cid, c in generated.expected_company_counts.items()
                          if truth_by_id.get(cid) != c]
    return {
        "passed": not mismatches and not generator_mismatch,
        "company_count": len(actual),
        "response_hash": normalized_hash(payload),
        "counts_hash": counts_hash(actual),
        "mismatch_count": len(mismatches),
        "mismatches": mismatches[:20],
        "ground_truth_vs_generator_mismatch": generator_mismatch[:20],
        "rows": actual,
    }
