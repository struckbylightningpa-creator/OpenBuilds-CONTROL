import hashlib, pathlib, sys, wave

import numpy as np

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

SR = 44100
WORK = pathlib.Path('/home/hatch/workspace/openbuilds')
RAW = WORK / 'thunder-src' / 'craigsmith-486275.f32'
OUT = WORK / 'src' / 'sbl-thunder.wav'
AUDITION = WORK / 'sbl-thunder-audition-v316.wav'
STEPHAN_SHA = 'e8dbd75964854a80646b38d845ea460b825da70f7d1a55cdc1a19024a3b61fcf'
TARGET_PEAK = 0.7079          # -3.00 dBFS: headroom, no tearing
CLIP_SECONDS = 6.00           # the audition Dennis picked is 6.00 s;
                              # the splash intro lasts exactly this long

# v3.1.6 (Dennis, Dec 12 2026 19:09 EST): Dennis auditioned three
# real strikes and picked candidate 3 -- the "classic tearing
# crackle": "R30-30-Classic Thunder Clap" by craigsmith,
# Freesound #486275, CC0 (a vintage Hollywood effects-library
# clap: abrupt crack tearing into ~4 s of sustained crackle).
# It supersedes the v3.1.5 stephan recording, which Dennis
# called "kinda lame" (too much rain wash, not hard enough).
#
# FIDELITY NOTE (flagged plainly, per the build brief): the
# full-quality original WAV on Freesound is behind a login --
# https://freesound.org/people/craigsmith/sounds/486275/download/
# redirects to the login page for an unauthenticated fetch
# (verified Dec 12 2026). This ship file is therefore prepared
# from Freesound's own HQ preview stream of the same recording
# (cdn.freesound.org/previews/486/486275_2524442-hq.mp3,
# 48 kHz mono 128 kbps, decoded to 44.1 kHz float) -- the same
# source the audition Dennis picked was cut from.
#
# Trim: cross-correlation of the audition file against the
# decoded preview puts audition sample 0 at preview sample
# 24255 = 0.5500 s exactly, so the ship file takes the identical
# 6.00 s window Dennis heard and picked.
START = 24255                 # 0.5500 s into the preview

x = np.fromfile(RAW, dtype=np.float32).astype(np.float64)

n = int(CLIP_SECONDS * SR)
clip = x[START:START + n].copy()
if len(clip) != n:
    print('FAIL prep-thunder-v316: clip overruns the recording')
    sys.exit(1)

# --- fades (same treatment as v3.1.5) -----------------------------------------
fi = int(0.002 * SR)                    # 2 ms anti-click fade-in
clip[:fi] *= np.linspace(0.0, 1.0, fi)
fo = int(0.60 * SR)                     # 0.6 s raised-cosine fade-out
fade = 0.5 * (1.0 + np.cos(np.linspace(0.0, np.pi, fo)))
clip[-fo:] *= fade

# --- master with headroom ------------------------------------------------------
peak = float(np.max(np.abs(clip)))
gain = TARGET_PEAK / peak
clip *= gain
print('raw peak %.4f, gain %.3f, mastered peak %.4f (-3.00 dBFS)' % (peak, gain, float(np.max(np.abs(clip)))))

pcm = np.clip(np.round(clip * 32767.0), -32768, 32767).astype('<i2')

for dest in (OUT, AUDITION):
    with wave.open(str(dest), 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print('wrote', dest)

# --- verify what was written ----------------------------------------------------
data = OUT.read_bytes()
sha = hashlib.sha256(data).hexdigest()
samples = np.frombuffer(pcm.tobytes(), dtype='<i2').astype(np.float64) / 32768.0
dur = len(samples) / SR
pk = int(np.max(np.abs(pcm.astype(np.int64))))
pk_pos = int(np.argmax(np.abs(samples))) / SR
# Crack onset, the harness pairing method: first sample at half peak.
half = np.nonzero(np.abs(samples) >= 0.5 * (pk / 32768.0))[0]
crack_ms = int(round(half[0] / SR * 1000)) if len(half) else -1
first = samples[:int(0.25 * SR)]
body = samples[int(1.0 * SR):int(4.0 * SR)]            # the crackle body
body_rms = float(np.sqrt(np.mean(body ** 2)))
tail = samples[int(4.8 * SR):]                          # last 1.2 s (fade zone)
tail_rms = float(np.sqrt(np.mean(tail ** 2)))
pre = samples[int(4.0 * SR):int(5.4 * SR)]              # just before the fade
pre_rms = float(np.sqrt(np.mean(pre ** 2)))
print('file: %d bytes, sha256 %s' % (len(data), sha))
print('duration %.3f s, peak %d of 32767 (%.2f dBFS), peak at %.2f s' % (dur, pk, 20 * np.log10(pk / 32767.0), pk_pos))
print('crack onset (first sample at half peak): %d ms' % crack_ms)
print('first 0.25 s max %.4f (%.0f%% of peak)' % (float(np.max(np.abs(first))), 100 * float(np.max(np.abs(first))) / (pk / 32768.0)))
print('body 1-4 s RMS %.4f; 4.0-5.4 s RMS %.4f; last 1.2 s RMS %.4f' % (body_rms, pre_rms, tail_rms))
if sha == STEPHAN_SHA:
    print('FAIL prep-thunder-v316: output is still the v3.1.5 stephan recording')
    sys.exit(1)
print('PREP-THUNDER-V316-OK')
