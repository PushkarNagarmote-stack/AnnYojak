from __future__ import annotations

import argparse
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app import create_app
from app.db import get_db
from seed.seed_data import seed_database


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed fictional Pune demo data for AnnYojak.")
    parser.add_argument(
        "--reset",
        action="store_true",
        help="Remove existing demo records (is_demo=True) before re-seeding.",
    )
    parser.add_argument(
        "--demo-24h",
        action="store_true",
        help=(
            "Keep active, pickup-ready demo NGOs open 00:00-23:59 for late-night "
            "presentations without weakening matching rules."
        ),
    )
    args = parser.parse_args()

    app = create_app()
    with app.app_context():
        db = get_db()
        counts = seed_database(
            db,
            demo_mode=bool(app.config.get("DEMO_MODE", False)),
            reset_demo=args.reset,
            demo_24h=args.demo_24h,
        )
        print("AnnYojak demo seed complete" + (" (demo-24h):" if args.demo_24h else ":"))
        for key, value in counts.items():
            print(f"  - {key}: {value}")


if __name__ == "__main__":
    main()
