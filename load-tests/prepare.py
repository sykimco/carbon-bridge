import json
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "benchmarks"))

from core import infra
from seed.generate_data import _hash, generate_admin_companies

password = os.environ["LOAD_PASSWORD"]
config = json.loads((ROOT / "benchmarks/config/scenarios.json").read_text(encoding="utf-8"))
settings = infra.BenchSettings.load()

infra.start_db(settings)
with infra.experiment_lock(settings):
    infra.build_backend()              # 지금 코드로 이미지를 만든다
    infra.reset_database(settings)     # 실험 DB를 비우고 서버를 다시 켠다
    infra.wait_backend(settings)

    with infra.root_connection(settings, settings.db_name) as conn:
        generate_admin_companies(
            conn, 1000, config["defaults"]["seed"],
            config["scenarios"]["admin_companies"]["data"],
        )
        with conn.cursor() as cur:
            # 기업 계정으로 로그인할 수 있게 비밀번호를 바꾼다
            cur.execute("UPDATE users SET password_hash = %s WHERE role = 'COMPANY'", (_hash(password),))
            cur.execute("SELECT COUNT(*) FROM trade_posts WHERE deleted_at IS NULL")
            print("공개 매물 수:", cur.fetchone()[0])

print("준비 완료:", settings.backend_url)