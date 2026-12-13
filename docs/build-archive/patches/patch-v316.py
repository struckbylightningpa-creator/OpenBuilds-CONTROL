import hashlib, pathlib, shutil, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
src = root / 'src'

def copy(a, b):
    shutil.copyfile(a, b)
    print('copied', a, '->', b)

# v3.1.6 (Dec 12 2026) -- TWO changes, one relaunch for Dennis:
#
# 1. URGENT LIVE BUG FIX. Dennis tested the Slab Flattening
#    wizard at the machine (19:08 EST): CONTROL connected on
#    COM3, main-window jogging fine, but the wizard's own jog
#    pad answered "not connected to machine" on every press.
#    Root cause: surfMeasureConnected() in the wizard demanded
#    laststatus.comms.connectionStatus == 3. The server's enum
#    (index.js) is 0 = not connected, 1 = opening, 2 = CONNECTED,
#    3 = PLAYING, 4 = paused, 5 = alarm, 6 = firmware upgrade --
#    so connected-and-idle (2) failed the check, and the only
#    state that passed (3, a job playing) was then blocked by
#    the job lockout: the wizard pad could never move the
#    carriage, in any state. Every gated path shared the one
#    helper -- Cup Setup jog / Set Zero / Move, slab jog /
#    Set Z zero / Capture -- so the whole class is fixed by
#    fixing the helper: the wizard now applies the main
#    window's own rule (ui.js setJogPanel disables the jog
#    buttons only at 0): connected is connectionStatus > 0,
#    read from the same broadcast object (laststatus). The
#    job-running lockout (surfJobRunning, runStatus-based) is
#    untouched and keeps its own distinct message.
#
# 2. THUNDER SWAP (Dennis's pick, 19:09 EST). Dennis auditioned
#    three real strikes and picked candidate 3, the "classic
#    tearing crackle" -- "R30-30-Classic Thunder Clap" by
#    craigsmith, Freesound #486275, CC0. The new
#    src/sbl-thunder.wav (made by prep-thunder-v316.py from
#    Freesound's HQ preview -- the original WAV download is
#    login-gated; flagged in the credits file) is 6.00 s with
#    its crack at 270 ms, so SBL_THUNDER_INTRO_MS = 6000 and
#    SBL_THUNDER_CRACK_MS = 270 (Dennis's standing rules: the
#    splash lasts as long as the thunder; the flash fires at
#    the crack). It supersedes the v3.1.5 stephan recording
#    ("kinda lame" -- too much rain wash).
#
# New sources: surfacing-v21.js / main-v23.js /
# app-index-v39.html / package-v3.1.6.json. index-v29 unchanged.
copy(src/'surfacing-v20.js', src/'surfacing-v21.js')
copy(src/'main-v22.js', src/'main-v23.js')
copy(root/'app-index-v38.html', root/'app-index-v39.html')
copy(src/'package-v3.1.5.json', src/'package-v3.1.6.json')

def patch(path, subs):
    text = path.read_text(encoding='utf-8')
    for old, new, count in subs:
        n = text.count(old)
        if n != count:
            print(f'FAIL {path.name}: expected {count} occurrence(s) of {old[:70]!r}, found {n}')
            sys.exit(1)
        text = text.replace(old, new)
    path.write_text(text, encoding='utf-8')
    print('patched', path.name)

# =====================================================================
# surfacing-v21.js -- THE FIX: one connection truth, the main
# window's own rule.
# =====================================================================

patch(src/'surfacing-v21.js', [
    ('''function surfMeasureConnected() {
  var st = surfStatus();
  return !!(st && st.comms && st.comms.connectionStatus == 3);
}''',
     '''function surfMeasureConnected() {
  // SBL FIX (v3.1.6, Dec 12 2026): the main window's own rule
  // (ui.js setJogPanel) disables its jog buttons ONLY at
  // connectionStatus 0 -- "not connected". The server enum
  // (index.js) is 0 = not connected, 1 = opening, 2 = connected,
  // 3 = playing, 4 = paused, 5 = alarm, 6 = firmware upgrade.
  // The old wizard check demanded == 3 -- PLAYING -- so at the
  // machine, connected and idle (2), every wizard jog, zero and
  // capture claimed "not connected"; and in the one state that
  // passed (3) the job lockout blocked the jog anyway. The
  // wizard pad could never move the carriage. Dennis hit this
  // live testing the slab wizard (Dec 12 2026, 19:08) while
  // main-window jogging worked fine. Now the wizard reads the
  // SAME broadcast state (laststatus, via surfStatus) the SAME
  // way the main window does: connected is anything but 0.
  // Whether a job is running is a separate question --
  // surfJobRunning() -- with its own message, unchanged.
  var st = surfStatus();
  return !!(st && st.comms && st.comms.connectionStatus > 0);
}''', 1),
])

