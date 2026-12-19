#!/usr/bin/env bash
set -euo pipefail
# GitHub-hosted Ubuntu has Chrome. Keep Python dependencies outside the checkout.
python3 -m venv "$RUNNER_TEMP/tusj-browser"
source "$RUNNER_TEMP/tusj-browser/bin/activate"
python -m pip install --quiet playwright==1.56.0
export CHROMIUM="$(command -v google-chrome)"
python scripts/review.py
