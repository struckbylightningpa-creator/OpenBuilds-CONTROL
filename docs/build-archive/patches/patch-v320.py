#!/usr/bin/env python3
# SBL CONTROL v3.2.0 patch: the in-program updater, ordered by
# Dennis Dec 13 2026 (~12:57 EST: "you can build that while I am
# testing the flattening wizard"). BUILT + HELD locally -- NOT
# deployed (Dennis was running CONTROL on the laptop throughout;
# deploy only on his later word, per the standing gate).
#
# The feature (feature-backlog.md, "v3.2 CANDIDATE -- In-program
# update finder", Dec 12 2026, plus the OBS-style window ruled
# Dec 13 2026 ~12:53 EST from his OBS Studio Update screenshot):
# the program checks Dennis's git repo (the fork
# struckbylightningpa-creator/OpenBuilds-CONTROL) for the latest
# release on startup and on a manual "Check for Updates"; a newer
# release downloads with an OBS-style updater window (status line,
# progress bar, Hide Log / Cancel, scrolling per-file log); the
# same window carries the install phase (backup -> install ->
# SHA-256 verify per file); install is on Dennis's tap only and
# locked out while a job runs; a restart is offered afterwards.
#
# The engine is a NEW module, src/sbl-updater-v1.js (deploys as
# sbl-updater.js next to index.js, like resume-engine.js and
# projects-engine.js), and the window page is a NEW file,
# src/update-v1.html (deploys as app/update.html, like
# minidro-v4.html -> app/minidro.html). Neither is produced here;
# both are authored files in this build.
#
# This patch produces the four edited files:
#   index-v31.js     -> index-v32.js     (THREE pure insertions:
#                                         the updater wiring block
#                                         after the Projects engine
#                                         block, the sblUpd* socket
#                                         handlers after the
#                                         toggleMiniDro handler,
#                                         and the startup auto-check
#                                         timer at the end of
#                                         createApp -- no existing
#                                         line is modified)
#   main-v35.js      -> main-v36.js      (build label + the
#                                         updater-ready badge
#                                         wiring appended)
#   app-index-v51.html -> app-index-v52.html (stamps + the "Check
#                                         for Updates" ribbon button
#                                         and the hidden "Update
#                                         Ready" badge in the
#                                         Projects ribbon group)
#   package-v3.1.18.json -> package-v3.2.0.json (version only)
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

# ---- index-v31.js -> index-v32.js (three pure insertions) ----
t = (SRC / 'index-v31.js').read_text(encoding='utf-8')

insert_a_anchor = '\n'.join([
    '} catch (projectsRequireErr) {',
    "  debug_log('[Projects] engine unavailable: ' + projectsRequireErr.message);",
    '  projectsEngine = null;',
    '}',
])
insert_a = insert_a_anchor + '\n' + '\n'.join([
    '',
    '// --- SBL In-Program Updater (index-v32, v3.2.0, Dec 13 2026) BEGIN ----',
    "// Dennis's ask (Dec 12 2026 ~16:44 EST): \"in the main program, can we",
    '// have a function to find updates in the git?" -- check automatically,',
    '// then download; install stays on his tap and is locked out while a',
    '// job runs. The download/install window is modeled on OBS Studio\'s',
    '// updater (Dennis, Dec 13 2026 ~12:53 EST, with his screenshot): a',
    '// status line, a progress bar, Hide Log / Cancel buttons, and a',
    '// scrolling log listing every file as it comes down. The engine lives',
    '// in sbl-updater.js (same folder as this file); releases are GitHub',
    '// releases on Dennis\'s fork carrying sbl-update-manifest.json. If the',
    '// module fails to load, the updater is simply unavailable -- job',
    '// control is never affected.',
    'var sblUpdater = null;',
    'try {',
    "  sblUpdater = require('./sbl-updater.js').createUpdater({",
    '    appDir: __dirname,',
    '    userDataDir: resumeStateDir,',
    "    currentVersion: require('./package').version,",
    '    isElectron: isElectron(),',
    '    getStatus: function() {',
    '      return status;',
    '    },',
    '    getWebPort: function() {',
    '      return config.webPort;',
    '    },',
    '    getElectron: function() {',
    '      try {',
    '        return {',
    '          app: electronApp,',
    '          BrowserWindow: BrowserWindow',
    '        };',
    '      } catch (sblUpdElectronErr) {',
    '        return null;',
    '      }',
    '    },',
    '    emit: function(sblUpdEvt, sblUpdData) {',
    '      io.sockets.emit(sblUpdEvt, sblUpdData);',
    '    },',
    '    log: function(sblUpdMsg) {',
    '      debug_log(sblUpdMsg);',
    '    }',
    '  });',
    '} catch (sblUpdaterErr) {',
    "  debug_log('[Updater] unavailable: ' + sblUpdaterErr.message);",
    '  sblUpdater = null;',
    '}',
    '// --- SBL In-Program Updater (index-v32, v3.2.0, Dec 13 2026) END ------',
])
t = patch(t, insert_a_anchor, insert_a, 1, 'updater wiring block insertion')

