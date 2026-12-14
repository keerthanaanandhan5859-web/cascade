from __future__ import annotations

import json
from pathlib import Path
from typing import Any

DATA_FILE = Path(__file__).parent / "seed_city.json"


def load_city_data() -> dict[str, Any]:
    """Load the bundled demo network. The bundled links are illustrative, not utility records."""
    with DATA_FILE.open("r", encoding="utf-8") as file:
        return json.load(file)
