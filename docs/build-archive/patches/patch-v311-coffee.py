import pathlib, shutil, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
src = root / 'src'

def copy(a, b):
    shutil.copyfile(a, b)
    print('copied', a, '->', b)

# v3.1.1 third pass (Dennis, Dec 12 2026, 16:53-16:57 EST) -- five
# more items folded into the still-undeployed v3.1.1 set:
#  (1) "Buy Me a Coffee" ribbon button in the Projects group, next
#      to a new "Feedback" button (GitHub Issues on Dennis's fork --
#      repo and /issues verified live before wiring); both follow
#      the codebase's open-external pattern (frontend emits a socket
#      event, the server shell.openExternal()s it).
#  (2) Window/tray icons: the SBL logo (app/img/sbl-logo.jpg -- the
#      asset the header and splash already use) replaces the
#      OpenBuilds gear / the never-existent app/favicon.png, so the
#      taskbar no longer shows the OpenBuilds icon when minimized.
#  (3) The OpenBuilds electron-updater plumbing is removed whole:
#      no require, no event wiring, no applyUpdate/downloadUpdate
#      socket hooks, no "Update Ready" dialog.
#  (4) Every user-facing outbound OpenBuilds link is removed:
#      the link socket handlers, their ribbon buttons/menu items,
#      the docs URLs inside two error strings, the .obc-upload
#      auto-launch of the web CAM, the probe dialog's remote
#      cam.openbuilds.com image, and the devtools console logo URL.
# Version stays 3.1.1: index-v27.js / app-index-v32.html /
# main-v17.js replace index-v26 / app-index-v31 / main-v16 in the
# set; minidro-v4.html and package-v3.1.1.json are unchanged.
copy(src/'index-v26.js', src/'index-v27.js')
copy(root/'app-index-v31.html', root/'app-index-v32.html')
copy(src/'main-v16.js', src/'main-v17.js')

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

def cut_span(path, start_anchor, end_anchor, replacement):
    text = path.read_text(encoding='utf-8')
    if text.count(start_anchor) != 1 or text.count(end_anchor) != 1:
        print(f'FAIL {path.name}: span anchors not unique: {start_anchor[:50]!r} / {end_anchor[:50]!r}')
        sys.exit(1)
    a = text.index(start_anchor)
    b = text.index(end_anchor) + len(end_anchor)
    if b <= a:
        print(f'FAIL {path.name}: span end before start')
        sys.exit(1)
    text = text[:a] + replacement + text[b:]
    path.write_text(text, encoding='utf-8')
    print('cut span in', path.name)

def drop_lines_containing(path, needle, count):
    lines = path.read_text(encoding='utf-8').split('\n')
    hits = [i for i, ln in enumerate(lines) if needle in ln]
    if len(hits) != count:
        print(f'FAIL {path.name}: expected {count} line(s) containing {needle[:60]!r}, found {len(hits)}')
        sys.exit(1)
    for i in reversed(hits):
        del lines[i]
    path.write_text('\n'.join(lines), encoding='utf-8')
    print('dropped', count, 'line(s) from', path.name)

# =====================================================================
# index-v27.js
# =====================================================================

# 1. The autoUpdater init block is cut whole (declaration, require,
#    all six event wirings, the not-Electron else branch).
cut_span(src/'index-v27.js',
    'var autoUpdater\n',
    'debug_log("Running outside Electron: Disabled AutoUpdater")\n}',
    """// ---------------------------------------------------------------------------
// SBL v3.1.1 (Dennis, Dec 12 2026): the OpenBuilds auto-updater
// plumbing is REMOVED -- no updater require, no update event
// wiring, no update socket hooks (cut further below). SBL builds
// ship as verified file sets; the
// in-program update finder Dennis asked for is a separate v3.2
// item and does not reuse any of this code.
// ---------------------------------------------------------------------------""")

