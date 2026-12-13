import pathlib, shutil, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
src = root / 'src'

def copy(a, b):
    shutil.copyfile(a, b)
    print('copied', a, '->', b)

# v3.1.1 fourth pass (Dennis, Dec 12 2026 17:05 EST): the
# "Visit / SBL Designs" ribbon button comes BACK, repointed at
# Dennis's real website. The third pass removed it because its
# click emitted 'openbuilds' and opened www.openbuilds.com; the
# button now emits 'visitsbldesigns' and the server opens
# https://sbldesigns.art -- the same emit -> shell.openExternal
# pattern as the Buy Me a Coffee / Feedback buttons. The button
# markup, SBL logo face, caption, and Visit-group placement are
# restored exactly as they were before the removal.
# Version stays 3.1.1: index-v28.js / app-index-v33.html replace
# index-v27 / app-index-v32 in the set; main-v17.js,
# minidro-v4.html and package-v3.1.1.json are unchanged.
copy(src/'index-v27.js', src/'index-v28.js')
copy(root/'app-index-v32.html', root/'app-index-v33.html')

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
# index-v28.js
# =====================================================================

patch(src/'index-v28.js', [
    # 1. Bounds block markers move to index-v28 (BEGIN + END).
    ("SBL Mini DRO Bounds (index-v27, v3.1.1, Dec 12 2026)",
     "SBL Mini DRO Bounds (index-v28, v3.1.1, Dec 12 2026)", 2),
    # 2. The visitsbldesigns handler joins the SBL open-external
    #    handlers, right after sblfeedback, in the same pattern.
    ("""  socket.on("sblfeedback", function(data) {
    const {
      shell
    } = require('electron')
    shell.openExternal('https://github.com/struckbylightningpa-creator/OpenBuilds-CONTROL/issues/new')
  });
""",
     """  socket.on("sblfeedback", function(data) {
    const {
      shell
    } = require('electron')
    shell.openExternal('https://github.com/struckbylightningpa-creator/OpenBuilds-CONTROL/issues/new')
  });

  // v3.1.1 fourth pass (Dennis, Dec 12 2026 17:05 EST): the
  // "Visit / SBL Designs" ribbon button is restored, repointed at
  // Dennis's own website. Its previous incarnation emitted the
  // removed 'openbuilds' event and opened the OpenBuilds website;
  // this handler opens sbldesigns.art and nothing else.
  socket.on("visitsbldesigns", function(data) {
    const {
      shell
    } = require('electron')
    shell.openExternal('https://sbldesigns.art')
  });
""", 1),
])

# =====================================================================
# app-index-v33.html
# =====================================================================

patch(root/'app-index-v33.html', [
    # 1. The removal comment is replaced by the restored button
    #    group: identical markup, logo face, caption and Visit
    #    title as before the removal -- only the emit changed.
    ("""              <!-- v3.1.1 (Dennis, Dec 12 2026): the "Visit / SBL Designs"
                   button was removed -- despite its SBL face, its click
                   emitted 'openbuilds' and opened the OpenBuilds
                   website, and the OpenBuilds links were ordered out
                   of the program. -->""",
     """              <!-- v3.1.1 (Dennis, Dec 12 2026 17:05 EST): the "Visit /
                   SBL Designs" button is restored, repointed: it now
                   emits 'visitsbldesigns' and opens Dennis's own
                   website, sbldesigns.art. (Its earlier form emitted
                   'openbuilds' and was removed with the OpenBuilds
                   links; the button itself was always his.) -->
              <div class="group">
                <button class="ribbon-button" onclick="socket.emit('visitsbldesigns', true);">
                  <span class="icon">
                    <img src="img/sbl-logo.jpg" style="height:38px;border-radius:6px;">
                  </span>
                  <span class="caption">SBL Designs</span>
                </button>
                <span class="title">Visit</span>
              </div>""", 1),
])

print('PATCH-V311-VISIT-OK')
