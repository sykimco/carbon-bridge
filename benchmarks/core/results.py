"""결과 파일 저장.

JSON, CSV, TXT 내용을 메모리에 모았다가 한 번에 쓴다.
쓰기 전에 DB 비밀번호, 관리자 비밀번호, 세션 쿠키, CSRF 토큰이 들어 있는지 검사하고,
들어 있으면 저장을 거부한다.
"""
from __future__ import annotations

import csv
import io
import json
from pathlib import Path


class SecretGuard:
    """저장하면 안 되는 값 목록. 결과 텍스트에 하나라도 있으면 예외를 낸다."""
    def __init__(self, secrets: list[str]):
        self.secrets = [s for s in secrets if s and len(s) >= 6]

    def add(self, value: str | None) -> None:
        if value and len(value) >= 6:
            self.secrets.append(value)

    def check(self, text: str, name: str) -> None:
        for secret in self.secrets:
            if secret in text:
                raise RuntimeError(f"refusing to write {name}: it contains a credential")


class ResultWriter:
    """실행 결과 폴더에 파일을 쓴다. flush() 전까지는 실제로 쓰지 않는다."""
    def __init__(self, run_dir: Path, guard: SecretGuard):
        self.run_dir = run_dir
        self.guard = guard
        self.pending: dict[Path, str] = {}

    def text(self, relative: str, content: str) -> None:
        self.guard.check(content, relative)
        self.pending[self.run_dir / relative] = content

    def json(self, relative: str, data) -> None:
        self.text(relative, json.dumps(data, ensure_ascii=False, indent=2, default=str) + "\n")

    def csv(self, relative: str, header: list[str], rows: list[list]) -> None:
        buffer = io.StringIO()
        writer = csv.writer(buffer, lineterminator="\n")
        writer.writerow(header)
        writer.writerows(rows)
        self.text(relative, buffer.getvalue())

    def flush(self) -> None:
        for path, content in self.pending.items():
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(content, encoding="utf-8", newline="")
        self.pending.clear()