# =====================================================================
# main-v23.js -- build label + the thunder pairing for Dennis's pick
# =====================================================================

patch(src/'main-v23.js', [
    # 1. Build label.
    ('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.5";',
     'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.6";', 1),
    # 2. v3.1.6 note appended to the thunder comment block.
    ('  // so sight and sound land together.',
     '''  // so sight and sound land together.
  // SBL (main-v23, v3.1.6, Dec 12 2026): the recording is now
  // Dennis's own pick from three auditions -- candidate 3, the
  // "classic tearing crackle" ("R30-30-Classic Thunder Clap"
  // by craigsmith, Freesound #486275, CC0; see
  // src/sbl-thunder-credits.txt). The v3.1.5 stephan recording
  // was "kinda lame" -- too much rain wash, not hard enough.
  // The new clip is 6.00 s, so the splash lasts 6.00 s, and
  // its crack lands 270 ms in, so the flash fires at 270 ms.
  // (Prepared from Freesound's HQ preview stream: the
  // original WAV download is login-gated.)''', 1),
    # 3. Intro length: the new clip is 6.00 s.
    ('  var SBL_THUNDER_INTRO_MS = 5000;',
     '  var SBL_THUNDER_INTRO_MS = 6000;', 1),
    # 4. Crack onset: 270 ms on the shipped file.
    ('''  // Measured crack onset of the shipped sbl-thunder.wav: the
  // first sample reaching half the strike's peak lands 43 ms
  // in (the strike's leading edge; its first crack peak, 86%
  // of the full strike, is at 75 ms). The flash fires there.
  var SBL_THUNDER_CRACK_MS = 43;''',
     '''  // Measured crack onset of the shipped sbl-thunder.wav: the
  // first sample reaching half the strike's peak lands 270 ms
  // in -- the abrupt crack of the vintage clap Dennis picked,
  // tearing into seconds of crackle behind it. The flash
  // fires there.
  var SBL_THUNDER_CRACK_MS = 270;''', 1),
])

# =====================================================================
# app-index-v39.html -- stamps only (overlay markup unchanged)
# =====================================================================

patch(root/'app-index-v39.html', [
    ('      <!-- SBL (app-index-v38, v3.1.5, Dec 12 2026): the lightning\n           flash overlay. main-v22 fires it at the exact moment',
     '      <!-- SBL (app-index-v39, v3.1.6, Dec 12 2026): the lightning\n           flash overlay. main-v23 fires it at the exact moment', 1),
    ('title="Struck By Lightning build v3.1.5 - based on OpenBuilds CONTROL v1.0.390"',
     'title="Struck By Lightning build v3.1.6 - based on OpenBuilds CONTROL v1.0.390"', 1),
    ('<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.5</span>',
     '<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.6</span>', 1),
])

# =====================================================================
# package-v3.1.6.json -- version stamp
# =====================================================================

patch(src/'package-v3.1.6.json', [
    ('  "version": "3.1.5",', '  "version": "3.1.6",', 1),
])

for f in ('surfacing-v21.js', 'main-v23.js', 'package-v3.1.6.json'):
    data = (src/f).read_bytes()
    print(f, len(data), hashlib.sha256(data).hexdigest())
data = (root/'app-index-v39.html').read_bytes()
print('app-index-v39.html', len(data), hashlib.sha256(data).hexdigest())
data = (src/'sbl-thunder.wav').read_bytes()
print('sbl-thunder.wav', len(data), hashlib.sha256(data).hexdigest())
print('PATCH-V316-OK')
