#!/usr/bin/env python3
"""Scan tracked and staged files for accidental credentials, tokens, or oversized data files."""

from __future__ import annotations

import pathlib
import re
import subprocess
import sys

SECRET_PATTERNS = [
    (re.compile(r"gh[pousr]_[A-Za-z0-9_]{20,}"), "GitHub personal/OAuth token"),
    (re.compile(r"AKIA[0-9A-Z]{16}"), "AWS access key ID"),
    (re.compile(r"-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----"), "Private key block"),
    (re.compile(r"(?i)(FAOSTAT_API_TOKEN|FAOSTAT_API_KEY|FAOSTAT_PASSWORD|IPC_API_TOKEN)[ \t]*=[ \t]*['\"]?[^\s'\"]{6,}"), "Hardcoded API credential or password"),
    (re.compile(r"(?i)Authorization\s*:\s*Bearer\s+[A-Za-z0-9_\-\.]{16,}"), "Bearer token literal"),
]

MAX_TRACKED_FILE_BYTES = 15 * 1024 * 1024  # 15 MB safeguard


def get_candidate_files(root: pathlib.Path) -> list[pathlib.Path]:
    result = subprocess.run(
        ["git", "ls-files", "--cached", "--others", "--exclude-standard"],
        cwd=root,
        capture_output=True,
        text=True,
        check=True,
    )
    files: list[pathlib.Path] = []
    for line in result.stdout.splitlines():
        p = root / line.strip()
        if p.is_file():
            files.append(p)
    return files


def main() -> int:
    root = pathlib.Path(__file__).resolve().parents[1]
    findings: list[str] = []

    for path in get_candidate_files(root):
        rel = path.relative_to(root).as_posix()
        size = path.stat().st_size
        if size > MAX_TRACKED_FILE_BYTES:
            findings.append(f"[SIZE] {rel}: {size / (1024 * 1024):.2f} MB exceeds 15 MB limit")

        if path.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp", ".woff2", ".parquet", ".zip", ".ico", ".pdf"}:
            continue
        if rel == "scripts/check_secrets.py":
            continue

        try:
            text = path.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue

        for pattern, label in SECRET_PATTERNS:
            for match in pattern.finditer(text):
                line_no = text.count("\n", 0, match.start()) + 1
                findings.append(f"[SECRET] {rel}:{line_no} matched {label}")

    if findings:
        print("Secret/size scan FAILED:")
        for item in findings:
            print("  -", item)
        return 1

    print("Secret/size scan PASSED (no secrets or oversized tracked files found).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
