"""신고를 한꺼번에 넣고 AI 분석이 모두 끝날 때까지 지켜본다.

사용법: python load-tests/ai_burst.py <신고 수> <결과 이름>
"""
import json
import os
import statistics
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "benchmarks"))

from core import infra

COUNT, NAME = int(sys.argv[1]), sys.argv[2]
settings = infra.BenchSettings.load()

# 앞은 피신고자, 뒤는 신고자의 말. 방마다 숫자를 바꿔 같은 대화가 되지 않게 한다.
DIALOGUE = [
    ("KAU26 {n}톤 판매합니다. 톤당 9,800원입니다.", "수량을 조금 줄이면 단가가 달라지나요?"),
    ("그대로입니다. 사무용품 특가도 보세요. 복합기 렌탈 월 {n}원!", "거래와 무관한 광고는 보내지 말아 주세요."),
    ("이번 주까지 커피머신 렌탈도 {n}원 할인합니다.", "광고는 필요 없습니다. 거래 이야기만 해 주세요."),
    ("마지막 기회! 사무용품 할인 쿠폰 {n}번 확인하세요.", "그만 보내 주세요."),
]


def pick_rooms(cur):
    """신고할 협의방을 고르고, 대화가 없으면 넣는다."""
    cur.execute(
        "SELECT r.negotiation_id, r.requester_company_id, r.recipient_company_id, u.login_id "
        "FROM negotiation_rooms r JOIN companies c ON c.company_id = r.requester_company_id "
        "JOIN users u ON u.user_id = c.user_id WHERE r.status = 'ACTIVE' ORDER BY r.negotiation_id LIMIT %s",
        (COUNT,))
    rooms = cur.fetchall()
    if len(rooms) < COUNT:
        raise SystemExit(f"협의방이 {len(rooms)}개뿐입니다.")
    for room, reporter, reported, _ in rooms:
        cur.execute("SELECT COUNT(*) FROM chat_messages WHERE negotiation_id = %s", (room,))
        if cur.fetchone()[0]:
            continue
        for theirs, mine in DIALOGUE:
            cur.executemany(
                "INSERT INTO chat_messages (negotiation_id, sender_company_id, content) VALUES (%s, %s, %s)",
                [(room, reported, theirs.format(n=room * 10)), (room, reporter, mine)])
    return [(room, email) for room, _, _, email in rooms]


def login(email):
    session = requests.Session()
    url = settings.backend_url + "/api/auth"
    csrf = session.get(url + "/csrf").json()
    session.headers[csrf["headerName"]] = csrf["token"]
    session.post(url + "/login", json={"email": email, "password": os.environ["LOAD_PASSWORD"]}).raise_for_status()
    csrf = session.get(url + "/csrf").json()
    session.headers[csrf["headerName"]] = csrf["token"]
    return session


def send(target):
    session, room = target
    begin = time.perf_counter()
    response = session.post(f"{settings.backend_url}/api/negotiations/{room}/reports",
                            json={"reason": "SPAM", "description": "부하 테스트 신고"})
    response.raise_for_status()
    return response.json(), (time.perf_counter() - begin) * 1000


with infra.root_connection(settings, settings.db_name) as conn, conn.cursor() as cur:
    rooms = pick_rooms(cur)
    with ThreadPoolExecutor(10) as pool:
        sessions = list(pool.map(login, [email for _, email in rooms]))

    print(f"신고 {COUNT}건을 동시에 보냅니다.")
    started = time.monotonic()
    with ThreadPoolExecutor(COUNT) as pool:
        sent = list(pool.map(send, zip(sessions, [room for room, _ in rooms])))
    ids = [report_id for report_id, _ in sent]
    container = infra.compose("ps", "-q", infra.APP_SERVICE, capture=True).strip()
    threads = infra.run_cmd(["docker", "stats", "--no-stream", "--format", "{{.PIDs}}", container])

    api_times, first_done, shown = [], None, None
    while True:
        begin = time.perf_counter()
        sessions[0].get(settings.backend_url + "/api/negotiations").raise_for_status()
        api_times.append((time.perf_counter() - begin) * 1000)

        cur.execute("SELECT status, COUNT(*) FROM report_ai_analyses "
                    f"WHERE report_id IN ({','.join(['%s'] * COUNT)}) GROUP BY status", ids)
        status = dict(cur.fetchall())
        elapsed = time.monotonic() - started
        if first_done is None and status.get("READY"):
            first_done = elapsed
        if status != shown:
            print(f"{elapsed:6.1f}초  {status}")
            shown = status
        if not status.get("PENDING") or elapsed > 1800:
            break
        time.sleep(1)

result = {
    "신고 수": COUNT,
    "분석 성공": status.get("READY", 0),
    "분석 실패": status.get("FAILED", 0),
    "안 끝남": status.get("PENDING", 0),
    "첫 성공까지(초)": first_done and round(first_done, 1),
    "모두 끝날 때까지(초)": round(elapsed, 1),
    "신고 접수 최대(ms)": round(max(ms for _, ms in sent), 1),
    "분석 중 협의 목록 중앙값(ms)": round(statistics.median(api_times), 1),
    "분석 중 협의 목록 최대(ms)": round(max(api_times), 1),
    "접수 직후 백엔드 스레드 수": threads,
    "커밋": infra.run_cmd(["git", "rev-parse", "--short", "HEAD"]),
}
print(json.dumps(result, ensure_ascii=False, indent=2))
output = ROOT / "load-tests/results/ai" / f"{NAME}.json"
output.parent.mkdir(parents=True, exist_ok=True)
output.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
