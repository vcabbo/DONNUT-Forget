"""Generates the game's sound effects (original, synthesized) into assets/sounds/.

Run:  python3 scripts/make-sounds.py
"""
import os
import wave

import numpy as np

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "sounds")
rng = np.random.default_rng(7)


def t(sec):
    return np.arange(int(SR * sec)) / SR


def bandpass(x, lo, hi):
    """Crude FFT band-pass."""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    mask = np.clip((f - lo) / (lo * 0.3 + 1), 0, 1) * np.clip((hi - f) / (hi * 0.3 + 1), 0, 1)
    return np.fft.irfft(X * mask, len(x))


def save(name, x, gain=0.9):
    x = x / (np.max(np.abs(x)) + 1e-9) * gain
    fade = int(SR * 0.004)
    x[:fade] *= np.linspace(0, 1, fade)
    x[-fade:] *= np.linspace(1, 0, fade)
    data = (x * 32767).astype(np.int16)
    with wave.open(os.path.join(OUT, name), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())


def swish():
    # Ball through a net, nothing touched: a fast airy "shhhwip" with a soft net flutter.
    d = 0.55
    tt = t(d)
    n = rng.standard_normal(len(tt))
    body = bandpass(n, 2500, 9000)
    env = np.exp(-((tt - 0.12) ** 2) / (2 * 0.045 ** 2)) + 0.5 * np.exp(-((tt - 0.22) ** 2) / (2 * 0.07 ** 2))
    flutter = 1 + 0.35 * np.sin(2 * np.pi * 38 * tt) * np.exp(-tt * 6)
    low = bandpass(n, 400, 1400) * np.exp(-((tt - 0.16) ** 2) / (2 * 0.05 ** 2)) * 0.5
    save("swish.wav", body * env * flutter + low)


def rim():
    # Metal rim clang: inharmonic partials with different decays.
    d = 0.9
    tt = t(d)
    partials = [(612, 1.0, 5), (1430, 0.7, 7), (2190, 0.5, 9), (3315, 0.35, 12), (4870, 0.2, 16)]
    x = sum(a * np.sin(2 * np.pi * f * tt + rng.uniform(0, 6)) * np.exp(-k * tt) for f, a, k in partials)
    click = bandpass(rng.standard_normal(len(tt)), 2000, 8000) * np.exp(-tt * 120) * 0.6
    save("rim.wav", x + click, 0.8)


def crumple():
    # Paper crumpling: clusters of tiny crackles, three squeezes.
    d = 1.5
    tt = t(d)
    x = np.zeros(len(tt))
    for center in (0.15, 0.6, 1.05):
        for _ in range(260):
            s = int(SR * (center + rng.normal(0, 0.12)))
            if 0 <= s < len(x) - 400:
                L = rng.integers(40, 380)
                x[s:s + L] += rng.standard_normal(L) * np.exp(-np.arange(L) / (L / 4)) * rng.uniform(0.2, 1)
    x = bandpass(x, 900, 11000) + 0.15 * bandpass(rng.standard_normal(len(tt)), 300, 1500) * (np.sin(np.pi * tt / d) ** 2)
    save("crumple.wav", x, 0.75)


def pen():
    # Ballpoint scratch across paper.
    d = 0.28
    tt = t(d)
    n = rng.standard_normal(len(tt))
    grain = bandpass(n, 1800, 7000) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 55 * tt)))
    env = np.minimum(1, tt / 0.02) * np.exp(-np.maximum(0, tt - 0.18) * 30)
    save("pen.wav", grain * env, 0.55)


def pop():
    # Confetti popper + paper shower.
    d = 1.1
    tt = t(d)
    n = rng.standard_normal(len(tt))
    bang = bandpass(n, 150, 3000) * np.exp(-tt * 45)
    thump = np.sin(2 * np.pi * 90 * tt) * np.exp(-tt * 30)
    shower = bandpass(n, 3000, 10000) * np.exp(-((tt - 0.4) ** 2) / (2 * 0.2 ** 2)) * 0.25
    save("pop.wav", bang + 0.8 * thump + shower)


def thud():
    # Paper ball landing on the floor.
    d = 0.35
    tt = t(d)
    x = np.sin(2 * np.pi * 110 * tt) * np.exp(-tt * 25) + bandpass(rng.standard_normal(len(tt)), 300, 2500) * np.exp(-tt * 60) * 0.7
    save("thud.wav", x, 0.6)


def whoosh():
    # Throw.
    d = 0.4
    tt = t(d)
    n = rng.standard_normal(len(tt))
    x = bandpass(n, 500, 3500) * np.sin(np.pi * tt / d) ** 3
    save("whoosh.wav", x, 0.5)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for f in (swish, rim, crumple, pen, pop, thud, whoosh):
        f()
    print("sounds written to", os.path.abspath(OUT))