insert_b_anchor = '\n'.join([
    "  socket.on('toggleMiniDro', function() {",
    '    toggleMiniDroWindow();',
    '  });',
])
insert_b = insert_b_anchor + '\n' + '\n'.join([
    '',
    '  // SBL In-Program Updater (index-v32, v3.2.0, Dec 13 2026): the main',
    '  // window\'s "Check for Updates" ribbon button, its "Update Ready"',
    '  // badge, and the updater window\'s own buttons all speak these',
    '  // events; the engine is sbl-updater.js (see its wiring block',
    '  // above). State flows back as \'sblUpdState\' broadcasts.',
    "  socket.on('sblUpdCheck', function() {",
    '    if (sblUpdater) {',
    '      sblUpdater.manualCheck();',
    '    }',
    '  });',
    '',
    "  socket.on('sblUpdOpen', function() {",
    '    if (sblUpdater) {',
    '      sblUpdater.showWindow();',
    '    }',
    '  });',
    '',
    "  socket.on('sblUpdInstall', function() {",
    '    if (sblUpdater) {',
    '      sblUpdater.install();',
    '    }',
    '  });',
    '',
    "  socket.on('sblUpdCancel', function() {",
    '    if (sblUpdater) {',
    '      sblUpdater.cancel();',
    '    }',
    '  });',
    '',
    "  socket.on('sblUpdRestart', function() {",
    '    if (sblUpdater) {',
    '      sblUpdater.restart();',
    '    }',
    '  });',
    '',
    "  socket.on('sblUpdClose', function() {",
    '    if (sblUpdater) {',
    '      sblUpdater.closeWindow();',
    '    }',
    '  });',
    '',
    "  socket.on('sblUpdGetState', function() {",
    '    if (sblUpdater) {',
    "      socket.emit('sblUpdState', sblUpdater.getState());",
    '    }',
    '  });',
])
t = patch(t, insert_b_anchor, insert_b, 1, 'updater socket handlers insertion')

insert_c_anchor = '\n'.join([
    "      if (process.platform == 'darwin' || uploadedgcode.length > 1) {",
    '        showJogWindow()',
    '      }',
])
insert_c = insert_c_anchor + '\n' + '\n'.join([
    '',
    '      // SBL In-Program Updater (index-v32, v3.2.0, Dec 13 2026):',
    '      // one quiet check shortly after launch. If a newer release',
    '      // is published, the updater window opens and the download',
    '      // is watched there; if there is nothing new, nothing shows.',
    '      if (sblUpdater) {',
    '        setTimeout(function() {',
    '          try {',
    '            sblUpdater.autoCheck();',
    '          } catch (sblUpdAutoErr) {',
    "            debug_log('[Updater] auto-check failed to start: ' + sblUpdAutoErr.message);",
    '          }',
    '        }, 12000);',
    '      }',
])
t = patch(t, insert_c_anchor, insert_c, 1, 'updater auto-check insertion')
(SRC / 'index-v32.js').write_text(t, encoding='utf-8')
print('index-v32.js written')

# ---- main-v35.js -> main-v36.js (label + badge wiring appended) ----
m = (SRC / 'main-v35.js').read_text(encoding='utf-8')
m = patch(m,
    'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.18";',
    'var SBL_BUILD_LABEL = "Struck By Lightning v3.2.0";',
    1, 'build label')
