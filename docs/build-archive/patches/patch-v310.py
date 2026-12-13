import pathlib, shutil, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
src = root / 'src'

def copy(a, b):
    shutil.copyfile(a, b)
    print('copied', a, '->', b)

# v3.1 bases on the shipped v3.0.0 sources (hash-verified against the
# deployed laptop set before this script was written).
copy(src/'index-v23.js', src/'index-v24.js')
copy(src/'main-v14.js', src/'main-v15.js')
copy(src/'jog-v2.js', src/'jog-v3.js')
copy(src/'minidro-v1.html', src/'minidro-v2.html')
copy(src/'package-v3.0.json', src/'package-v3.1.json')
copy(root/'app-index-v29.html', root/'app-index-v30.html')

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
# index-v24.js — server: job progress block, units sync, minimize popup
# =====================================================================

job_progress_block = r'''
// --- SBL Job Progress (index-v24, v3.1, Dec 12 2026) BEGIN ----------
// One progress record for the whole app, computed from the numbers
// the sender already tracks: the executed pointer (resumeExecuted-
// Pointer: queuePointer minus the in-flight sent buffer) against the
// loaded queue's total lines, and jobStartTime for the clock. The
// frontend update loop refreshes status.job from these every 100 ms,
// so every status consumer (the Mini DRO today, the tablet later)
// reads the same percent and the same pace estimate. Percent is exact
// (executed / total). Time left is a pace estimate: elapsed / fraction
// done - elapsed; the display shows it with a "~". It is null until
// at least one line has executed, and 0 once the queue is done.
function sblJobProgressCompute(executed, total, jobStartTime, now) {
  var progress = {
    active: false,
    executed: 0,
    total: 0,
    percent: 0,
    elapsedMs: 0,
    etaMs: null
  };
  if (typeof total !== 'number' || !(total > 0)) {
    return progress;
  }
  if (typeof jobStartTime !== 'number' || !(jobStartTime > 0)) {
    return progress;
  }
  var done = (typeof executed === 'number' && executed > 0) ? Math.floor(executed) : 0;
  if (done > total) {
    done = total;
  }
  progress.active = true;
  progress.executed = done;
  progress.total = total;
  progress.percent = (done / total) * 100;
  progress.elapsedMs = Math.max(0, now - jobStartTime);
  if (done >= total) {
    progress.etaMs = 0;
  } else if (done > 0) {
    progress.etaMs = Math.round((progress.elapsedMs / (done / total)) - progress.elapsedMs);
    if (progress.etaMs < 0) {
      progress.etaMs = 0;
    }
  }
  return progress;
}

function sblRefreshJobProgress() {
  try {
    status.job = sblJobProgressCompute(resumeExecutedPointer(), gcodeQueue.length, jobStartTime, Date.now());
  } catch (jobProgressErr) {}
}
// --- SBL Job Progress (index-v24, v3.1, Dec 12 2026) END ------------
'''

