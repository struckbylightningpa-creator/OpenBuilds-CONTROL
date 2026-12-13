#!/usr/bin/env python3
# SBL CONTROL v3.1.18 patch: ONE small fix, ordered by Dennis
# Dec 13 2026 (~12:42 EST: "Put it on the laptop" / "This
# should just be a really small quick fix").
#
# THE FIX: at startup a little box pops up in the right-hand
# corner of the screen, headed "OpenBuilds CONTROL", and it
# goes away about when the splash goes away. Identified: it
# is the Windows tray balloon fired by the tray-creation code
# in index.js -- appIcon.displayBalloon({ title: "SBL Control
# Started", ... }). Windows renders that balloon as its own
# small box in the bottom-right corner, and its header line is
# the app display name the OS has registered for the
# "openbuilds.control" AppUserModelId (set at the top of
# index.js) -- the stock install's "OpenBuilds CONTROL". The
# balloon fires once, when the tray is created at startup
# (before the splash finishes), and Windows dismisses it
# after a few seconds -- splash-length, which is why its
# lifetime matched the splash. A toast header cannot be
# blanked from the app: the only way to remove that header
# is not to show the box. So index-v31 removes the
# displayBalloon call and nothing else -- the tray icon, its
# context menu and its click handlers are untouched.
#
# index-v30.js -> index-v31.js (balloon removal only),
# main-v34.js -> main-v35.js (build label stamp only),
# app-index-v50.html -> app-index-v51.html (stamps only),
# package-v3.1.17.json -> package-v3.1.18.json.
# surfacing.js is NOT touched: G-code output is unchanged.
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

# ---- index-v30.js -> index-v31.js ----
t = (SRC / 'index-v30.js').read_text(encoding='utf-8')

balloon_old = '\n'.join([
    '        if (appIcon) {',
    '          appIcon.displayBalloon({',
    '            icon: nativeImage.createFromPath(iconPath),',
    '            title: "SBL Control Started",',
    '            // content: "OpenBuilds CONTROL has started successfully: Active on " + ip.address() + ":" + config.webPort',
    '            content: "SBL Control has started successfully"',
    '          })',
    '        }',
])

balloon_new = '\n'.join([
    '        // SBL (index-v31, v3.1.18, Dec 13 2026): NO startup',
    '        // balloon. The tray balloon this spot used to fire',
    '        // ("SBL Control Started") is rendered by Windows as',
    '        // its own little box in the bottom-right corner of',
    '        // the screen, headed with the app name the OS has',
    '        // registered for the "openbuilds.control"',
    '        // AppUserModelId -- "OpenBuilds CONTROL". Dennis,',
    '        // watching the program start (~12:33 EST): a little',
    '        // box shows in the right hand corner headed',
    '        // "OpenBuilds CONTROL", and it goes away when the',
    '        // splash goes away. His order: that header is GONE.',
    '        // A toast header cannot be blanked from the app --',
    '        // the only way to remove it is not to show the box,',
    '        // so the balloon is not fired. The tray icon, its',
    '        // context menu and its click handlers are unchanged;',
    '        // the balloon-click handler above simply never',
    '        // fires now.',
])

t = patch(t, balloon_old, balloon_new, 1, 'startup balloon removal')
(SRC / 'index-v31.js').write_text(t, encoding='utf-8')
print('index-v31.js written')

# ---- main-v34.js -> main-v35.js (build label only) ----
m = (SRC / 'main-v34.js').read_text(encoding='utf-8')
m = patch(m,
    'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.17";',
    'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.18";',
    1, 'build label')
(SRC / 'main-v35.js').write_text(m, encoding='utf-8')
print('main-v35.js written')

# ---- app-index-v50.html -> app-index-v51.html (stamps only) ----
h = (ROOT / 'app-index-v50.html').read_text(encoding='utf-8')
h = patch(h, 'app-index-v50', 'app-index-v51', 3, 'index self label')
h = patch(h, 'main-v34 fires', 'main-v35 fires', 1, 'index main ref')
h = patch(h, 'v3.1.17', 'v3.1.18', 5, 'index version stamps')
(ROOT / 'app-index-v51.html').write_text(h, encoding='utf-8')
print('app-index-v51.html written')

# ---- package-v3.1.17.json -> package-v3.1.18.json ----
p = (SRC / 'package-v3.1.17.json').read_text(encoding='utf-8')
p = patch(p, '"version": "3.1.17"', '"version": "3.1.18"', 1, 'package version')
(SRC / 'package-v3.1.18.json').write_text(p, encoding='utf-8')
print('package-v3.1.18.json written')
print('PATCH-V3118-OK')