badge_block = '\n'.join([
    '',
    '// --- SBL Updater badge (main-v36, v3.2.0, Dec 13 2026) BEGIN --------',
    "// The server broadcasts 'sblUpdState' while the in-program updater",
    '// works. When a downloaded update is READY, show the ribbon badge',
    '// (app-index: #sblUpdReadyBtn) so the update is visible from the',
    "// main window even if the updater window was closed; the badge's",
    "// own click emits 'sblUpdOpen' (inline in app-index). Any other",
    '// phase hides it again.',
    'var sblUpdBadgeTries = 0;',
    'function sblUpdWireBadge() {',
    "  var btn = (typeof document !== 'undefined') ? document.getElementById('sblUpdReadyBtn') : null;",
    "  if (typeof socket === 'undefined' || !socket || typeof socket.on !== 'function' || !btn) {",
    '    sblUpdBadgeTries++;',
    '    if (sblUpdBadgeTries < 40) {',
    '      setTimeout(sblUpdWireBadge, 700);',
    '    }',
    '    return;',
    '  }',
    "  socket.on('sblUpdState', function(st) {",
    '    try {',
    "      btn.style.display = (st && st.phase === 'ready') ? '' : 'none';",
    '    } catch (sblUpdBadgeErr) {}',
    '  });',
    '}',
    "if (typeof window !== 'undefined' && typeof document !== 'undefined') {",
    '  setTimeout(sblUpdWireBadge, 0);',
    '}',
    '// --- SBL Updater badge (main-v36, v3.2.0, Dec 13 2026) END ----------',
])
if not m.endswith('\n'):
    m += '\n'
m = m + badge_block + '\n'
(SRC / 'main-v36.js').write_text(m, encoding='utf-8')
print('main-v36.js written')

# ---- app-index-v51.html -> app-index-v52.html (stamps + buttons) ----
h = (ROOT / 'app-index-v51.html').read_text(encoding='utf-8')
h = patch(h, 'app-index-v51', 'app-index-v52', 3, 'index self label')
h = patch(h, 'main-v35 fires', 'main-v36 fires', 1, 'index main ref')
h = patch(h, 'v3.1.18', 'v3.2.0', 5, 'index version stamps')
buttons_anchor = '\n'.join([
    '                </button>',
    '',
    '                <span class="title">Projects</span>',
])
buttons_block = '\n'.join([
    '                </button>',
    '',
    '                <!-- v3.2.0 (Dec 13 2026): the in-program updater.',
    '                     "Check for Updates" asks the server to look on',
    "                     Dennis's git for a newer release (the OBS-style",
    '                     updater window opens and shows the download);',
    '                     the green "Update Ready" badge stays hidden',
    '                     until a downloaded update is ready to install',
    "                     (main-v36 shows it on the server's sblUpdState",
    '                     broadcast) and reopens the updater window. -->',
    '                <button class="ribbon-button" onclick="socket.emit(\'sblUpdCheck\', true);">',
    '                  <span class="icon">',
    '                    <i class="fas fa-cloud-download-alt"></i>',
    '                  </span>',
    '                  <span class="caption">Check for<br>Updates</span>',
    '                </button>',
    '',
    '                <button class="ribbon-button" id="sblUpdReadyBtn" style="display:none;" onclick="socket.emit(\'sblUpdOpen\', true);">',
    '                  <span class="icon">',
    '                    <i class="fas fa-arrow-circle-up" style="color:#2ecc71;"></i>',
    '                  </span>',
    '                  <span class="caption">Update<br>Ready</span>',
    '                </button>',
    '',
    '                <span class="title">Projects</span>',
])
h = patch(h, buttons_anchor, buttons_block, 1, 'updater ribbon buttons insertion')
(ROOT / 'app-index-v52.html').write_text(h, encoding='utf-8')
print('app-index-v52.html written')

# ---- package-v3.1.18.json -> package-v3.2.0.json ----
p = (SRC / 'package-v3.1.18.json').read_text(encoding='utf-8')
p = patch(p, '"version": "3.1.18"', '"version": "3.2.0"', 1, 'package version')
(SRC / 'package-v3.2.0.json').write_text(p, encoding='utf-8')
print('package-v3.2.0.json written')
print('PATCH-V320-OK')
