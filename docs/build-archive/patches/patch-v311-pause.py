import pathlib, shutil, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
src = root / 'src'

def copy(a, b):
    shutil.copyfile(a, b)
    print('copied', a, '->', b)

# v3.1.1 second pass (Dennis, Dec 12 2026 16:40-16:43 EST): the Mini
# DRO gains Pause AND Resume (reversing the Dec 11 no-buttons ruling
# for those two only -- still no Stop), its menu bar is removed, and
# the height fix grows to fit the new button row. Version stays
# 3.1.1: index-v26.js + minidro-v4.html replace index-v25/minidro-v3
# in the (not yet deployed) v3.1.1 set; main-v16, app-index-v31 and
# package-v3.1.1.json are unchanged.
copy(src/'index-v25.js', src/'index-v26.js')
copy(src/'minidro-v3.html', src/'minidro-v4.html')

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
# index-v26.js
# =====================================================================

patch(src/'index-v26.js', [
    # 1. The Mini DRO header comment: the Dec 11 no-buttons ruling
    #    was reversed by Dennis on Dec 12 -- record the new ruling.
    ("""// A small always-on-top window (~3in x 3in) showing the X/Y/Z work
// position and a feed-override slider — Dennis's ruling: NO hold /
// resume buttons (the PC sits beside the machine; the physical
// e-stop is the hold that matters). It loads app/minidro.html from
// this same web server; position arrives on the normal status
// stream. Bounds persist across launches in minidro-bounds.json.""",
     """// A small always-on-top window (~3in x 3in) showing the X/Y/Z work
// position and a feed-override slider. The Dec 11 2026 ruling was
// NO hold / resume buttons; Dennis REVERSED it Dec 12 2026 (16:40 /
// 16:43 EST, still inside v3.1.1): the panel now carries Pause AND
// Resume, emitting the exact socket events the main window's own
// ribbon buttons emit ('pause' / 'resume'), so both windows drive
// the one server-side pause() / unpause() path. Still NO stop
// control. It loads app/minidro.html from this same web server;
// position arrives on the normal status stream. Bounds persist
// across launches in minidro-bounds.json.""", 1),
    # 2. Bounds block markers move to index-v26 (BEGIN + END).
    ("SBL Mini DRO Bounds (index-v25, v3.1.1, Dec 12 2026)",
     "SBL Mini DRO Bounds (index-v26, v3.1.1, Dec 12 2026)", 2),
    # 3. Bounds comment: the fit math with the button row added and
    #    the menu bar gone.
    ("""// Fix: the default height is 372, the window minimum is 344 (a ~311
// px viewport floor, always above the content), and saved bounds run
// through the migration below: a saved height under the 344 minimum
// is raised to the 372 default, while width and position are kept
// exactly as saved. The raised height then persists through the
// existing moved/resized save, so the migration runs once.""",
     """// The Pause/Resume button row added later the same day (Dennis,
// 16:40/16:43 EST) brings the content to ~354 px of viewport, and
// the window's menu bar is removed outright (his 16:42 order: no
// File/Edit/View/Window/Help on this window), so the window chrome
// is title bar + borders only (~33 px). Fix: the default height
// is 428 (~395 px of viewport, ~41 px of slack over the content),
// the window minimum is 400 (a ~367 px viewport floor, always
// above the content), and saved bounds run through the migration
// below: a saved height under the 400 minimum is raised to the 428
// default, while width and position are kept exactly as saved.
// The raised height then persists through the existing
// moved/resized save, so the migration runs once.""", 1),
    # 4. The new heights.
    ("var SBL_MINIDRO_DEFAULT_HEIGHT = 372;",
     "var SBL_MINIDRO_DEFAULT_HEIGHT = 428;", 1),
    ("var SBL_MINIDRO_MIN_HEIGHT = 344;",
     "var SBL_MINIDRO_MIN_HEIGHT = 400;", 1),
    # 5. Window options: auto-hide the menu bar (second layer; the
    #    menu itself is removed in step 6).
    ("""    alwaysOnTop: true,
    resizable: true,
    title: 'SBL Mini DRO',""",
     """    alwaysOnTop: true,
    autoHideMenuBar: true,
    resizable: true,
    title: 'SBL Mini DRO',""", 1),
    # 6. Remove the Mini DRO window's menu outright. Main window
    #    menus are untouched.
    ("""  miniDroWindow = new BrowserWindow(miniDroOptions);
  miniDroWindow.loadURL('http://localhost:' + config.webPort + '/minidro.html');""",
     """  miniDroWindow = new BrowserWindow(miniDroOptions);
  // v3.1.1 (Dennis, Dec 12 2026 16:42 EST): this window shows NO
  // menu bar -- no File / Edit / View / Window / Help. setMenu(null)
  // removes the menu outright (autoHideMenuBar in the options above
  // is the second layer); the main window's menus are untouched.
  miniDroWindow.setMenu(null);
  miniDroWindow.setMenuBarVisibility(false);
  miniDroWindow.loadURL('http://localhost:' + config.webPort + '/minidro.html');""", 1),
])

# =====================================================================
# minidro-v4.html -- Pause + Resume buttons
# =====================================================================

