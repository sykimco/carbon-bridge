import pandas as pd

from src.preprocess import INPUT_PATH


def load_data():
    return pd.read_json(INPUT_PATH, lines=True)