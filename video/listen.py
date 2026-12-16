"""What a listener's machine hears in the finished film, compared with the script, and how far the one alarm sound stays below
the voice. Needs ffmpeg and faster-whisper; heavy, so run it away from a shared machine.
    python3 video/listen.py        prints the result as JSON; ends with an error when a goal is missed"""
import difflib, json, os, re, subprocess, sys

import numpy as np
from faster_whisper import WhisperModel

V = os.path.dirname(os.path.abspath(__file__))
SAME = 0.95  # share of words heard as written
BELOW = 20  # LU between the voice and the alarm sound
NUMBERS = {"zero": "0", "ten thousand": "10000", "three": "3"}


def ffmpeg(*args):
    return subprocess.run(["ffmpeg", "-hide_banner", "-nostats", *args], capture_output=True, check=True)


def loudness(path):
    log = ffmpeg("-i", path, "-vn", "-af", "ebur128", "-f", "null", "-").stderr.decode()
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", log)[-1])


def words(text):
    text = re.sub(r"(?<=\d),(?=\d)", "", text.lower()).replace("'", "").replace("’", "")
    for word, digits in NUMBERS.items():
        text = re.sub(rf"\b{word}\b", digits, text)
    return re.findall(r"[a-z0-9]+", text)


script = " ".join(line["sari"] for line in json.load(open(os.path.join(V, "skrip.json")))["baris"])
made = json.load(open(os.path.join(V, "JANA.json")))
film = os.path.join(V, "demo.mp4")
pcm = ffmpeg("-i", film, "-f", "s16le", "-ac", "1", "-ar", "16000", "-").stdout
model = WhisperModel(os.environ.get("LISTEN_MODEL", "large-v3"), device="cpu", compute_type="int8", cpu_threads=os.cpu_count())
heard = " ".join(s.text.strip() for s in model.transcribe(np.frombuffer(pcm, np.int16).astype(np.float32) / 32768, language="en", beam_size=5)[0])
a, b = words(script), words(heard)
match = difflib.SequenceMatcher(None, a, b, False)
# The film is the mix moved by one fixed gain, so the alarm sound in it is the file moved by the same gain.
voice = loudness(film)
alarm = loudness(os.path.join(V, "assets", "whisper.wav")) + made["ukur"]["lufs"] - made["sebelum"]["lufs"]
result = {"film": made["sha256_mp4"], "heard": heard, "wordsSame": round(match.ratio(), 4),
          "different": [[" ".join(a[i:j]), " ".join(b[k:l])] for op, i, j, k, l in match.get_opcodes() if op != "equal"],
          "voiceLufs": voice, "alarmLufs": round(alarm, 1), "alarmBelowVoice": round(voice - alarm, 1)}
print(json.dumps(result, ensure_ascii=False, indent=1))
sys.exit(result["wordsSame"] < SAME or result["alarmBelowVoice"] < BELOW)
