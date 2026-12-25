#!/usr/bin/env python3
"""chillpaw sfx: 程序化生成 WAV（竞品 cat-cursor 的 sound.py 同路线，零音频素材）。"""
import math, os, struct, wave

SR = 22050
OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "sfx")

def write(name, fn, dur):
    n = int(SR * dur)
    frames = bytearray()
    for i in range(n):
        t = i / SR
        v = max(-1.0, min(1.0, fn(t)))
        frames += struct.pack("<h", int(v * 32767))
    with wave.open(os.path.join(OUT, name + ".wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(bytes(frames))
    print("wrote", name, dur, "s")

# tap: 软木鱼拍击 —— 低频 thump + 瞬态噪声
def tap(t):
    env = math.exp(-t * 55)
    return 0.55 * math.sin(2 * math.pi * 150 * t) * env + 0.12 * (math.sin(t * 917) * math.sin(t * 613)) * math.exp(-t * 90)

# wake: 哈欠 —— 先升后降的滑音 + 颤音
def wake(t):
    d = 0.55
    if t > d: return 0.0
    k = t / d
    f = 300 + 260 * math.sin(math.pi * k) + 10 * math.sin(2 * math.pi * 6 * t)
    env = math.sin(math.pi * k) ** 1.2 * 0.42
    ph = 2 * math.pi * (300 * t + 260 * d / math.pi * (1 - math.cos(math.pi * k)) / 1.0) if False else None
    return env * math.sin(2 * math.pi * f * t)

# dizzy: boing —— 弹簧音高坠 + 衰减
def dizzy(t):
    env = math.exp(-t * 4.5) * 0.5
    f = 110 + 320 * math.exp(-t * 7) * (1 if t < 0.18 else 0.3)
    return env * math.sin(2 * math.pi * f * t) + env * 0.3 * math.sin(2 * math.pi * f * 2 * t)

os.makedirs(OUT, exist_ok=True)
write("tap", tap, 0.09)
write("wake", wake, 0.6)
write("dizzy", dizzy, 0.7)