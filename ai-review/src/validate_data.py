import json
from pathlib import Path

from src.config import LABELS


REQUIRED_FIELDS = {
    "report_id",
    "sample_id",
    "scenario_id",
    "conversation_id",
    "reporter_id",
    "reported_id",
    "report_type",
    "report_reason",
    "messages",
    "label"
}

REPORT_TYPES = [
    label for label in LABELS
    if label != "NONE"
]

ID_FIELDS = (
    "report_id",
    "conversation_id",
    "reporter_id",
    "reported_id"
)


def read_jsonl(path):

    path = Path(path)
    records = []

    with path.open("r", encoding="utf-8-sig") as f:

        for line_number, line in enumerate(f, start=1):

            try:
                record = json.loads(line)

            except json.JSONDecodeError as e:
                raise ValueError(
                    f"{path.name} {line_number}번째 줄: "
                    f"잘못된 JSON 형식"
                ) from e

            records.append(record)

    return records


def validate_data(records, source="dataset"):

    if not records:
        raise ValueError(f"{source}: 데이터가 없습니다.")

    report_ids = set()
    sample_ids = set()

    conversations = {}

    for index, record in enumerate(records, start=1):

        prefix = f"[{source} / {index}번째 데이터]"

        # 1. JSON 객체 검사
        if not isinstance(record, dict):
            raise ValueError(
                f"{prefix} JSON 객체가 아닙니다."
            )

        # 2. 필수 필드 검사
        missing = REQUIRED_FIELDS - record.keys()

        if missing:
            raise ValueError(
                f"{prefix} 필수 필드 누락: {missing}"
            )

        # 3. 숫자형 ID 검사
        for field in ID_FIELDS:

            value = record[field]

            if type(value) is not int or value <= 0:
                raise ValueError(
                    f"{prefix} 잘못된 {field}: {value}"
                )

        # 4. 문자열 ID 검사
        for field in ("sample_id", "scenario_id"):

            value = record[field]

            if not isinstance(value, str) or not value.strip():
                raise ValueError(
                    f"{prefix} 잘못된 {field}"
                )

        report_id = record["report_id"]
        sample_id = record["sample_id"]
        scenario_id = record["scenario_id"]
        conversation_id = record["conversation_id"]

        reporter_id = record["reporter_id"]
        reported_id = record["reported_id"]

        # 5. ID 중복 검사
        if report_id in report_ids:
            raise ValueError(
                f"{prefix} report_id 중복: {report_id}"
            )

        if sample_id in sample_ids:
            raise ValueError(
                f"{prefix} sample_id 중복: {sample_id}"
            )

        report_ids.add(report_id)
        sample_ids.add(sample_id)

        # 6. 라벨 검사
        if record["label"] not in LABELS:
            raise ValueError(
                f"{prefix} 잘못된 label: {record['label']}"
            )

        if record["report_type"] not in REPORT_TYPES:
            raise ValueError(
                f"{prefix} 잘못된 report_type: "
                f"{record['report_type']}"
            )

        if not isinstance(record["report_reason"], str):
            raise ValueError(
                f"{prefix} 신고 사유가 문자열이 아닙니다."
            )

        # 7. 신고 대상 검사
        if reporter_id == reported_id:
            raise ValueError(
                f"{prefix} 신고자와 피신고자가 동일합니다."
            )

        # 8. 메시지 검사
        messages = record["messages"]

        if not isinstance(messages, list) or not messages:
            raise ValueError(
                f"{prefix} 메시지가 없거나 형식이 잘못됐습니다."
            )

        participants = {reporter_id, reported_id}
        reported_message_count = 0

        for message in messages:

            if not isinstance(message, dict):
                raise ValueError(
                    f"{prefix} 잘못된 메시지 객체"
                )

            if "sender" not in message or "content" not in message:
                raise ValueError(
                    f"{prefix} 메시지 필드 누락"
                )

            sender = message["sender"]
            content = message["content"]

            if type(sender) is not int or sender not in participants:
                raise ValueError(
                    f"{prefix} 잘못된 발언자: {sender}"
                )

            if not isinstance(content, str) or not content.strip():
                raise ValueError(
                    f"{prefix} 비어 있거나 잘못된 메시지"
                )

            if sender == reported_id:
                reported_message_count += 1

        if reported_message_count == 0:
            raise ValueError(
                f"{prefix} 피신고자 발언이 없습니다."
            )

        # 9. 동일 협의방 일관성 검사
        conversation_info = (
            scenario_id,
            participants,
            messages
        )

        if conversation_id in conversations:

            if conversations[conversation_id] != conversation_info:
                raise ValueError(
                    f"{prefix} 동일 협의방의 정보 불일치: "
                    f"{conversation_id}"
                )

        else:
            conversations[conversation_id] = conversation_info

    print(f"[검증 통과] {source}: {len(records)}개")

if __name__ == "__main__":
    
    import argparse

    parser = argparse.ArgumentParser()

    parser.add_argument(
        "files",
        nargs="+",
        type=Path
    )

    args = parser.parse_args()

    for path in args.files:

        records = read_jsonl(path)

        validate_data(
            records,
            source=path.name
        )