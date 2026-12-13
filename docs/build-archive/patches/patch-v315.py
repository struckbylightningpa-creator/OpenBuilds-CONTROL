import hashlib, pathlib, shutil, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
src = root / 'src'

def copy(a, b):
    shutil.copyfile(a, b)
    print('copied', a, '->', b)

# v3.1.5 (Dennis, Dec 12 2026 18:47-18:50 EST): the v3.1.2
# synthesized splash strike is REPLACED with a REAL thunder
# recording. Dennis heard the synth live and rejected it: "the
# intro sounded horrible... like a snare drum for 1 second" --
# all crack, no rolling body. His pick: "Replace it with a real
# thunder recording." The new asset (src/sbl-thunder.wav, made
# by prep-thunder-v315.py) is a close strike + rolling rumble
# cut from a PUBLIC DOMAIN recording (stephan via PDSounds /
# Wikimedia Commons; see src/sbl-thunder-credits.txt): 5.00 s,
# 44.1 kHz mono, mastered with headroom (peak -3.00 dB, not the
# synth's 0.99 hot master).
#
# Dennis's second ruling in the same minutes (18:50): THE
# SPLASH INTRO LASTS AS LONG AS THE THUNDER -- "if thunder
# duration is 5 seconds, splash intro is 5 seconds." main-v21
# therefore schedules the splash dismissal from the sound's own
# length (SBL_THUNDER_INTRO_MS, refined from the Audio element's
# duration on loadedmetadata), superseding the 2100 ms static
# fallback and the video 'ended' + 2 s hold, so the splash never
# cuts the sound off and never lingers past it. Playback wiring
# is otherwise exactly v3.1.2: same filename, one-shot,
# failure-guarded, volume 1.0.
#
# New sources: main-v21.js / app-index-v37.html /
# package-v3.1.5.json. surfacing-v20 and index-v29 unchanged.
copy(src/'main-v20.js', src/'main-v21.js')
copy(root/'app-index-v36.html', root/'app-index-v37.html')
copy(src/'package-v3.1.4.json', src/'package-v3.1.5.json')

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
# main-v21.js -- build label + the thunder/splash pairing
# =====================================================================

