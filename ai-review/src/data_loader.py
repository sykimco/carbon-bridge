import pandas as pd

from src.config import INPUT_PATH, PROCESSED_DIR


SPLIT_NAMES = ("train", "validation", "test")


def load_data():

    return pd.read_json(
        INPUT_PATH,
        lines=True,
        dtype=False,
        convert_dates=False
    )


def split_files_exist(directory=PROCESSED_DIR):

    exists = [
        (directory / f"{name}.jsonl").is_file()
        for name in SPLIT_NAMES
    ]

    if any(exists) and not all(exists):
        raise FileNotFoundError(
            f"분할 데이터 파일 일부가 누락되었습니다: {directory}"
        )

    return all(exists)


def load_split_data(directory=PROCESSED_DIR):

    if not split_files_exist(directory):
        raise FileNotFoundError(
            f"분할 데이터가 존재하지 않습니다: {directory}"
        )

    datasets = []

    for name in SPLIT_NAMES:

        df = pd.read_json(
            directory / f"{name}.jsonl",
            lines=True,
            dtype=False,
            convert_dates=False
        )

        datasets.append(df)

    return tuple(datasets)