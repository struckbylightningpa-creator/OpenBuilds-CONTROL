import hashlib, pathlib, sys, wave

import numpy as np

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

SR = 44100
WORK = pathlib.Path('/home/hatch/workspace/openbuilds')
RAW = WORK / 'thunder-src' / 'storm-mono.f32'
OUT = WORK / 'src' / 'sbl-thunder.wav'
AUDITION = WORK / 'sbl-thunder-audition-v315.wav'
SYNTH_SHA = '40da4e6622e4e287cb0df594706f87982c85bc36ce8476d139ef669b998c475d'
TARGET_PEAK = 0.7079          # -3.00 dBFS: headroom, no tearing
CLIP_SECONDS = 5.00           # Dennis: a ~5 s crack-and-roll; the
                              # splash intro lasts exactly this long

x = np.fromfile(RAW, dtype=np.float32).astype(np.float64)

# --- find the strike onset near 159.7 s -------------------------------------
# The zoom analysis (50 ms windows) shows rain-level ambient
# (~0.03 RMS) until 159.65 s, then the strike lands at 159.70 s
# (window RMS 0.19, peaks building 0.84 / 0.85 / 0.925 - the
# loudest event in the whole 4:14 recording, with the strongest
# sustained low-frequency rumble after it).
lo = int(159.40 * SR)
hi = int(159.90 * SR)
seg = np.abs(x[lo:hi])
hits = np.nonzero(seg >= 0.25)[0]
if len(hits) == 0:
    print('FAIL prep-thunder: no onset found in the expected window')
    sys.exit(1)
onset = lo + int(hits[0])
print('onset at %.3f s' % (onset / SR))

start = onset - int(0.03 * SR)          # a breath before the crack
n = int(CLIP_SECONDS * SR)
clip = x[start:start + n].copy()
if len(clip) != n:
    print('FAIL prep-thunder: clip overruns the recording')
    sys.exit(1)

# --- fades -------------------------------------------------------------------
fi = int(0.002 * SR)                    # 2 ms anti-click fade-in
clip[:fi] *= np.linspace(0.0, 1.0, fi)
fo = int(0.60 * SR)                     # 0.6 s raised-cosine fade-out
fade = 0.5 * (1.0 + np.cos(np.linspace(0.0, np.pi, fo)))
clip[-fo:] *= fade

# --- master with headroom -----------------------------------------------------
peak = float(np.max(np.abs(clip)))
gain = TARGET_PEAK / peak
clip *= gain
print('raw peak %.3f, gain %.3f, mastered peak %.4f (-3.00 dBFS)' % (peak, gain, float(np.max(np.abs(clip)))))

pcm = np.clip(np.round(clip * 32767.0), -32768, 32767).astype('<i2')

for dest in (OUT, AUDITION):
    with wave.open(str(dest), 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print('wrote', dest)

# --- verify what was written ---------------------------------------------------
data = OUT.read_bytes()
sha = hashlib.sha256(data).hexdigest()
samples = np.frombuffer(pcm.tobytes(), dtype='<i2').astype(np.float64) / 32768.0
dur = len(samples) / SR
pk = int(np.max(np.abs(pcm.astype(np.int64))))
pk_pos = int(np.argmax(np.abs(samples))) / SR
tail = samples[int(4.0 * SR):]                       # last 1.0 s
tail_rms = float(np.sqrt(np.mean(tail ** 2)))
X = np.fft.rfft(tail)
freqs = np.fft.rfftfreq(len(tail), 1 / SR)
Xlf = X.copy()
Xlf[(freqs < 20) | (freqs >= 250)] = 0
tail_lf_rms = float(np.sqrt(np.mean(np.fft.irfft(Xlf, len(tail)) ** 2)))
first = samples[:int(0.25 * SR)]
print('file: %d bytes, sha256 %s' % (len(data), sha))
print('duration %.3f s, peak %d of 32767 (%.2f dBFS), peak at %.2f s' % (dur, pk, 20 * np.log10(pk / 32767.0), pk_pos))
print('first 0.25 s max %.4f (%.0f%% of peak)' % (float(np.max(np.abs(first))), 100 * float(np.max(np.abs(first))) / (pk / 32768.0)))
print('last 1 s RMS %.4f, LF(20-250 Hz) RMS %.4f (%.0f%% of tail RMS)' % (tail_rms, tail_lf_rms, 100 * tail_lf_rms / tail_rms))
if sha == SYNTH_SHA:
    print('FAIL prep-thunder: output is still the synthesized file')
    sys.exit(1)
print('PREP-THUNDER-V315-OK')
