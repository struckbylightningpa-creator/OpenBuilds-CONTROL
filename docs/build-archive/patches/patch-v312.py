import pathlib, shutil, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
src = root / 'src'

def copy(a, b):
    shutil.copyfile(a, b)
    print('copied', a, '->', b)

# v3.1.2 (Dennis, Dec 12 2026 18:01 EST): ONE feature on top of
# the shipped v3.1.1 -- a lightning crack sound on the splash
# screen intro, and Dennis's volume ruling is "hit it hard".
# The sound is synthesized by gen-thunder.py (no downloaded or
# licensed audio): a sharp broadband crack over a rolling low
# rumble, mastered hot (peak 0.99, set by normalization, never
# by clipping). Asset: src/sbl-thunder.wav, installed in the app
# as app/img/sbl-thunder.wav.
#
# Playback wiring (main-v18): the splash block in main.js creates
# the Audio object and fires playSplashThunder() ONCE as the
# splash appears. Autoplay is unlocked in the main process
# (index-v29): the jog window is created with autoplayPolicy
# 'no-user-gesture-required', so the crack can sound with the
# splash, before any click. Everything is fire-and-forget: the
# Audio construction, the play() promise, and the dismiss-time
# pause are each guarded, so a missing audio device or a blocked
# play can never delay or block the splash dismissal or startup.
# Dismissing the splash early also pauses the tail of the roll.
#
# New sources: index-v29.js / main-v18.js / app-index-v34.html /
# package-v3.1.2.json. minidro-v4.html and jog-v3.js unchanged.
copy(src/'index-v28.js', src/'index-v29.js')
copy(src/'main-v17.js', src/'main-v18.js')
copy(root/'app-index-v33.html', root/'app-index-v34.html')
copy(src/'package-v3.1.1.json', src/'package-v3.1.2.json')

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
# index-v29.js -- unlock autoplay for the splash window only
# =====================================================================

patch(src/'index-v29.js', [
    # The jog window's webPreferences gain the autoplay policy.
    # The anchor runs into setOverlayIcon so it can only match
    # the jog window (the Mini DRO keeps the default policy --
    # it plays no sound).
    ("""        webPreferences: {
          nodeIntegration: true,
          contextIsolation: false
        }
      });

      jogWindow.setOverlayIcon(""",
     """        webPreferences: {
          nodeIntegration: true,
          contextIsolation: false,
          // v3.1.2 (Dennis, Dec 12 2026): the splash intro plays a
          // synthesized lightning crack (main-v18) the moment the
          // splash appears -- before any user gesture exists that
          // Chromium's autoplay policy could count. This policy is
          // what lets the sound fire with the splash.
          autoplayPolicy: 'no-user-gesture-required'
        }
      });

      jogWindow.setOverlayIcon(""", 1),
])

# =====================================================================
# main-v18.js -- build label + the thunder playback in the splash
# =====================================================================

patch(src/'main-v18.js', [
    # 1. Build label.
    ('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.1";',
     'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.2";', 1),
    # 2. The thunder block joins the splash setup, right after the
    #    video/img element lookups, and fires once.
    ("""  var splashVideo = document.getElementById('sblsplashvideo');
  var splashImg = document.getElementById('sblsplashimg');
""",
     """  var splashVideo = document.getElementById('sblsplashvideo');
  var splashImg = document.getElementById('sblsplashimg');

  // SBL (main-v18, v3.1.2, Dec 12 2026): lightning crack on the
  // splash intro -- Dennis's order, and his volume ruling is
  // "hit it hard". The strike is synthesized (gen-thunder.py;
  // no licensed audio) and mastered hot. It plays ONCE, as the
  // splash appears: the jog window is created with
  // autoplayPolicy 'no-user-gesture-required' (index-v29), so no
  // click is needed. Playback is fire-and-forget end to end --
  // the Audio construction, the play() promise, and the
  // dismiss-time pause below are each guarded, so a missing
  // audio device or a blocked play can never delay or block
  // the splash dismissal or app startup.
  var splashThunder = null;
  var splashThunderPlayed = false;
  try {
    splashThunder = new Audio('/img/sbl-thunder.wav');
    splashThunder.preload = 'auto';
    splashThunder.volume = 1.0;
  } catch (e) {
    splashThunder = null;
  }

  function playSplashThunder() {
    if (splashThunderPlayed || !splashThunder) {
      return;
    }
    splashThunderPlayed = true;
    try {
      var thunderPromise = splashThunder.play();
      if (thunderPromise && typeof thunderPromise.catch === 'function') {
        thunderPromise.catch(function() {});
      }
    } catch (e) {}
  }

  playSplashThunder();
""", 1),
    # 3. Dismissing the splash early also stops the thunder tail
    #    (guarded exactly like the video pause above it).
    ("""    if (splashVideo) {
      try {
        splashVideo.pause();
      } catch (e) {}
    }
    $('#splash').fadeOut(500);""",
     """    if (splashVideo) {
      try {
        splashVideo.pause();
      } catch (e) {}
    }
    if (splashThunder) {
      try {
        splashThunder.pause();
      } catch (e) {}
    }
    $('#splash').fadeOut(500);""", 1),
])

# =====================================================================
# app-index-v34.html -- version stamps only
# =====================================================================

patch(root/'app-index-v34.html', [
    ('title="Struck By Lightning build v3.1.1 - based on OpenBuilds CONTROL v1.0.390"',
     'title="Struck By Lightning build v3.1.2 - based on OpenBuilds CONTROL v1.0.390"', 1),
    ('<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.1</span>',
     '<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.2</span>', 1),
])

# =====================================================================
# package-v3.1.2.json -- version only
# =====================================================================

patch(src/'package-v3.1.2.json', [
    ('"version": "3.1.1"', '"version": "3.1.2"', 1),
])

print('PATCH-V312-OK')
