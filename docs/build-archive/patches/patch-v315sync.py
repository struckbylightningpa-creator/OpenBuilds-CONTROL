import pathlib, shutil, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
src = root / 'src'

def copy(a, b):
    shutil.copyfile(a, b)
    print('copied', a, '->', b)

# v3.1.5 SYNC AMENDMENT (Dennis, Dec 12 2026 18:56 EST): on the
# splash intro, the LIGHTNING STRIKE VISUAL must hit at the
# exact moment the thunder CRACKS in the recording -- sight and
# sound land together. The shipped WAV's crack onset was
# measured (prep analysis): the waveform leaves the rain-level
# ambient at 30 ms and crosses half the strike's peak at 43 ms
# (first crack peak, 86% of full strike, at 75 ms). The splash
# had no bolt/flash visual of its own, so this amendment adds a
# simple one in the app's style: a white flash overlay
# (#sblboltflash) inside the splash, fired by main-v22 at
# SBL_THUNDER_CRACK_MS after the sound starts, with the short
# second pulse of a lightning strobe. Same version (3.1.5) --
# the amendment lands before Dennis's first relaunch on the
# new recording.
#
# New sources: main-v22.js / app-index-v38.html. package.json
# and sbl-thunder.wav are unchanged.
copy(src/'main-v21.js', src/'main-v22.js')
copy(root/'app-index-v37.html', root/'app-index-v38.html')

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

patch(src/'main-v22.js', [
    # 1. The thunder comment gains the sync rule.
    ('''  // lands), so the splash never cuts the sound off and never
  // lingers past it.''',
     '''  // lands), so the splash never cuts the sound off and never
  // lingers past it. Dennis's sync rule (18:56 EST): the
  // lightning strike VISUAL hits at the exact moment the
  // thunder CRACKS -- the flash overlay (#sblboltflash in the
  // splash markup) fires SBL_THUNDER_CRACK_MS after the sound
  // starts, the measured crack onset of the shipped recording,
  // so sight and sound land together.''', 1),
    # 2. State: the bolt timer.
    ('''  var splashThunderTimer = null;''',
     '''  var splashThunderTimer = null;
  var splashBoltTimer = null;''', 1),
    # 3. The measured crack offset, next to the intro length.
    ('''  var SBL_THUNDER_INTRO_MS = 5000;''',
     '''  var SBL_THUNDER_INTRO_MS = 5000;
  // Measured crack onset of the shipped sbl-thunder.wav: the
  // first sample reaching half the strike's peak lands 43 ms
  // in (the strike's leading edge; its first crack peak, 86%
  // of the full strike, is at 75 ms). The flash fires there.
  var SBL_THUNDER_CRACK_MS = 43;''', 1),
    # 4. The flash itself + its scheduling at playback start.
    ('''  function playSplashThunder() {
    if (splashThunderPlayed || !splashThunder) {
      return;
    }
    splashThunderPlayed = true;
    try {
      var thunderPromise = splashThunder.play();''',
     '''  function fireBoltFlash() {
    // The strike, seen: a hard white flash the instant the
    // thunder cracks, decaying fast, with the short second
    // pulse of a real lightning strobe. Fully guarded -- a
    // missing overlay can never disturb the splash, and a
    // splash already dismissed (click-skip) never flashes.
    if (splashDismissed) {
      return;
    }
    var boltFlash = document.getElementById('sblboltflash');
    if (!boltFlash) {
      return;
    }
    try {
      boltFlash.style.transition = 'none';
      boltFlash.style.opacity = '0.85';
      void boltFlash.offsetWidth;
      boltFlash.style.transition = 'opacity 180ms ease-out';
      boltFlash.style.opacity = '0';
      setTimeout(function() {
        if (splashDismissed) {
          return;
        }
        try {
          boltFlash.style.transition = 'none';
          boltFlash.style.opacity = '0.45';
          void boltFlash.offsetWidth;
          boltFlash.style.transition = 'opacity 140ms ease-out';
          boltFlash.style.opacity = '0';
        } catch (e) {}
      }, 150);
    } catch (e) {}
  }

  function playSplashThunder() {
    if (splashThunderPlayed || !splashThunder) {
      return;
    }
    splashThunderPlayed = true;
    try {
      splashBoltTimer = setTimeout(fireBoltFlash, SBL_THUNDER_CRACK_MS);
    } catch (e) {}
    try {
      var thunderPromise = splashThunder.play();''', 1),
    # 5. dismissSplash also cancels a pending flash.
    ('''    if (splashThunderTimer) {
      clearTimeout(splashThunderTimer);
      splashThunderTimer = null;
    }''',
     '''    if (splashThunderTimer) {
      clearTimeout(splashThunderTimer);
      splashThunderTimer = null;
    }
    if (splashBoltTimer) {
      clearTimeout(splashBoltTimer);
      splashBoltTimer = null;
    }''', 1),
])

patch(root/'app-index-v38.html', [
    # The flash overlay, inside the splash above the logo.
    ('''        <img id="sblsplashimg" src="/img/sbl-splash.jpg" style="display: none;">
      </div>
    </div>''',
     '''        <img id="sblsplashimg" src="/img/sbl-splash.jpg" style="display: none;">
      </div>
      <!-- SBL (app-index-v38, v3.1.5, Dec 12 2026): the lightning
           flash overlay. main-v22 fires it at the exact moment
           the thunder cracks in sbl-thunder.wav (Dennis's sync
           rule), so the strike is seen when it is heard. -->
      <div id="sblboltflash" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; background: #ffffff; opacity: 0; pointer-events: none; z-index: 10;"></div>
    </div>''', 1),
])

print('PATCH-V315SYNC-OK')