patch(src/'main-v21.js', [
    # 1. Build label.
    ('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.4";',
     'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.5";', 1),
    # 2. The splash-timing comment gains the v3.1.5 rule.
    ('  // (100 ms fade-in, 2000 ms hold, 500 ms fade-out at 2100 ms).',
     '''  // (100 ms fade-in, 2000 ms hold, 500 ms fade-out at 2100 ms).
  // SBL (main-v21, v3.1.5, Dec 12 2026): the intro lasts as long
  // as the thunder (Dennis's rule) -- see the thunder block
  // below. Whenever the sound is present, the thunder-driven
  // dismissal supersedes both the video's 'ended' hold and the
  // 2100 ms static fallback.''', 1),
    # 3. The thunder comment block: synth -> real recording.
    ('''  // SBL (main-v18, v3.1.2, Dec 12 2026): lightning crack on the
  // splash intro -- Dennis's order, and his volume ruling is
  // "hit it hard". The strike is synthesized (gen-thunder.py;
  // no licensed audio) and mastered hot. It plays ONCE, as the
  // splash appears: the jog window is created with
  // autoplayPolicy 'no-user-gesture-required' (index-v29), so no
  // click is needed. Playback is fire-and-forget end to end --
  // the Audio construction, the play() promise, and the
  // dismiss-time pause below are each guarded, so a missing
  // audio device or a blocked play can never delay or block
  // the splash dismissal or app startup.''',
     '''  // SBL (main-v18, v3.1.2, Dec 12 2026): lightning crack on the
  // splash intro -- Dennis's order, and his volume ruling is
  // "hit it hard". It plays ONCE, as the splash appears: the jog
  // window is created with autoplayPolicy
  // 'no-user-gesture-required' (index-v29), so no click is
  // needed. Playback is fire-and-forget end to end -- the Audio
  // construction, the play() promise, and the dismiss-time pause
  // below are each guarded, so a missing audio device or a
  // blocked play can never delay or block the splash dismissal
  // or app startup.
  // SBL (main-v21, v3.1.5, Dec 12 2026): the sound is now a REAL
  // recording -- a close strike with a rolling rumble, public
  // domain (stephan via PDSounds / Wikimedia Commons; see
  // src/sbl-thunder-credits.txt) -- replacing the synthesized
  // strike (gen-thunder.py, retired) that Dennis rejected as
  // "a snare drum for 1 second". It is mastered with headroom
  // (peak -3 dB), not hot. And per Dennis's rule the SPLASH
  // INTRO LASTS AS LONG AS THE THUNDER: the dismissal is
  // scheduled from the file's own length (SBL_THUNDER_INTRO_MS,
  // refined from the Audio element's duration when its metadata
  // lands), so the splash never cuts the sound off and never
  // lingers past it.''', 1),
    # 4. Thunder state: the dismissal timer + the measured length
    #    of the shipped file.
    ('''  var splashThunder = null;
  var splashThunderPlayed = false;''',
     '''  var splashThunder = null;
  var splashThunderPlayed = false;
  var splashThunderTimer = null;
  // Measured length of the shipped sbl-thunder.wav. The
  // loadedmetadata refinement in armThunderDismiss replaces it
  // with the Audio element's own duration when that lands.
  var SBL_THUNDER_INTRO_MS = 5000;''', 1),
    # 5. The thunder-driven dismissal, armed right after playback
    #    starts.
    ('''  playSplashThunder();

  function dismissSplash() {''',
     '''  playSplashThunder();

  function armThunderDismiss() {
    // Dennis's rule (v3.1.5): the splash intro lasts as long as
    // the thunder. Schedule the dismissal from the sound's own
    // length -- the Audio element's duration when its metadata
    // has landed, otherwise the measured length of the shipped
    // file. The thunder timer supersedes the 2100 ms static
    // fallback, which would cut a 5 s strike off mid-roll; if
    // the sound is missing entirely this never arms and the
    // old safety nets govern, exactly as before.
    if (splashThunderTimer || splashDismissed) {
      return;
    }
    var holdMs = SBL_THUNDER_INTRO_MS;
    if (splashThunder && isFinite(splashThunder.duration) && splashThunder.duration > 0) {
      holdMs = Math.round(splashThunder.duration * 1000);
    }
    splashThunderTimer = setTimeout(dismissSplash, holdMs);
    if (splashFallbackTimer) {
      clearTimeout(splashFallbackTimer);
      splashFallbackTimer = null;
    }
  }

  if (splashThunder) {
    try {
      splashThunder.addEventListener('loadedmetadata', armThunderDismiss);
    } catch (e) {}
    if (splashThunder.readyState >= 1) {
      armThunderDismiss();
    } else {
      setTimeout(armThunderDismiss, 300);
    }
  }

  function dismissSplash() {''', 1),
    # 6. dismissSplash also clears the thunder timer.
    ('''    if (splashHardTimer) {
      clearTimeout(splashHardTimer);
      splashHardTimer = null;
    }''',
     '''    if (splashHardTimer) {
      clearTimeout(splashHardTimer);
      splashHardTimer = null;
    }
    if (splashThunderTimer) {
      clearTimeout(splashThunderTimer);
      splashThunderTimer = null;
    }''', 1),
    # 7. The static fallback never shortens a thunder-timed intro.
    ('''  function armStaticSplashFallback() {
    if (!splashFallbackTimer && !splashDismissed) {''',
     '''  function armStaticSplashFallback() {
    if (!splashFallbackTimer && !splashDismissed && !splashThunderTimer) {''', 1),
])

# =====================================================================
# app-index-v37.html -- version stamps only
# =====================================================================

patch(root/'app-index-v37.html', [
    ('title="Struck By Lightning build v3.1.4 - based on OpenBuilds CONTROL v1.0.390"',
     'title="Struck By Lightning build v3.1.5 - based on OpenBuilds CONTROL v1.0.390"', 1),
    ('<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.4</span>',
     '<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.5</span>', 1),
])

# =====================================================================
# package-v3.1.5.json -- version only
# =====================================================================

patch(src/'package-v3.1.5.json', [
    ('"version": "3.1.4"', '"version": "3.1.5"', 1),
])

# =====================================================================
# The asset itself: it must be the new recording, not the synth.
# =====================================================================

wav = src / 'sbl-thunder.wav'
digest = hashlib.sha256(wav.read_bytes()).hexdigest()
if digest == '40da4e6622e4e287cb0df594706f87982c85bc36ce8476d139ef669b998c475d':
    print('FAIL patch-v315: src/sbl-thunder.wav is still the synthesized file -- run prep-thunder-v315.py first')
    sys.exit(1)
print('thunder asset sha256:', digest)
print('PATCH-V315-OK')
