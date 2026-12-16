#!/usr/bin/env python3
"""Pre-render the C. Elegans explorer's narration clips via the local voxd daemon.

Outputs mp3 files to the blog's public/simulations/c-elegans/audio/ directory,
named to match the manifest keys used by voice.js:

  mem-<verdict>-<waitMin>   verdict in {good, mid, bad}, waitMin in {1, 30, 360, 1440}
  quiz-<score>              score in 0..10 (rank string is chosen by score)

NOTE: the spoken quiz text replaces the on-screen em-dashes with periods, and the
"strength remaining: N percent" clause from the memory verdict is intentionally
omitted (it varies continuously; the exact value is shown in the UI).
"""

import json
import os
import subprocess
import sys
import urllib.request

VOX_URL = "http://127.0.0.1:8690/synthesize"
PRESET = "narrator"

OUT_DIR = os.path.join(
    os.path.dirname(os.path.abspath(__file__)),
    "..", "public", "simulations", "c-elegans", "audio",
)

VERDICTS = {"good": "Remembered.", "mid": "Fading.", "bad": "Forgotten."}
WAITS = {1: "1 minute", 30: "30 minutes", 360: "6 hours", 1440: "24 hours"}


def rank_for(score: int) -> str:
    if score >= 10:
        return "Nobel-worthy. Brenner would be proud."
    if score >= 8:
        return "Senior postdoc of the worm world."
    if score >= 5:
        return "Competent L4 larva. Nearly there."
    if score >= 2:
        return "Newly hatched L1. Keep growing."
    return "Single cell. Development pending."


def clips():
    for verdict, word in VERDICTS.items():
        for wait_min, wait_text in WAITS.items():
            key = f"mem-{verdict}-{wait_min}"
            yield key, f"{word} Memory tested after {wait_text}."
    for score in range(0, 11):
        yield f"quiz-{score}", (
            f"Quiz complete. You scored {score} out of 10. {rank_for(score)}"
        )


def synthesize(key: str, text: str) -> None:
    payload = json.dumps({"text": text, "preset": PRESET}).encode()
    req = urllib.request.Request(
        VOX_URL, data=payload, headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req, timeout=60) as res:
        wav = res.read()
    if not wav.startswith(b"RIFF"):
        raise RuntimeError(f"{key}: response is not WAV ({len(wav)} bytes)")

    wav_path = f"{OUT_DIR}/{key}.tmp.wav"
    mp3_path = f"{OUT_DIR}/{key}.mp3"
    with open(wav_path, "wb") as f:
        f.write(wav)
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", wav_path,
         "-codec:a", "libmp3lame", "-b:a", "64k", mp3_path],
        check=True,
    )
    subprocess.run(["rm", wav_path], check=True)
    print(f"{key}.mp3  <-  {text}")


def main() -> int:
    import os
    os.makedirs(OUT_DIR, exist_ok=True)
    failures = []
    for key, text in clips():
        try:
            synthesize(key, text)
        except Exception as exc:  # noqa: BLE001 - report and continue
            failures.append((key, exc))
            print(f"FAILED {key}: {exc}", file=sys.stderr)
    if failures:
        print(f"\n{len(failures)} clip(s) failed", file=sys.stderr)
        return 1
    print("\nall clips generated")
    return 0


if __name__ == "__main__":
    sys.exit(main())