patch(src/'index-v24.js', [
    # 1. Mini DRO default height grows a touch for the new job line
    #    (persisted bounds still win when they exist).
    ("""    width: 288,
    height: 288,""",
     """    width: 288,
    height: 316,""", 1),
    # 2. Job progress block right after the Projects/Mini DRO wiring.
    ("// --- Projects + Carve Database wiring (index-v23, v3.0, Dec 11 2026) END ---",
     "// --- Projects + Carve Database wiring (index-v23, v3.0, Dec 11 2026) END ---" + job_progress_block, 1),
    # 3. status literal: comms gains displayUnits; a job block follows.
    ("""    alarm: ""
  },
  interface: {""",
     """    alarm: "",
    // SBL v3.1: the MAIN window's units choice ('mm' / 'in'), reported
    // by the frontend (jog.js mmMode/inMode emit setDisplayUnits) so
    // every other status consumer -- the Mini DRO above all -- mirrors
    // the main DRO instead of guessing. Defaults to mm until the main
    // window reports in (it does on load).
    displayUnits: "mm"
  },
  // SBL v3.1: live job progress (see sblJobProgressCompute above);
  // refreshed by the frontend update loop before every broadcast.
  job: {
    active: false,
    executed: 0,
    total: 0,
    percent: 0,
    elapsedMs: 0,
    etaMs: null
  },
  interface: {""", 1),
    # 4. Refresh the progress record on every status broadcast tick.
    ("""    resumeRestoreAvailability();
    io.sockets.emit("status", status);""",
     """    resumeRestoreAvailability();
    sblRefreshJobProgress();
    io.sockets.emit("status", status);""", 1),
    # 5. Units-sync socket handler, beside the Mini DRO handlers.
    ("""  socket.on('toggleMiniDro', function() {
    toggleMiniDroWindow();
  });""",
     """  socket.on('toggleMiniDro', function() {
    toggleMiniDroWindow();
  });

  // SBL v3.1: the main frontend reports its units choice here (on
  // load and on every mm/inch toggle) so the broadcast -- and with it
  // the Mini DRO -- mirrors the main window's DRO units.
  socket.on('setDisplayUnits', function(units) {
    if (units === 'in' || units === 'mm') {
      status.comms.displayUnits = units;
    }
  });""", 1),
    # 6. Auto-popup: minimizing the main window raises the Mini DRO.
    ("""      jogWindow.once('ready-to-show', () => {""",
     """      // SBL v3.1 (Dennis, Dec 12 2026): minimizing the main window
      // pops the Mini DRO up automatically, so position and job
      // progress stay visible in a corner while the big window is out
      // of the way. Restoring the main window leaves the Mini DRO
      // exactly as it is.
      jogWindow.on('minimize', function() {
        showMiniDroWindow();
      });

      jogWindow.once('ready-to-show', () => {""", 1),
])

# =====================================================================
# main-v15.js — build label only
# =====================================================================

patch(src/'main-v15.js', [
    ('var SBL_BUILD_LABEL = "Struck By Lightning v3.0.0";',
     'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.0";', 1),
])

# =====================================================================
# jog-v3.js — report the units choice to the server
# =====================================================================

units_report_block = r'''
// SBL (jog-v3, v3.1, Dec 12 2026): tell the server the main window's
// units choice so the Mini DRO mirrors this window's DRO. (The Dec 12
// defect: the Mini DRO showed mm while Dennis works in inches -- it
// had no way to learn the app's setting.) mmMode()/inMode() report on
// every toggle AND on startup (the document-ready block below runs
// one of them), and the connect listener re-reports after a
// reconnect, so the server's copy can never go stale.
function sblReportDisplayUnits() {
  try {
    if (typeof socket !== 'undefined' && socket && socket.emit) {
      socket.emit('setDisplayUnits', unit);
    }
  } catch (unitsReportErr) {}
}

if (typeof socket !== 'undefined' && socket && socket.on) {
  socket.on('connect', function() {
    sblReportDisplayUnits();
  });
}

'''

patch(src/'jog-v3.js', [
    ("""function mmMode() {
  unit = "mm";
  localStorage.setItem('unitsMode', unit);""",
     """function mmMode() {
  unit = "mm";
  localStorage.setItem('unitsMode', unit);
  sblReportDisplayUnits();""", 1),
    ("""function inMode() {
  unit = "in";
  localStorage.setItem('unitsMode', unit);""",
     """function inMode() {
  unit = "in";
  localStorage.setItem('unitsMode', unit);
  sblReportDisplayUnits();""", 1),
    ("function cancelJog() {",
     units_report_block + "function cancelJog() {", 1),
])

# =====================================================================
# minidro-v2.html — units mirror + job progress line
# =====================================================================