patch(src/'index-v27.js', [
    # 2. Bounds block markers move to index-v27 (BEGIN + END).
    ("SBL Mini DRO Bounds (index-v26, v3.1.1, Dec 12 2026)",
     "SBL Mini DRO Bounds (index-v27, v3.1.1, Dec 12 2026)", 2),
    # 3. The Mini DRO window gets the SBL icon (the asset the
    #    deployed app already carries at app/img/sbl-logo.jpg).
    ("    title: 'SBL Mini DRO',",
     """    title: 'SBL Mini DRO',
    icon: path.join(__dirname, 'app/img/sbl-logo.jpg'),""", 1),
    # 4. The updater's socket hooks go with it.
    ("""  socket.on("applyUpdate", function(data) {
    autoUpdater.quitAndInstall();
  })

  socket.on("downloadUpdate", function(data) {
    if (!updateIsDownloading) {
      if (typeof autoUpdater !== 'undefined') {
        autoUpdater.checkForUpdates();
      } else {
        debug_log("autoUpdater not found")
      }
    }
  })

""",
     """  // v3.1.1: the update socket hooks went out with the
  // OpenBuilds auto-updater (Dennis, Dec 12 2026).

""", 1),
    # 5-12. The OpenBuilds link handlers are removed (carveco stays:
    #    it is not an OpenBuilds link). The two SBL handlers are
    #    added right after carveco in step 13.
    ("""  socket.on("openbuilds", function(data) {
    const {
      shell
    } = require('electron')
    shell.openExternal('https://www.openbuilds.com')
  });

""", "", 1),
    ("""  socket.on("openbuildspartstore", function(data) {
    const {
      shell
    } = require('electron')
    shell.openExternal('https://www.openbuildspartstore.com')
  });

""", "", 1),
    ("""  socket.on("fabber", function(data) {
    const {
      shell
    } = require('electron')
    shell.openExternal('https://www.getfabber.com/openbuilds?ref=OpenBuilds')
  });

""", "", 1),
    ("""  socket.on("lightburn", function(data) {
    const {
      shell
    } = require('electron')
    shell.openExternal('https://openbuildspartstore.com/lightburn/')
  });

""", "", 1),
    ("""  socket.on("vectric", function(data) {
    const {
      shell
    } = require('electron')
    shell.openExternal('https://openbuildspartstore.com/vectric/')
  });

""", "", 1),
    ("""  socket.on("opencam", function(data) {
    const {
      shell
    } = require('electron')
    shell.openExternal('https://cam.openbuilds.com')
  });

""", "", 1),
    ("""  socket.on("opendocs", function(data) {
    const {
      shell
    } = require('electron')
    shell.openExternal('https://docs.openbuilds.com/')
  });

""", "", 1),
    ("""  socket.on("openforum", function(data) {
    const {
      shell
    } = require('electron')
    shell.openExternal('https://openbuilds.com/threads/openbuilds-control-software.13121/')
  });

""", "", 1),
    # 13. The two SBL open-external handlers, in the codebase's own
    #     pattern, right after the surviving carveco handler.
    ("""  socket.on("carveco", function(data) {
    const {
      shell
    } = require('electron')
    shell.openExternal('https://carveco.com/carveco-software-range/?ref=openbuilds')
  });
""",
     """  socket.on("carveco", function(data) {
    const {
      shell
    } = require('electron')
    shell.openExternal('https://carveco.com/carveco-software-range/?ref=openbuilds')
  });

  // v3.1.1 (Dennis, Dec 12 2026 16:53/16:55 EST): the two SBL
  // ribbon buttons in the Projects group -- "Buy Me a Coffee" and
  // "Feedback" -- wired exactly like the link handlers above: the
  // frontend emits, the server opens the default browser. Neither
  // touches the machine connection or any job state, so both work
  // connected or not. The OpenBuilds link handlers that used to sit
  // in this block were removed the same day on Dennis's order.
  socket.on("buymeacoffee", function(data) {
    const {
      shell
    } = require('electron')
    shell.openExternal('https://buymeacoffee.com/struckbylightningpa')
  });

  socket.on("sblfeedback", function(data) {
    const {
      shell
    } = require('electron')
    shell.openExternal('https://github.com/struckbylightningpa-creator/OpenBuilds-CONTROL/issues/new')
  });
""", 1),
    # 14-15. The docs.openbuilds.com URLs inside two user-facing
    #    error strings are stripped; the errors still report.
    ("but no response from Grbl on the upstream controller. See https://docs.openbuilds.com/interface for more details. Closing port ",
     "but no response from Grbl on the upstream controller. Closing port ", 1),
    ("ERROR!:  No Response from Controller - See https://docs.openbuilds.com/doku.php?id=docs:blackbox:faq-usb-connection-failed for troubleshooting information. Closing port ",
     "ERROR!:  No Response from Controller. Closing port ", 1),
    # 16. Uploading an .obc workspace no longer launches the web CAM.
    ("""            if (filePath.endsWith('.obc')) { // OpenBuildsCAM Workspace
              uploadedworkspace = data;
              const {
                shell
              } = require('electron')
              shell.openExternal('https://cam.openbuilds.com')
            } else { // GCODE""",
     """            if (filePath.endsWith('.obc')) { // OpenBuildsCAM Workspace
              // v3.1.1 (Dennis, Dec 12 2026): the workspace is still
              // accepted, but uploading one no longer launches the
              // OpenBuilds web CAM in the browser -- the outbound
              // OpenBuilds links were removed from the program.
              uploadedworkspace = data;
            } else { // GCODE""", 1),
    # 17. The base identity icon (tray, balloon, taskbar overlay) is
    #     the SBL logo now, not the OpenBuilds gear.
    ("const iconPath = path.join(__dirname, 'app/icon.png');",
     """// v3.1.1 (Dennis, Dec 12 2026): the base identity icon (tray,
// balloon, taskbar overlay) is the SBL logo -- the same
// app/img/sbl-logo.jpg the program header and splash use.
// app/icon.png was the OpenBuilds gear.
const iconPath = path.join(__dirname, 'app/img/sbl-logo.jpg');""", 1),
    # 18. The main window's icon: app/favicon.png never existed in
    #     the deployed app, so the taskbar fell back to the
    #     executable's icon. Point it at the SBL logo asset. (The
    #     8-space indent targets the jogWindow block; the GPU-info
    #     window's 6-space twin is untouched.)
    ("""        //icon: '/app/favicon.png',
        icon: nativeImage.createFromPath(
          path.join(__dirname, "/app/favicon.png")
        ),""",
     """        //icon: '/app/favicon.png',
        // v3.1.1 (Dennis, Dec 12 2026): the window icon is the SBL
        // logo. app/favicon.png never existed in the deployed app,
        // so the image came back empty and the taskbar fell back to
        // the executable's OpenBuilds icon whenever the program was
        // minimized -- the exact complaint this fixes.
        icon: nativeImage.createFromPath(
          path.join(__dirname, "/app/img/sbl-logo.jpg")
        ),""", 1),
])

