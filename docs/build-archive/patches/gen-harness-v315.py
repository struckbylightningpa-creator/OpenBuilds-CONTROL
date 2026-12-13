import pathlib, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
h = (root/'harness-v3.1.4.js').read_text(encoding='utf-8')

def rep(old, new, count=1):
    global h
    n = h.count(old)
    if n != count:
        print(f'FAIL gen-harness-v315: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    h = h.replace(old, new)

# Retarget the sources for v3.1.5: main-v20 -> main-v21,
# app-index-v36 -> app-index-v37, package-v3.1.4 ->
# package-v3.1.5. surfacing-v20 and index-v29 are unchanged.
rep("section('AA. v3.1: mini DRO progress + units mirror + minimize popup (index-v29 / minidro-v4 / jog-v3 / app-index-v36)')",
    "section('AA. v3.1: mini DRO progress + units mirror + minimize popup (index-v29 / minidro-v4 / jog-v3 / app-index-v37)')")
rep("'main window: app-index-v36 carries the same two emits -- one shared pause/resume path'",
    "'main window: app-index-v37 carries the same two emits -- one shared pause/resume path'")
rep("section('AD. v3.1.1: Buy Me a Coffee button (app-index-v36 / index-v29)')",
    "section('AD. v3.1.1: Buy Me a Coffee button (app-index-v37 / index-v29)')")
rep("section('AE. v3.1.1: Feedback button (app-index-v36 / index-v29)')",
    "section('AE. v3.1.1: Feedback button (app-index-v37 / index-v29)')")
rep("section('AG. v3.1.1: OpenBuilds auto-updater plumbing removed (index-v29 / app-index-v36)')",
    "section('AG. v3.1.1: OpenBuilds auto-updater plumbing removed (index-v29 / app-index-v37)')")
rep("section('AI. v3.1.1: Visit SBL Designs button restored, repointed (app-index-v36 / index-v29)')",
    "section('AI. v3.1.1: Visit SBL Designs button restored, repointed (app-index-v37 / index-v29)')")

# Section AJ: the thunder checks move to the real recording.
rep("section('AJ. v3.1.2: lightning crack on the splash intro (main-v20 / index-v29 / sbl-thunder.wav)')",
    "section('AJ. v3.1.2 + v3.1.5: thunder on the splash intro (main-v21 / index-v29 / sbl-thunder.wav)')")
rep("'thunder: main-v20 loads the asset for the splash'",
    "'thunder: main-v21 loads the asset for the splash'")
rep("ok(thunderRate === 44100 && thunderDur >= 1.0 && thunderDur <= 4.0, 'thunder: 44.1 kHz, strike-length duration (' + thunderDur.toFixed(2) + ' s)');",
    "ok(thunderRate === 44100 && thunderDur >= 4.0 && thunderDur <= 5.5, 'thunder: 44.1 kHz, full crack-and-roll duration (' + thunderDur.toFixed(2) + ' s)');")
rep("ok(thunderPeak >= 31000 && thunderPeak <= 32767, 'thunder: mastered HOT (peak ' + thunderPeak + ' of 32767 -- hit it hard, no clipping)');",
    "ok(thunderPeak >= 20000 && thunderPeak <= 26000, 'thunder: mastered with HEADROOM (peak ' + thunderPeak + ' of 32767, about -3 dB -- punchy, no tearing)');")

# Section Y becomes the v3.1.5 stamp section.
rep("section('Y. v3.1.4 stamps — no stale labels')",
    "section('Y. v3.1.5 stamps — no stale labels')")
rep("'src', 'package-v3.1.4.json'", "'src', 'package-v3.1.5.json'")
rep("'src', 'main-v20.js'", "'src', 'main-v21.js'")
rep("'app-index-v36.html'", "'app-index-v37.html'")
rep("ok(pkg31.version === '3.1.4', 'package-v3.1.4.json reports version 3.1.4');",
    "ok(pkg31.version === '3.1.5', 'package-v3.1.5.json reports version 3.1.5');")
rep("""ok(main15.indexOf('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.4";') >= 0, 'main-v20 window label stamped v3.1.4');""",
    """ok(main15.indexOf('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.5";') >= 0, 'main-v21 window label stamped v3.1.5');""")
rep("ok(html30.indexOf('Struck By Lightning v3.1.4') >= 0 && html30.indexOf('build v3.1.4') >= 0, 'app-index-v36 header/title stamped v3.1.4');",
    "ok(html30.indexOf('Struck By Lightning v3.1.5') >= 0 && html30.indexOf('build v3.1.5') >= 0, 'app-index-v37 header/title stamped v3.1.5');")
rep("ok(html30.indexOf('Struck By Lightning v3.1.3') < 0 && html30.indexOf('build v3.1.3') < 0 && main15.indexOf('Struck By Lightning v3.1.3') < 0, 'no stale v3.1.3 user-visible labels (the v2.0.3 lesson)');",
    "ok(html30.indexOf('Struck By Lightning v3.1.4') < 0 && html30.indexOf('build v3.1.4') < 0 && main15.indexOf('Struck By Lightning v3.1.4') < 0, 'no stale v3.1.4 user-visible labels (the v2.0.3 lesson)');")

section_am = r'''
// ---------------------------------------------------------------- AM
section('AM. v3.1.5: a REAL thunder recording, and the splash lasts as long as the thunder (main-v21 / sbl-thunder.wav)');
const crypto315 = require('crypto');
const thunderSha315 = crypto315.createHash('sha256').update(thunderBuf).digest('hex');
ok(thunderSha315 !== '40da4e6622e4e287cb0df594706f87982c85bc36ce8476d139ef669b998c475d' && thunderBuf.length !== 211724, 'thunder v3.1.5: the shipped WAV is NOT the rejected synthesized strike (hash and size both differ from the gen-thunder.py file)');
ok(main15.indexOf('SBL_THUNDER_INTRO_MS') >= 0 && main15.indexOf('splashThunder.duration') >= 0 && main15.indexOf('loadedmetadata') >= 0, 'splash v3.1.5: the intro length comes from the thunder itself (the Audio duration, read on loadedmetadata), not a fixed hold');
ok(main15.indexOf('splashThunderTimer = setTimeout(dismissSplash, holdMs);') >= 0 && main15.indexOf('armThunderDismiss') >= 0, 'splash v3.1.5: a thunder timer drives the splash dismissal');
const introMatch315 = main15.match(/var SBL_THUNDER_INTRO_MS = (\d+);/);
ok(!!introMatch315 && Math.abs(parseInt(introMatch315[1], 10) - thunderDur * 1000) <= 250, 'splash v3.1.5 PAIRING: the intro constant (' + (introMatch315 ? introMatch315[1] : '?') + ' ms) equals the shipped thunder length (' + (thunderDur * 1000).toFixed(0) + ' ms) within 250 ms -- the intro lasts as long as the thunder');
// The rumble body: the last second of the file must still carry
// real low-frequency weight -- the exact thing the 1-second
// snare-drum synth lacked. Measured on the tail samples: raw
// RMS, and RMS after a 32-sample moving average (a crude
// low-pass; a genuine rumble keeps almost all of its body).
const tail315 = [];
for (let ti = 44 + Math.floor(thunderData * 0.8); ti + 1 < thunderBuf.length; ti += 2) { tail315.push(thunderBuf.readInt16LE(ti)); }
let tailSq315 = 0;
for (let ti = 0; ti < tail315.length; ti++) { tailSq315 += tail315[ti] * tail315[ti]; }
const tailRms315 = Math.sqrt(tailSq315 / tail315.length);
let run315 = 0, maSq315 = 0;
for (let ti = 0; ti < tail315.length; ti++) {
  run315 += tail315[ti];
  if (ti >= 32) { run315 -= tail315[ti - 32]; }
  const ma = run315 / Math.min(ti + 1, 32);
  maSq315 += ma * ma;
}
const tailSmooth315 = Math.sqrt(maSq315 / tail315.length);
ok(tailRms315 >= 1200 && tailSmooth315 >= 0.7 * tailRms315, 'thunder v3.1.5: the last second still ROLLS (tail RMS ' + tailRms315.toFixed(0) + ', low-frequency body ' + (100 * tailSmooth315 / tailRms315).toFixed(0) + '% of it -- a real rumble, not a 1 s snap)');
let peakIdx315 = 0, peakVal315 = 0;
for (let ti = 44; ti + 1 < thunderBuf.length; ti += 2) { const tv = Math.abs(thunderBuf.readInt16LE(ti)); if (tv > peakVal315) { peakVal315 = tv; peakIdx315 = (ti - 44) / 2; } }
let early315 = 0;
for (let ti = 0; ti < 11025; ti++) { const tv = Math.abs(thunderBuf.readInt16LE(44 + ti * 2)); if (tv > early315) { early315 = tv; } }
ok(early315 >= 0.5 * thunderPeak && peakIdx315 <= 0.4 * 44100 * thunderDur, 'thunder v3.1.5: the crack lands up front (first 0.25 s reaches ' + (100 * early315 / thunderPeak).toFixed(0) + '% of peak; main peak at ' + (peakIdx315 / 44100).toFixed(2) + ' s)');

'''

rep("setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),",
    section_am + "setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),")

(root/'harness-v3.1.5.js').write_text(h, encoding='utf-8')
print('GEN-HARNESS-V315-OK')