patch(src/'minidro-v2.html', [
    # Slightly smaller axis digits so the job line fits the panel.
    ("""    font-size: 52px;""",
     """    font-size: 46px;""", 1),
    # Job line styling, after the feed label styles.
    ("""  #feedBox { padding-top: 8px; }""",
     """  #jobLine {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    padding-top: 7px;
    font-size: 18px;
  }
  #jobPct { font-weight: bold; font-size: 22px; }
  #jobEta { color: #aaa; }
  #feedBox { padding-top: 8px; }""", 1),
    # The job line itself, between the axes and the feed box.
    ("""  <div id="feedBox">""",
     """  <div id="jobLine"><span id="jobPct">--%</span><span id="jobEta">-- left</span></div>

  <div id="feedBox">""", 1),
    # Element handles.
    ("""  var feed = document.getElementById('feed');""",
     """  var jobPct = document.getElementById('jobPct');
  var jobEta = document.getElementById('jobEta');
  var feed = document.getElementById('feed');""", 1),
    # ETA formatting (pace estimate, shown with a "~").
    ("""  socket.on('status', function(data) {""",
     """  function fmtEta(ms) {
    if (ms === null || ms === undefined || isNaN(ms)) {
      return '-- left';
    }
    var totalSec = Math.round(ms / 1000);
    var h = Math.floor(totalSec / 3600);
    var m = Math.floor((totalSec % 3600) / 60);
    if (h > 0) {
      return '~' + h + 'h ' + ('0' + m).slice(-2) + 'm left';
    }
    if (m > 0) {
      return '~' + m + 'm left';
    }
    return '~<1m left';
  }

  socket.on('status', function(data) {""", 1),
    # Units: mirror the main window (the v1 defect fix) + job line.
    ("""    var units = (data.machine && data.machine.units) ? data.machine.units : 'mm';
    var isInch = (units === 'inch' || units === 'in' || units === 20);
    var unitLabel = isInch ? 'in' : 'mm';""",
     """    // v3.1 (Dec 12 2026): units mirror the MAIN window's choice. The
    // server broadcasts it as comms.displayUnits (reported by the
    // main frontend on load and on every mm/inch toggle); positions
    // on the status stream are always mm, so inch mode converts
    // here. (v1 read a machine.units field that does not exist -- it
    // always fell back to mm. That was the Dec 12 defect.)
    var units = (data.comms && data.comms.displayUnits) ? data.comms.displayUnits : null;
    if (units !== 'in' && units !== 'mm') {
      try { units = localStorage.getItem('unitsMode'); } catch (unitsErr) { units = null; }
    }
    var isInch = (units === 'in');
    var unitLabel = isInch ? 'in' : 'mm';""", 1),
    # Job progress line update at the end of the status handler.
    ("""    // Reflect the machine's feed override unless the user is dragging.""",
     """    // Job progress line (v3.1): percent is exact (executed vs
    // total lines, computed by the server); time left is the pace
    // estimate with a "~". No job running: dashes, never stale
    // numbers.
    var job = data.job ? data.job : null;
    if (job && job.active && job.total > 0) {
      jobPct.textContent = Math.round(job.percent) + '%';
      jobEta.textContent = fmtEta(job.etaMs);
    } else {
      jobPct.textContent = '--%';
      jobEta.textContent = '-- left';
    }
    // Reflect the machine's feed override unless the user is dragging.""", 1),
])

# =====================================================================
# package-v3.1.json + app-index-v30.html — stamps + button label
# =====================================================================

patch(src/'package-v3.1.json', [
    ('"version": "3.0.0"', '"version": "3.1.0"', 1),
])

patch(root/'app-index-v30.html', [
    ('Struck By Lightning build v3.0.0', 'Struck By Lightning build v3.1.0', 1),
    ('Struck By Lightning v3.0.0', 'Struck By Lightning v3.1.0', 1),
    # Dennis, Dec 12 2026: the button reads "Mini Digital Readout"
    # in full -- no "DRO" abbreviation.
    ('<span class="caption">Mini<br>DRO</span>',
     '<span class="caption">Mini Digital<br>Readout</span>', 1),
])

print('PATCH-V310-OK')