# =====================================================================
# app-index-v32.html
# =====================================================================

# The "Update Ready" dialog is cut whole -- it could only ever be
# opened by the removed updater events, and its button emitted the
# removed 'applyUpdate' hook.
cut_span(root/'app-index-v32.html',
    '      <div class="dialog dark" id="downloadUpdate"',
    'onclick="socket.emit(\'applyUpdate\', true)">OK, Proceed with Update</button>\n        </div>\n      </div>',
    """      <!-- v3.1.1 (Dennis, Dec 12 2026): the OpenBuilds "Update Ready"
           dialog was removed with the auto-updater plumbing. -->""")

patch(root/'app-index-v32.html', [
    # 1. Buy Me a Coffee + Feedback buttons join the Projects group,
    #    right after the Mini Digital Readout button.
    ("""                <button class="ribbon-button" onclick="toggleMiniDro()">
                  <span class="icon">
                    <i class="fas fa-crosshairs"></i>
                  </span>
                  <span class="caption">Mini Digital<br>Readout</span>
                </button>

                <span class="title">Projects</span>""",
     """                <button class="ribbon-button" onclick="toggleMiniDro()">
                  <span class="icon">
                    <i class="fas fa-crosshairs"></i>
                  </span>
                  <span class="caption">Mini Digital<br>Readout</span>
                </button>

                <button class="ribbon-button" onclick="socket.emit('buymeacoffee', true);">
                  <span class="icon">
                    <i class="fas fa-coffee"></i>
                  </span>
                  <span class="caption">Buy Me a<br>Coffee</span>
                </button>

                <button class="ribbon-button" onclick="socket.emit('sblfeedback', true);">
                  <span class="icon">
                    <i class="fas fa-comment-dots"></i>
                  </span>
                  <span class="caption">Feedback</span>
                </button>

                <span class="title">Projects</span>""", 1),
    # 2. The "Visit / SBL Designs" button goes: despite its SBL
    #    face, its click emitted 'openbuilds' and opened
    #    www.openbuilds.com.
    ("""              <div class="group">
                <button class="ribbon-button" onclick="socket.emit('openbuilds', true);">
                  <span class="icon">
                    <img src="img/sbl-logo.jpg" style="height:38px;border-radius:6px;">
                  </span>
                  <span class="caption">SBL Designs</span>
                </button>
                <span class="title">Visit</span>
              </div>""",
     """              <!-- v3.1.1 (Dennis, Dec 12 2026): the "Visit / SBL Designs"
                   button was removed -- despite its SBL face, its click
                   emitted 'openbuilds' and opened the OpenBuilds
                   website, and the OpenBuilds links were ordered out
                   of the program. -->""", 1),
    # 3-5. The CAM / Lightburn / Vectric items leave both Open
    #    G-CODE dropdowns (each line appears twice).
    ("""                    <li class="" onclick="socket.emit('opencam', true);"><a href="#"><img width="16" src="img/openbuilds.svg"> OpenBuilds CAM</a></li>
""", "", 2),
    ("""                    <li class="" onclick="socket.emit('lightburn', true);"><a href="#"><img width="16" src="affiliates/lightburn/lightburn.png"> Lightburn</a></li>
""", "", 2),
    ("""                    <li class="" onclick="socket.emit('vectric', true);"><a href="#"><img width="16" src="affiliates/vectric/vectric.svg"> Vectric</a></li>
""", "", 2),
    # 6. The toolchanges dropdown's only static item pointed at the
    #    web CAM; the dropdown itself stays (it is populated with
    #    toolchange entries at runtime).
    ("""                    <li class="" onclick="socket.emit('opencam', true);"><a href="#"><i class="fas fa-link fa-fw"></i> Open browser to https://cam.openbuilds.com</a></li>
""", "", 1),
    # 7. The whole Support group was just the docs + forum buttons.
    ("""              <div class="group">
                <button class="ribbon-button" onclick="socket.emit('opendocs', true);">
                  <span class="icon">
                    <i class="fas fa-book" data-fa-transform=""></i>
                  </span>
                  <span class="caption">OpenBuilds<br>Documentation</span>
                </button>
                <button class="ribbon-button" onclick="socket.emit('openforum', true);">
                  <span class="icon">
                    <span class="fa-layers fa-fw">
                      <i class="far fa-comment-alt" data-fa-transform=""></i>
                      <i class="fas fa-question" data-fa-transform="shrink-8 up-1"></i>
                    </span>
                  </span>
                  <span class="caption">OpenBuilds<br>Forum</span>
                </button>
                <span class="title">Support</span>
              </div>""",
     """              <!-- v3.1.1 (Dennis, Dec 12 2026): the Support group
                   (OpenBuilds Documentation + OpenBuilds Forum buttons)
                   was removed with the rest of the OpenBuilds links. -->""", 1),
    # 8. The probe-diameter input pulled its prepend icon from
    #    cam.openbuilds.com; the input keeps working without it.
    (""" data-prepend="<img class='fa-fw' src='https://cam.openbuilds.com/images/endmilldia.svg' width='16px' height='16px'>\"""",
     "", 1),
])

# =====================================================================
# main-v17.js
# =====================================================================

# The devtools console banner pulled the OpenBuilds header logo from
# openbuilds.com; that one console.log line goes (the rest of the
# banner text is untouched).
drop_lines_containing(src/'main-v17.js', 'OpenBuildsHeader_logo.png', 1)

print('PATCH-V311-COFFEE-OK')
