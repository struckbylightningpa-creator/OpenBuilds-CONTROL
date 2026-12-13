#!/usr/bin/env python3
# SBL CONTROL v3.1.17 patch: splash dismissal keyed to the thunder
# audio's own end + Dennis's 2-second linger (Dec 13 2026, voice call:
# "once the audio stops then there should be another two seconds and
# then go into the control program"). Also fixes the early cut Dennis
# saw (~3 s): the logo video's 'ended' hold could dismiss the splash
# before the thunder finished. main-v33.js -> main-v34.js,
# app-index-v49.html -> app-index-v50.html (stamps),
# package-v3.1.16.json -> package-v3.1.17.json. surfacing.js untouched.
import pathlib, sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')

SRC = pathlib.Path.home() / 'workspace' / 'openbuilds' / 'src'
ROOT = pathlib.Path.home() / 'workspace' / 'openbuilds'

def patch(text, old, new, count, label):
    n = text.count(old)
    if n != count:
        print(f'FAIL {label}: expected {count} occurrence(s), found {n}')
        sys.exit(1)
    return text.replace(old, new)

# ---- main-v33.js -> main-v34.js ----
t = (SRC / 'main-v33.js').read_text(encoding='utf-8')

t = patch(t,
    'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.16";',
    'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.17";',
    1, 'build label')

t = patch(t,
    '  var SBL_THUNDER_INTRO_MS = 6000;\n',
    '  var SBL_THUNDER_INTRO_MS = 6000;\n'
    '  // SBL (main-v34, v3.1.17, Dec 13 2026): Dennis\'s ruling --\n'
    '  // once the audio stops, the splash holds another two\n'
    '  // seconds, then goes into the program. Dismissal is keyed\n'
    '  // to the audio\'s own \'ended\' event (below); the\n'
    '  // duration-based timer remains as a backstop at\n'
    '  // duration + linger in case \'ended\' never fires.\n'
    '  var SBL_THUNDER_LINGER_MS = 2000;\n'
    '  var splashThunderEnded = false;\n',
    1, 'linger constant')

t = patch(t,
    '    var holdMs = SBL_THUNDER_INTRO_MS;\n'
    '    if (splashThunder && isFinite(splashThunder.duration) && splashThunder.duration > 0) {\n'
    '      holdMs = Math.round(splashThunder.duration * 1000);\n'
    '    }\n',
    '    var holdMs = SBL_THUNDER_INTRO_MS + SBL_THUNDER_LINGER_MS;\n'
    '    if (splashThunder && isFinite(splashThunder.duration) && splashThunder.duration > 0) {\n'
    '      holdMs = Math.round(splashThunder.duration * 1000) + SBL_THUNDER_LINGER_MS;\n'
    '    }\n',
    1, 'armThunderDismiss linger')

t = patch(t,
    "      splashThunder.addEventListener('loadedmetadata', armThunderDismiss);\n",
    "      splashThunder.addEventListener('loadedmetadata', armThunderDismiss);\n"
    "      splashThunder.addEventListener('ended', function() {\n"
    "        // Dennis's v3.1.17 rule, keyed to the sound itself:\n"
    "        // two seconds after the audio stops, into the program.\n"
    "        splashThunderEnded = true;\n"
    "        setTimeout(dismissSplash, SBL_THUNDER_LINGER_MS);\n"
    "      });\n",
    1, 'audio ended listener')

t = patch(t,
    "    splashVideo.addEventListener('ended', function() {\n"
    "      // SBL (main-v12, v2.0.5, Dec 11 2026): hold the finished logo\n"
    "      // ~2 s before fading -- Dennis reported the splash was not\n"
    "      // pausing on the logo at the end of the animation.\n"
    "      setTimeout(dismissSplash, 2000);\n"
    "    });\n",
    "    splashVideo.addEventListener('ended', function() {\n"
    "      // SBL (main-v12, v2.0.5, Dec 11 2026): hold the finished logo\n"
    "      // ~2 s before fading -- Dennis reported the splash was not\n"
    "      // pausing on the logo at the end of the animation.\n"
    "      // SBL (main-v34, v3.1.17, Dec 13 2026): when the thunder\n"
    "      // sound is present, its 'ended' event governs dismissal\n"
    "      // (audio end + 2 s) -- the video finishing must never\n"
    "      // cut the splash short the way Dennis saw (~3 s).\n"
    "      if (splashThunder && !splashThunderEnded) {\n"
    "        return;\n"
    "      }\n"
    "      setTimeout(dismissSplash, 2000);\n"
    "    });\n",
    1, 'video ended guard')

(SRC / 'main-v34.js').write_text(t, encoding='utf-8')
print('main-v34.js written')

# ---- app-index-v49.html -> app-index-v50.html (stamps only) ----
h = (ROOT / 'app-index-v49.html').read_text(encoding='utf-8')
h = patch(h, 'app-index-v49', 'app-index-v50', 3, 'index self label')
h = patch(h, 'main-v33 fires', 'main-v34 fires', 1, 'index main ref')
h = patch(h, 'v3.1.16', 'v3.1.17', 5, 'index version stamps')
(ROOT / 'app-index-v50.html').write_text(h, encoding='utf-8')
print('app-index-v50.html written')

# ---- package-v3.1.16.json -> package-v3.1.17.json ----
p = (SRC / 'package-v3.1.16.json').read_text(encoding='utf-8')
p = patch(p, '"version": "3.1.16"', '"version": "3.1.17"', 1, 'package version')
(SRC / 'package-v3.1.17.json').write_text(p, encoding='utf-8')
print('package-v3.1.17.json written')
print('PATCH-V3117-OK')
