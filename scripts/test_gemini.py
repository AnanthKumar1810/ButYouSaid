"""Run the real Worker locally with synthetic data. Never store a key in source."""
from getpass import getpass, GetPassWarning
import warnings
warnings.simplefilter("error", GetPassWarning)
from pathlib import Path
import os
import shutil
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
if not sys.stdin.isatty():
    sys.exit("Open an interactive terminal. No key was read.")
if not shutil.which("node"):
    sys.exit("Install Node.js 22 or 24 first.")
print("This test sends two synthetic storage-duration sentences to Google Gemini.")
print("It does not update your hosted site. Your project's API quota applies.")
key = getpass("Gemini API key (hidden, press Enter to submit): ").strip()
if not key:
    sys.exit("Cancelled. No request made.")
env = {**os.environ, "GEMINI_API_KEY": key}
status = subprocess.run(["node", "tests/live.mjs"], cwd=root, env=env, capture_output=True)
if status.returncode:
    sys.exit("Live test failed. Check key access, model availability, quota and connectivity. A failed comparison also fails this test.")
print("PASS. Gemini contributed two independently verified bounds missing from the baseline.")
if input("Send the five supplied sample cases to Gemini too? Five more requests [y/N] ").strip().lower() == 'y':
    result = subprocess.run(["node", "tests/case-audit.mjs", "--live"], cwd=root, env=env, capture_output=True, text=True)
    for line in result.stdout.splitlines():
        if line.startswith("C0"):
            print(line)
    if result.returncode:
        sys.exit("The five-case run stopped at a failed check or provider error. See the last passing case above.")
    print("The five cases matched the expected ranges. Zero model-backed rows means the parser supplied the result.")
