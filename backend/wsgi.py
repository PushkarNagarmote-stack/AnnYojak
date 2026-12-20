"""Production WSGI entry point for Gunicorn / Waitress.

Examples:
  Gunicorn (Linux/macOS): gunicorn wsgi:app --bind 0.0.0.0:5000 --workers 2
  Waitress (Windows):     waitress-serve --host=0.0.0.0 --port=5000 wsgi:app
"""

from __future__ import annotations

from app import create_app

app = create_app()