patch(src/'minidro-v4.html', [
    # 1. Button styles, between the job line and the feed box rules.
    ("""  #jobEta { color: #aaa; }
  #feedBox { padding-top: 8px; }""",
     """  #jobEta { color: #aaa; }
  #pauseBox {
    display: flex;
    gap: 8px;
    padding-top: 8px;
  }
  #pauseBox button {
    flex: 1;
    height: 48px;
    font-size: 20px;
    font-weight: bold;
    letter-spacing: 1px;
    color: #f0f0f0;
    background: #b9770e;
    border: 1px solid #555;
    border-radius: 6px;
    cursor: pointer;
  }
  #pauseBox button:disabled {
    background: #3a3a3a;
    color: #888;
    cursor: default;
  }
  #pauseBox button.paused {
    background: #96281b;
    color: #ffd9d0;
  }
  #resumeBtn:not(:disabled) {
    background: #1e8449;
  }
  #feedBox { padding-top: 8px; }""", 1),
    # 2. The buttons themselves, between the job line and the feed box.
    ("""  <div id="jobLine"><span id="jobPct">--%</span><span id="jobEta">-- left</span></div>

  <div id="feedBox">""",
     """  <div id="jobLine"><span id="jobPct">--%</span><span id="jobEta">-- left</span></div>

  <div id="pauseBox">
    <button id="pauseBtn" type="button" disabled>Pause</button>
    <button id="resumeBtn" type="button" disabled>Resume</button>
  </div>

  <div id="feedBox">""", 1),
    # 3. Element references.
    ("""  var feed = document.getElementById('feed');
  var feedVal = document.getElementById('feedVal');""",
     """  var feed = document.getElementById('feed');
  var feedVal = document.getElementById('feedVal');
  var pauseBtn = document.getElementById('pauseBtn');
  var resumeBtn = document.getElementById('resumeBtn');""", 1),
    # 4. Button state follows the status broadcast, right after the
    #    job progress block inside the status handler.
    ("""    var job = data.job ? data.job : null;
    if (job && job.active && job.total > 0) {
      jobPct.textContent = Math.round(job.percent) + '%';
      jobEta.textContent = fmtEta(job.etaMs);
    } else {
      jobPct.textContent = '--%';
      jobEta.textContent = '-- left';
    }""",
     """    var job = data.job ? data.job : null;
    if (job && job.active && job.total > 0) {
      jobPct.textContent = Math.round(job.percent) + '%';
      jobEta.textContent = fmtEta(job.etaMs);
    } else {
      jobPct.textContent = '--%';
      jobEta.textContent = '-- left';
    }
    // Pause / Resume button state (v3.1.1, Dennis Dec 12 2026):
    // mirrors the main window -- Pause is live only while a job is
    // actually playing (the server's pause() gates on
    // connectionStatus == 3, "playing"); while paused, Pause shows
    // PAUSED and Resume is live; with no job running, neither is.
    var isPaused = !!(data.comms && data.comms.paused);
    var isPlaying = !!(data.comms && data.comms.connectionStatus === 3);
    if (isPaused) {
      pauseBtn.disabled = true;
      pauseBtn.textContent = 'PAUSED';
      pauseBtn.className = 'paused';
      resumeBtn.disabled = false;
    } else if (job && job.active && job.total > 0 && isPlaying) {
      pauseBtn.disabled = false;
      pauseBtn.textContent = 'Pause';
      pauseBtn.className = '';
      resumeBtn.disabled = true;
    } else {
      pauseBtn.disabled = true;
      pauseBtn.textContent = 'Pause';
      pauseBtn.className = '';
      resumeBtn.disabled = true;
    }""", 1),
    # 5. Click handlers: the main window's exact emits.
    ("""  feed.addEventListener('input', function() {
    feedDragging = true;
    var v = parseInt(feed.value, 10);
    if (isNaN(v)) {
      return;
    }
    feedVal.textContent = v + '%';
    socket.emit('feedOverride', v);
  });""",
     """  feed.addEventListener('input', function() {
    feedDragging = true;
    var v = parseInt(feed.value, 10);
    if (isNaN(v)) {
      return;
    }
    feedVal.textContent = v + '%';
    socket.emit('feedOverride', v);
  });

  // Pause / Resume (v3.1.1, Dennis Dec 12 2026 16:40/16:43 EST --
  // reversing his Dec 11 no-buttons ruling for these two only):
  // the buttons emit the EXACT socket events the main window's own
  // Pause Job / Resume Job ribbon buttons emit (app/index.html:
  // socket.emit('pause', true) / socket.emit('resume', true)). The
  // server routes them to the same pause() / unpause() -- Grbl feed
  // hold '!' / cycle start '~', the same comms.paused / runStatus
  // bookkeeping -- so a pause or resume from this panel is
  // indistinguishable from one on the main window, and the job
  // afterwards resumes through the normal flow. This is pause /
  // resume of a RUNNING job only -- never the stopped-job resume
  // engine, and there is still no Stop control here.
  pauseBtn.addEventListener('click', function() {
    socket.emit('pause', true);
  });
  resumeBtn.addEventListener('click', function() {
    socket.emit('resume', true);
  });""", 1),
])

print('PATCH-V311-PAUSE-OK')
