process.env.ELECTRON_DISABLE_SECURITY_WARNINGS = '1';

process.on('uncaughtException', function(err) {
  //showErrorDialog(err, attempts = 2) // make two attempts to show an uncaughtException in a dialog
  if (DEBUG) {
    debug_log(err)
  } else {
    console.log(err);
  }
})

function showErrorDialog(err, attempts) {
  console.error('Attempting to show an error dialog.')
  if (!attempts) return;
  try {
    let options = {
      type: 'error',
      buttons: ['OK'],
      title: 'Error',
      message: `An error occured.`,
      detail: `${err.message}\r\r\rIf you feel this shouldn't be happening, please report it at:\r\rhttps://github.com/OpenBuilds/OpenBuilds-CONTROL/issues`,
    };
    let window = BrowserWindow.getFocusedWindow()
    dialog.showMessageBoxSync(window, options)
  } catch (e) {
    console.error(`An error occurred trying show an error, ho-boy. ${e}. We'll try again ${attempts} more time(s).`)
    setTimeout(() => {
      showErrorDialog(err, --attempts)
    }, millisecondDelay = 2000);
  }
}

// To see console.log output run with `DEBUGCONTROL=true electron .` or set environment variable for DEBUGCONTROL=true
// debug_log debug overhead
DEBUG = false;
if (process.env.DEBUGCONTROL) {
  DEBUG = true;
  console.log("Console Debugging Enabled")
}

function debug_log() {
  if (DEBUG) {
    console.log.apply(this, arguments);
  }
} // end Debug Logger

debug_log("Starting SBL Mission Control v" + require('./package').version)

var config = {};
config.webPorts = [3000, 3020, 3200, 3220]
config.webPortIdx = 0;
config.nextWebPort = function() {
  config.webPort = config.webPorts[config.webPortIdx]
  config.webPortIdx++
  if (config.webPortIdx == config.webPorts.length) {
    throw new Error(`No ports were available to start the http server.\r\rWe tried ports ${config.webPorts.join(",")}.`);
  }
  return config.webPort;
}
config.webPort = process.env.WEB_PORT || config.nextWebPort();
config.posDecimals = process.env.DRO_DECIMALS || 3;
config.grblWaitTime = 0.5;


var express = require("express");
var app = express();
var http = require("http").Server(app);
var https = require('https');

//var ioServer = require('socket.io');
const {
  Server: ioServer
} = require('socket.io');

var io = new ioServer();

var fs = require('fs');
var path = require("path");
const join = require('path').join;
const {
  mkdirp
} = require('mkdirp')


//const drivelist = require('drivelist'); // removed in 1.0.350 due to Drivelist stability issues

// FluidNC test
var fluidncConfig = "";
// FluidNC end test

app.use(express.static(path.join(__dirname, "app")));
//app.use(express.limit('200M'));

app.use(function setCommonHeaders(req, res, next) {
  res.set("Access-Control-Allow-Private-Network", "true");
  next();
});

app.all('/*', function(req, res, next) {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "X-Requested-With");
  res.header("Access-Control-Allow-Private-Network", "true");
  next();
});


// Interface firmware flash
app.post('/uploadCustomFirmware', (req, res) => {
  // 'firmwareBin' is the name of our file input field in the HTML form
  let upload = multer({
    storage: storage
  }).single('firmwareBin');

  upload(req, res, function(err) {
    // req.file contains information of uploaded file
    // req.body contains information of text fields, if there were any

    if (err instanceof multer.MulterError) {
      return res.send(err);
    } else if (err) {
      return res.send(err);
    }

    // Display uploaded image for user validation
    firmwareImagePath = req.file.path;
    res.send(req.file.path);
  });
});
// end Interface Firmware flash


//Note when renewing Convert zerossl cert first `openssl.exe rsa -in domain-key.key -out domain-key.key`
// fix error:    App threw an error during load
//               Error: error:06000066:public key routines:OPENSSL_internal:DECODE_ERROR

var httpsOptions = {
  key: fs.readFileSync(path.join(__dirname, 'privkey1.pem')),
  cert: fs.readFileSync(path.join(__dirname, 'fullchain1.pem'))
};

const httpsserver = https.createServer(httpsOptions, app).listen(3001, function() {
  debug_log('https: listening on:' + ip.address() + ":3001");
});

const httpserver = http.listen(config.webPort, '0.0.0.0', httpServerSuccess).on('error', httpServerError);

function httpServerSuccess() {
  debug_log('http:  listening on:' + ip.address() + ":" + config.webPort);
  if (jogWindow) {
    jogWindow.loadURL(`http://localhost:${config.webPort}/`);
  }
}

function httpServerError(error) {
  // If unable to start (port in use) - try next port in array from config.nextWebPort()
  console.error(error.message);
  httpserver.listen(config.nextWebPort());
}

io.attach(httpserver);
io.attach(httpsserver);

const grblStrings = require("./grblStrings.js");

// Serial
const {
  SerialPort
} = require('serialport')
const {
  ReadlineParser
} = require('@serialport/parser-readline')



// telnet
const net = require('net');
var ip = require("ip");
const Evilscan = require('evilscan');

var md5 = require('md5');
var crypto = require('crypto'); // Duplicate-Job Guard (index-v19): SHA-256 content fingerprints
var _ = require('lodash');
var formidable = require('formidable')
var lastsentuploadprogress = 0;

// Electron app
const electron = require('electron');
const electronApp = electron.app;

electronApp.setAppUserModelId("openbuilds.control")

const {
  dialog
} = require('electron')
// Software-GL (SBL, Dec 7 2026; default-on in this build, Dec 8 2026):
// on machines whose GPU / driver cannot give Chromium a WebGL context
// at all (ancient cards on legacy drivers - the 3D viewer then errors
// 'WebGL not supported'), routing rendering through ANGLE + SwiftShader
// (CPU software rendering) makes WebGL work. Probed on Dennis's shop PC
// Dec 8 2026: GeForce 210 gives NO WebGL context with the stock GPU
// switches, and a full SwiftShader context with these. This used to be
// opt-in via CONTROL_SOFTWARE_GL=1, but that variable did not reliably
// reach the launched process (the Dec 8 launch ran without it, WebGL
// failed, and upstream code hid the Viewer tab). This test build is
// specific to that PC, so software GL is now the default; setting
// CONTROL_SOFTWARE_GL=0 explicitly opts back into the stock switches.
if (process.env.CONTROL_SOFTWARE_GL != '0') {
  electronApp.commandLine.appendSwitch('ignore-gpu-blacklist')
  electronApp.commandLine.appendSwitch('use-angle', 'swiftshader')
  electronApp.commandLine.appendSwitch('disable-gpu-sandbox')
} else {
  electronApp.commandLine.appendSwitch('ignore-gpu-blacklist')
  electronApp.commandLine.appendSwitch('enable-gpu-rasterization')
  electronApp.commandLine.appendSwitch('enable-zero-copy')
}

// SBL (index-v15): no-GPU-process variant, built for Dennis's A/B test
// Dec 8 2026. Paired CPU samples on the same carve: minimized (smooth)
// GPU process 0% / total 15-28%; maximized (stuttering) GPU process
// 169% / total 99% - Chromium's GPU process software-rasterizes the
// whole window on this blocklisted GeForce 210 and starves the G-code
// streamer's timing. Disabling hardware acceleration removes the GPU
// process entirely; compositing folds into the renderer. The GL switch
// block above is inert in this mode. Known trade-off: WebGL (the 3D
// viewer) is expected to be unavailable in this variant.
electronApp.disableHardwareAcceleration()

if (isElectron()) {
  debug_log("Local User Data: " + electronApp.getPath('userData'))
}

const BrowserWindow = electron.BrowserWindow;
const Tray = electron.Tray;
const nativeImage = require('electron').nativeImage
const Menu = require('electron').Menu
var forceQuit

var appIcon = null,
  jogWindow = null,
  mainWindow = null
// ---------------------------------------------------------------------------
// SBL v3.1.1 (Dennis, Dec 12 2026): the OpenBuilds auto-updater
// plumbing is REMOVED -- no updater require, no update event
// wiring, no update socket hooks (cut further below). SBL builds
// ship as verified file sets; the
// in-program update finder Dennis asked for is a separate v3.2
// item and does not reuse any of this code.
// ---------------------------------------------------------------------------

if (isElectron()) {
  var uploadsDir = electronApp.getPath('userData') + '/upload/';
} else {
  var uploadsDir = process.env.APPDATA || (process.platform == 'darwin' ? process.env.HOME + 'Library/Preferences' : '/var/local')
}

// ---------------------------------------------------------------------------
// E-Stop Job Resume — contributed by Dennis Schall (Struck by Lightning
// Designs), https://github.com/struckbylightningpa-creator
// While a job runs, the queued G-code and the count of CONFIRMED EXECUTED
// lines (sent minus still buffered in Grbl) are banked to disk. An e-stop,
// a crash, or a power cut can no longer take the job with it: afterwards
// the operator homes the machine, re-zeros (e.g. a fresh bit), and resumes
// from the last safe retract with the modal state rebuilt. Re-entry moves
// X, then Y, then Z — axis by axis, never a diagonal sweep.
// ---------------------------------------------------------------------------
var resumeEngine = null;
try {
  resumeEngine = require('./resume-engine.js');
} catch (resumeEngineErr) {
  debug_log('E-Stop Job Resume engine unavailable: ' + resumeEngineErr.message);
}
var resumeStateDir = isElectron() ? electronApp.getPath('userData') : (process.env.APPDATA || process.env.HOME || '/tmp');
var resumeStateFile = path.join(resumeStateDir, 'job-resume-state.json');
var resumeQueueFile = path.join(resumeStateDir, 'job-resume-queue.txt');
var resumeJobMeta = null; // {fileName, total, startedAt} for the job being captured
var resumeRestored = false;

// --- Per-file resume banks / suspended-job library (index-v16, Dec 8 2026)
// Dennis's scenario: carve file A, stop it, carve file B, come back to A
// and resume exactly where A left off. Until now the bank held ONE job:
// starting another job overwrote it, and the frontend had to prompt to
// discard it. Now the bank being replaced is automatically SHELVED into a
// per-file store (metadata in job-resume-banks.json, one queue file per
// bank next to it) and promoted back to the active bank when its file is
// loaded again. The active bank files above stay the single live bank, so
// every existing mechanism (async coalesced writes, generation discipline,
// resumeLastJob reading those files) is untouched.
// Bank key: file name + file size when the size is known (Dennis names
// many carves identically, e.g. "3D roughing", and the stored G-code line
// content makes the resume itself safe; the size keeps same-named exports
// apart). Name-only fallback when no size ever reached the backend.
var resumeBanksFile = path.join(resumeStateDir, 'job-resume-banks.json');
var resumeJobLogFile = path.join(resumeStateDir, 'job-log.json');
// --- Projects + Carve Database wiring (index-v23, v3.0, Dec 11 2026) BEGIN ---
// The engine lives in projects-engine.js (same folder as this file);
// its SQLite driver is vendored in sbl-sqljs/. Design (fully ruled by
// Dennis, Dec 9-11 2026): v21-projects-design-draft.md. If the engine
// fails to start, Projects is simply unavailable — job control is
// never affected.
var projectsEngine = null;
try {
  projectsEngine = require('./projects-engine.js').createEngine();
  projectsEngine.init({
    stateDir: resumeStateDir,
    log: function(projectsLogMsg) {
      debug_log(projectsLogMsg);
    }
  }).then(function() {
    projectsPublishStatus();
  }).catch(function(projectsInitErr) {
    debug_log('[Projects] engine failed to start: ' + projectsInitErr.message);
    projectsEngine = null;
  });
} catch (projectsRequireErr) {
  debug_log('[Projects] engine unavailable: ' + projectsRequireErr.message);
  projectsEngine = null;
}

// --- SBL In-Program Updater (index-v32, v3.2.0, Dec 13 2026) BEGIN ----
// Dennis's ask (Dec 12 2026 ~16:44 EST): "in the main program, can we
// have a function to find updates in the git?" -- check automatically,
// then download; install stays on his tap and is locked out while a
// job runs. The download/install window is modeled on OBS Studio's
// updater (Dennis, Dec 13 2026 ~12:53 EST, with his screenshot): a
// status line, a progress bar, Hide Log / Cancel buttons, and a
// scrolling log listing every file as it comes down. The engine lives
// in sbl-updater.js (same folder as this file); releases are GitHub
// releases on Dennis's fork carrying sbl-update-manifest.json. If the
// module fails to load, the updater is simply unavailable -- job
// control is never affected.
var sblUpdater = null;
try {
  sblUpdater = require('./sbl-updater.js').createUpdater({
    appDir: __dirname,
    userDataDir: resumeStateDir,
    currentVersion: require('./package').version,
    isElectron: isElectron(),
    getStatus: function() {
      return status;
    },
    getWebPort: function() {
      return config.webPort;
    },
    getElectron: function() {
      try {
        return {
          app: electronApp,
          BrowserWindow: BrowserWindow
        };
      } catch (sblUpdElectronErr) {
        return null;
      }
    },
    emit: function(sblUpdEvt, sblUpdData) {
      io.sockets.emit(sblUpdEvt, sblUpdData);
    },
    log: function(sblUpdMsg) {
      debug_log(sblUpdMsg);
    }
  });
} catch (sblUpdaterErr) {
  debug_log('[Updater] unavailable: ' + sblUpdaterErr.message);
  sblUpdater = null;
}
// --- SBL In-Program Updater (index-v32, v3.2.0, Dec 13 2026) END ------

// Mirror the active project run into the broadcast status so the
// frontend (e.g. the startup recovery prompt) can name the project
// and step a banked job belongs to.
function projectsPublishStatus() {
  try {
    status.comms.projectsActive = (projectsEngine && projectsEngine.getActiveRunInfo) ? projectsEngine.getActiveRunInfo() : null;
  } catch (projectsStatusErr) {}
}

// Record a project step's outcome when a job ends. On a genuine
// finish this runs BEFORE resumeCaptureClear() deletes the queue
// snapshot: an armed wizard capture reads that snapshot to save the
// surfacing pass as the project's flatten step (design Q5).
function projectsNoteStepOutcome(outcome, totalElapsedMs) {
  if (!projectsEngine || !resumeJobMeta) {
    return;
  }
  try {
    if (outcome === 'finished' && projectsEngine.wizardCaptureArmed()) {
      try {
        var wizardQueueText = fs.existsSync(resumeQueueFile) ? fs.readFileSync(resumeQueueFile, 'utf8') : '';
        if (wizardQueueText) {
          var wizardSaved = projectsEngine.noteWizardJobFinished(wizardQueueText);
          if (wizardSaved) {
            io.sockets.emit('projectsWizardStepSaved', {
              id: wizardSaved.projectId,
              ok: true,
              fileName: wizardSaved.fileName
            });
          }
        }
      } catch (wizardCaptureErr) {
        debug_log('[Projects] wizard capture failed: ' + wizardCaptureErr.message);
      }
    }
    projectsEngine.noteStepOutcome({
      fileName: String(resumeJobMeta.fileName || '').replace(/(\s\(resumed\))+$/, ''),
      fileSize: (typeof resumeJobMeta.fileSize === 'number') ? resumeJobMeta.fileSize : null,
      outcome: outcome,
      elapsedMs: (typeof totalElapsedMs === 'number') ? totalElapsedMs : null
    });
    projectsPublishStatus();
  } catch (projectsOutcomeErr) {
    debug_log('[Projects] step outcome recording failed: ' + projectsOutcomeErr.message);
  }
}

// --- Mini DRO window (design section 6.2, index-v23, v3.0) ----------
// A small always-on-top window (~3in x 3in) showing the X/Y/Z work
// position and a feed-override slider. The Dec 11 2026 ruling was
// NO hold / resume buttons; Dennis REVERSED it Dec 12 2026 (16:40 /
// 16:43 EST, still inside v3.1.1): the panel now carries Pause AND
// Resume, emitting the exact socket events the main window's own
// ribbon buttons emit ('pause' / 'resume'), so both windows drive
// the one server-side pause() / unpause() path. Still NO stop
// control. It loads app/minidro.html from this same web server;
// position arrives on the normal status stream. Bounds persist
// across launches in minidro-bounds.json.
var miniDroWindow = null;
var sblMiniDroForceClose = false; // v3.6.0: set only by closeMiniDroWindow -- the window's own X minimizes instead
var miniDroBoundsFile = path.join(resumeStateDir, 'minidro-bounds.json');

function miniDroLoadBounds() {
  try {
    if (fs.existsSync(miniDroBoundsFile)) {
      var parsedBounds = JSON.parse(fs.readFileSync(miniDroBoundsFile, 'utf8'));
      if (parsedBounds && typeof parsedBounds.width === 'number' && typeof parsedBounds.height === 'number') {
        return parsedBounds;
      }
    }
  } catch (miniDroBoundsErr) {}
  return null;
}

function miniDroSaveBounds() {
  try {
    if (miniDroWindow && !miniDroWindow.isDestroyed()) {
      resumeWriteFileAtomic(miniDroBoundsFile, JSON.stringify(miniDroWindow.getBounds()), true);
    }
  } catch (miniDroSaveErr) {}
}


// --- SBL Mini DRO Bounds (index-v28, v3.1.1, Dec 12 2026) BEGIN ---
// v3.1.1 height fix (Dennis, Dec 12 2026, live on v3.1.0: "The mini
// Dro needs to be a little taller I'm getting a scroll bar"). Two
// causes: (1) the v3.1 progress line brought the content to ~296 px
// of viewport, and a framed window at the 316 default only yields
// ~283 px of viewport -- overflow even at the default; (2) bounds
// saved under v3.0.0 (~288) overrode the v3.1 default entirely.
// The Pause/Resume button row added later the same day (Dennis,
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
// moved/resized save, so the migration runs once.
// SBL (v3.6.0, Dec 15 2026): the Mini DRO gains carriage
// jog controls (minidro-v5) -- ~150 px more content. The
// default height rises to 578 and the minimum to 550 by
// the same arithmetic as the v3.1.1 fix above; the
// migration below raises a saved height under the new
// minimum to the new default, once, as before.
var SBL_MINIDRO_DEFAULT_HEIGHT = 578;
var SBL_MINIDRO_MIN_HEIGHT = 550;
// SBL (v3.6.0 amend, Dec 15 2026): the FIRST-OPEN
// position. Until now the migration returned no x/y
// when no position was saved, so Electron put the
// window wherever it pleased and Dennis had to drag
// it to where he wanted it ("Can we have the mini DRO
// when it first starts in the lower right corner? ...
// I just don't feel like moving it."). A missing
// position is now filled with the lower right of the
// primary display's work area -- the screen minus the
// taskbar -- a small margin off the edges. A saved
// position still wins exactly as before.
var SBL_MINIDRO_MARGIN_PX = 12;
function sblMiniDroLowerRight(width, height, workArea) {
  // Pure math, on purpose: the harness proves this
  // against fake work areas; the migration below feeds
  // it the real one.
  if (!workArea || !isFinite(workArea.x) || !isFinite(workArea.y) || !isFinite(workArea.width) || !isFinite(workArea.height)) { return null; }
  if (!isFinite(width) || !isFinite(height) || width <= 0 || height <= 0) { return null; }
  return {
    x: workArea.x + Math.max(0, workArea.width - width - SBL_MINIDRO_MARGIN_PX),
    y: workArea.y + Math.max(0, workArea.height - height - SBL_MINIDRO_MARGIN_PX)
  };
}
function sblMiniDroWorkArea() {
  try {
    if (typeof electron !== "undefined" && electron && electron.screen && typeof electron.screen.getPrimaryDisplay === "function") {
      var disp = electron.screen.getPrimaryDisplay();
      if (disp && disp.workArea) { return disp.workArea; }
    }
  } catch (miniDroWorkAreaErr) {}
  return null;
}
function sblMiniDroMigrateBounds(savedBounds) {
  var bounds = {
    width: 288,
    height: SBL_MINIDRO_DEFAULT_HEIGHT
  };
  if (savedBounds) {
    if (typeof savedBounds.width === 'number') {
      bounds.width = savedBounds.width;
    }
    bounds.height = (typeof savedBounds.height === 'number' && savedBounds.height >= SBL_MINIDRO_MIN_HEIGHT) ? savedBounds.height : SBL_MINIDRO_DEFAULT_HEIGHT;
    if (typeof savedBounds.x === 'number' && typeof savedBounds.y === 'number') {
      bounds.x = savedBounds.x;
      bounds.y = savedBounds.y;
    }
  }
  if (typeof bounds.x !== 'number' || typeof bounds.y !== 'number') {
    // No saved position: the first open lands in the
    // lower right corner (see the note above). This
    // fills the blank only -- a position Dennis saved
    // by moving the window always wins.
    var firstPos = sblMiniDroLowerRight(bounds.width, bounds.height, sblMiniDroWorkArea());
    if (firstPos) {
      bounds.x = firstPos.x;
      bounds.y = firstPos.y;
    }
  }
  return bounds;
}
// --- SBL Mini DRO Bounds (index-v28, v3.1.1, Dec 12 2026) END -----

function showMiniDroWindow() {
  if (!isElectron()) {
    return;
  }
  if (miniDroWindow && !miniDroWindow.isDestroyed()) {
    // SBL v3.6.2 (Dennis, Dec 17 2026 session video ~04:40):
    // re-showing the hidden window could come back as an
    // empty black window -- title bar only, no DRO content.
    // Force the renderer back to life: reload it if it
    // crashed, restore it if minimized, and re-assert its
    // own bounds after show() so Windows repaints the whole
    // window, content included.
    if (miniDroWindow.webContents && miniDroWindow.webContents.isCrashed()) {
      miniDroWindow.webContents.reload();
    }
    if (miniDroWindow.isMinimized()) {
      miniDroWindow.restore();
    }
    miniDroWindow.show();
    miniDroWindow.focus();
    try {
      miniDroWindow.setBounds(miniDroWindow.getBounds());
    } catch (miniDroRepaintErr) {}
    return;
  }
  var savedBounds = miniDroLoadBounds();
  var startBounds = sblMiniDroMigrateBounds(savedBounds);
  var miniDroOptions = {
    width: startBounds.width,
    height: startBounds.height,
    minWidth: 220,
    minHeight: SBL_MINIDRO_MIN_HEIGHT,
    alwaysOnTop: true,
    autoHideMenuBar: true,
    resizable: true,
    show: false, // SBL v3.6.2: shown only on ready-to-show (see below) -- never a half-painted first frame
    title: 'SBL Mini DRO',
    icon: path.join(__dirname, 'app/img/sbl-logo.jpg'),
    backgroundColor: '#1e1e1e',
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  };
  if (typeof startBounds.x === 'number' && typeof startBounds.y === 'number') {
    miniDroOptions.x = startBounds.x;
    miniDroOptions.y = startBounds.y;
  }
  miniDroWindow = new BrowserWindow(miniDroOptions);
  // v3.1.1 (Dennis, Dec 12 2026 16:42 EST): this window shows NO
  // menu bar -- no File / Edit / View / Window / Help. setMenu(null)
  // removes the menu outright (autoHideMenuBar in the options above
  // is the second layer); the main window's menus are untouched.
  miniDroWindow.setMenu(null);
  miniDroWindow.setMenuBarVisibility(false);
  miniDroWindow.loadURL('http://localhost:' + config.webPort + '/minidro.html');
  // SBL v3.6.2: the window is created hidden (show: false)
  // and appears only once its content has rendered --
  // the other half of the blank-black-window fix above.
  miniDroWindow.once('ready-to-show', function() {
    if (miniDroWindow && !miniDroWindow.isDestroyed()) {
      miniDroWindow.show();
      miniDroWindow.focus();
    }
  });
  miniDroWindow.on('moved', miniDroSaveBounds);
  miniDroWindow.on('resized', miniDroSaveBounds);
  miniDroWindow.on('close', function(miniDroCloseEvent) {
    // SBL (v3.6.0, Dennis's ruling): the Mini DRO's X
    // only MINIMIZES, never closes -- the DRO is a
    // standing instrument. The program's own close path
    // (closeMiniDroWindow, behind the toggle and the
    // wizard walk's hand-back) sets the force flag
    // first and remains the only way the window closes.
    if (!sblMiniDroForceClose) {
      miniDroCloseEvent.preventDefault();
      miniDroWindow.minimize();
    }
  });
  miniDroWindow.on('closed', function() {
    miniDroWindow = null;
  });
}

function closeMiniDroWindow() {
  if (miniDroWindow && !miniDroWindow.isDestroyed()) {
    miniDroSaveBounds();
    sblMiniDroForceClose = true;
    miniDroWindow.close();
    sblMiniDroForceClose = false;
  }
  miniDroWindow = null;
}

function toggleMiniDroWindow() {
  if (miniDroWindow && !miniDroWindow.isDestroyed()) {
    closeMiniDroWindow();
  } else {
    showMiniDroWindow();
  }
}
// --- Projects + Carve Database wiring (index-v23, v3.0, Dec 11 2026) END ---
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
// --- SBL Pause Retract (index-v34, v3.6.0, Dec 15 2026) BEGIN ---
// PAUSE RETRACTS Z (Dennis's Dec 14 2026 ruling): when a
// job is paused, once GRBL's feed hold has settled (the
// status reports Hold), the server lifts Z clear of the
// work -- a $J jog sent straight to the port (GRBL
// executes jog motions while it holds; the line is
// paired into sentBuffer so the 'ok' accounting stays
// exact: the handler shifts one entry per 'ok', and the
// jog's 'ok' shifts its own pairing off). The paused
// work Z is recorded first, exactly as the status
// carries it. On resume, BEFORE the cycle-start byte,
// the same jog channel returns Z to that exact recorded
// depth; only when the status shows Z back within
// 0.05 mm of the record does the resume proceed. If the
// depth cannot be confirmed within the wait, the resume
// REFUSES -- every window is told ('sblPauseRetractFailed')
// and the job stays paused: a resume at the wrong depth
// is a ruined piece, a refused resume is an inconvenience.
// The state machine is driven from the 100 ms frontend
// update loop (sblPauseRetractTick), the same loop that
// refreshes job progress -- no new timers. The decision
// helpers are pure; the harness drives them directly.
var SBL_PAUSE_RETRACT_LIFT_MM = 10;
var SBL_PAUSE_RETRACT_FEED = 1000;
var SBL_PAUSE_RETRACT_TOL_MM = 0.05;
var SBL_PAUSE_RETRACT_WAIT_MS = 6000;
var sblPauseRetract = { phase: "", z: null, since: 0, failed: false };

function sblPauseRetractPlan(runStatus, workZ) {
  // Pure: what a pending retract should do, given the
  // machine's state string and the current work Z.
  // 'retract' only once the hold has settled (Hold:*),
  // and only with a finite depth to record.
  if (typeof workZ !== "number" || !isFinite(workZ)) { return { act: "none" }; }
  if (typeof runStatus === "string" && runStatus.indexOf("Hold") === 0) {
    return { act: "retract", fromZ: workZ, liftMm: SBL_PAUSE_RETRACT_LIFT_MM };
  }
  return { act: "wait" };
}
function sblPauseResumePlan(recordedZ, currentZ) {
  // Pure: the resume proceeds only with the bit back at
  // the recorded paused depth (within tolerance); until
  // then the tick's answer is 'return'. No record at all
  // (a pause the retract never armed) resumes as always.
  if (typeof recordedZ !== "number" || !isFinite(recordedZ)) { return { act: "resume" }; }
  if (typeof currentZ === "number" && isFinite(currentZ) && Math.abs(currentZ - recordedZ) <= SBL_PAUSE_RETRACT_TOL_MM) { return { act: "resume" }; }
  return { act: "return", targetZ: recordedZ };
}
function sblPauseRetractJog(line) {
  sentBuffer.push(line);
  machineSend(line + "\n", false);
}
function sblPauseRetractTick() {
  try {
    if (!status || !status.machine || !status.machine.position || !status.machine.position.work) { return; }
    var workZ = status.machine.position.work.z;
    if (sblPauseRetract.phase === "holding") {
      var plan = sblPauseRetractPlan(status.comms.runStatus, workZ);
      if (plan.act === "retract") {
        sblPauseRetract.z = plan.fromZ;
        sblPauseRetract.phase = "retracted";
        sblPauseRetractJog("$J=G91 G21 Z" + plan.liftMm.toFixed(3) + " F" + SBL_PAUSE_RETRACT_FEED);
        debug_log("Pause retract: the hold settled at Z " + plan.fromZ + " - lifting Z clear");
      } else if (Date.now() - sblPauseRetract.since > SBL_PAUSE_RETRACT_WAIT_MS) {
        sblPauseRetract.phase = "";
        debug_log("Pause retract: the hold never settled - no retract (the pause itself stands)");
      }
    } else if (sblPauseRetract.phase === "returning") {
      var rplan = sblPauseResumePlan(sblPauseRetract.z, workZ);
      if (rplan.act === "resume") {
        sblPauseRetract.phase = "";
        sblPauseRetract.z = null;
        debug_log("Pause retract: Z is back at the paused depth - resuming");
        sblUnpauseGo();
      } else if (Date.now() - sblPauseRetract.since > SBL_PAUSE_RETRACT_WAIT_MS) {
        sblPauseRetract.phase = "retracted";
        sblPauseRetract.failed = true;
        debug_log("Pause retract: Z could not be confirmed back at the paused depth - resume REFUSED, the job stays paused");
        io.sockets.emit("sblPauseRetractFailed", { recordedZ: sblPauseRetract.z, currentZ: workZ });
      }
    }
  } catch (pauseRetractErr) {}
}
// --- SBL Pause Retract (index-v34, v3.6.0, Dec 15 2026) END -----

// --- SBL Shop Overhead (index-v34, v3.6.0, Dec 15 2026) BEGIN ---
// SHOP OVERHEAD COSTING (Dennis's Dec 14 2026 ruling):
// the rate table lives here, persisted in
// sbl-overhead.json beside the resume banks, seeded
// from his own meter readings
// (~/workspace/overhead-program/loads.md): electricity
// $0.20/kWh; the carving stack is laptop 420 + router
// (DeWalt DWP611) 840 + X-Controller 399.6 + dust
// collector 960 = 2,619.6 W; standing overhead is
// lights 288 + TV 45 + AT&T gateway 12 = 345 W plus
// internet $30.25/mo; the pellet stove is ~150 W and a
// $7.50 bag per 8 stove-hours when it runs. The
// Settings dialog (main.js) edits the table over the
// socket ('sblOverheadGet' / 'sblOverheadSet', answered
// and broadcast as 'sblOverhead'); every finished job's
// record carries its electric cost, computed by
// sblOverheadCostFor -- the twin of the frontend's
// sblOverheadCost, and the harness proves the two agree
// to the cent.
var sblOverheadFile = path.join(resumeStateDir, 'sbl-overhead.json');
var sblOverheadCache = null;
function sblOverheadSeedRates() {
  return {
    ratePerKwh: 0.20,
    stackW: { laptop: 420, router: 840, controller: 399.6, dust: 960 },
    standingW: { lights: 288, tv: 45, gateway: 12 },
    internetMonthly: 30.25,
    stoveW: 150, stoveBagUsd: 7.50, stoveBagHours: 8, stoveOn: false
  };
}
function sblOverheadRates() {
  if (sblOverheadCache) { return sblOverheadCache; }
  var r = null;
  try {
    if (fs.existsSync(sblOverheadFile)) { r = JSON.parse(fs.readFileSync(sblOverheadFile, 'utf8')); }
  } catch (eOhRead) { r = null; }
  if (!r || typeof r.ratePerKwh !== "number" || !r.stackW || !r.standingW) { r = sblOverheadSeedRates(); }
  sblOverheadCache = r;
  return r;
}
function sblOverheadRatesSave(data) {
  try {
    if (!data || typeof data.ratePerKwh !== "number" || !data.stackW || !data.standingW) { return false; }
    sblOverheadCache = data;
    resumeWriteFileAtomic(sblOverheadFile, JSON.stringify(data, null, 1), true);
    return true;
  } catch (eOhSave) { return false; }
}
function sblOverheadCostFor(ms, r) {
  if (!(ms > 0) || !r) { return { usd: 0, kwh: 0 }; }
  var hours = ms / 3600000;
  var stackW = (r.stackW.laptop || 0) + (r.stackW.router || 0) + (r.stackW.controller || 0) + (r.stackW.dust || 0);
  var standingW = (r.standingW.lights || 0) + (r.standingW.tv || 0) + (r.standingW.gateway || 0);
  var kwh = ((stackW + standingW) / 1000) * hours;
  var usd = kwh * r.ratePerKwh + (hours / 24) * (r.internetMonthly / 30);
  if (r.stoveOn) {
    usd += hours * (r.stoveW / 1000) * r.ratePerKwh + hours * (r.stoveBagUsd / r.stoveBagHours);
  }
  return { usd: Math.round(usd * 100) / 100, kwh: Math.round(kwh * 1000) / 1000 };
}
// --- SBL Shop Overhead (index-v34, v3.6.0, Dec 15 2026) END -----

// --- SBL Brush Maintenance (index-v34, v3.6.0, Dec 15 2026) BEGIN ---
// BRUSH MAINTENANCE (Dennis, Dec 15 2026 ~18:40-18:45
// EST): the program keeps a log of the router's carbon
// brush changes and warns when the carve hours since
// the last change pass the operator's limit. The state
// lives here, in sbl-brush.json beside the resume
// banks: the limit (seeded at 100 hours -- DeWalt's
// own DWP611 book says check the brushes at about 100
// hours of use; Dennis, ~18:41 EST: "So we base off
// the 100 hours then") and the change log, each entry
// stamped by the server when the operator logs it --
// the date IS the record, and it cannot be typed
// wrong. The hours themselves are summed from the JOB
// LOG (job-log.json, the same log the overhead
// pricing rides), never a second clock. The dialog
// (main.js) works over the socket ('sblBrushGet' /
// 'sblBrushLogChange' / 'sblBrushSetLimit', answered
// and broadcast as 'sblBrush'); a Get may carry
// {check: true} (program start, job completion), and
// the answer passes the flag through so the frontend
// knows this answer may raise the warning.
var sblBrushFile = path.join(resumeStateDir, 'sbl-brush.json');
var sblBrushCache = null;
function sblBrushSeedState() {
  return { limitHours: 100, changes: [] };
}
function sblBrushState() {
  if (sblBrushCache) { return sblBrushCache; }
  var s = null;
  try {
    if (fs.existsSync(sblBrushFile)) { s = JSON.parse(fs.readFileSync(sblBrushFile, 'utf8')); }
  } catch (eBrushRead) { s = null; }
  if (!s || typeof s.limitHours != "number" || !(s.limitHours > 0) || !Array.isArray(s.changes)) { s = sblBrushSeedState(); }
  sblBrushCache = s;
  return s;
}
function sblBrushSave(state) {
  try {
    if (!state || typeof state.limitHours != "number" || !(state.limitHours > 0) || !Array.isArray(state.changes)) { return false; }
    sblBrushCache = state;
    resumeWriteFileAtomic(sblBrushFile, JSON.stringify(state, null, 1), true);
    return true;
  } catch (eBrushSave) { return false; }
}
function sblBrushCarveMs(entries, sinceIso) {
  // The carve time the job log holds after a moment,
  // walked in the log's own order. A 'finished' entry
  // carries the job's WHOLE elapsed time (its banked
  // segments included -- resumeElapsedTotalMs), so it
  // counts whole and closes the chain. A 'stopped' or
  // 'interrupted' entry banks a part-run: its elapsed
  // is HELD, not counted -- if the job is resumed and
  // finished, the finished entry's total already
  // includes the banked part, so the held part is
  // dropped and nothing counts twice; if a new job
  // starts, or the log simply ends, with a part still
  // held, the held part counts -- the router really
  // carved those minutes. ('started' entries close a
  // held chain by counting it; 'resumed' entries
  // carry no closing total of their own.)
  var total = 0, held = 0;
  if (!Array.isArray(entries)) { return 0; }
  for (var i = 0; i < entries.length; i++) {
    var e = entries[i];
    if (!e || typeof e.ts != "string") { continue; }
    if (sinceIso && e.ts <= sinceIso) { continue; }
    var ms = (typeof e.elapsedMs == "number" && e.elapsedMs > 0) ? e.elapsedMs : 0;
    if (e.event === 'finished') { total += ms; held = 0; }
    else if (e.event === 'stopped' || e.event === 'interrupted') { held = ms; }
    else if (e.event === 'started') { total += held; held = 0; }
  }
  return total + held;
}
function sblBrushStatus() {
  var s = sblBrushState();
  var last = s.changes.length ? s.changes[s.changes.length - 1] : null;
  var entries = [];
  try {
    if (fs.existsSync(resumeJobLogFile)) {
      var parsed = JSON.parse(fs.readFileSync(resumeJobLogFile, 'utf8'));
      if (Array.isArray(parsed)) { entries = parsed; }
    }
  } catch (eBrushLog) { entries = []; }
  var ms = sblBrushCarveMs(entries, last ? last.at : null);
  var hours = ms / 3600000;
  return {
    limitHours: s.limitHours,
    changes: s.changes,
    lastChangeAt: last ? last.at : null,
    hasBaseline: !!last,
    carveMsSince: ms,
    carveHoursSince: Math.round(hours * 10) / 10,
    overLimit: hours >= s.limitHours
  };
}
// --- SBL Brush Maintenance (index-v34, v3.6.0, Dec 15 2026) END -----




function resumeBankKey(fileName, fileSize) {
  var sizePart = (typeof fileSize === 'number' && isFinite(fileSize) && fileSize > 0) ? String(Math.floor(fileSize)) : 'nosize';
  return (fileName || 'job') + '|' + sizePart;
}

function resumeBankQueueFile(key) {
  return path.join(resumeStateDir, 'job-resume-queue-' + md5(key).substring(0, 12) + '.txt');
}

function resumeLoadBanks() {
  try {
    if (fs.existsSync(resumeBanksFile)) {
      var parsed = JSON.parse(fs.readFileSync(resumeBanksFile, 'utf8'));
      if (parsed && parsed.banks && typeof parsed.banks === 'object') {
        return parsed;
      }
    }
  } catch (resumeBanksReadErr) {
    debug_log('E-Stop Job Resume: banks store read failed: ' + resumeBanksReadErr.message);
  }
  return {
    version: 1,
    banks: {}
  };
}

function resumeSaveBanks(store) {
  resumeWriteFileAtomic(resumeBanksFile, JSON.stringify(store), true);
  resumePublishBanks(store);
  resumePublishRecovery();
}

// Mirror the shelved banks into the broadcast status so the frontend can
// recognise a returning file and offer its resume point.
function resumePublishBanks(store) {
  store = store || resumeLoadBanks();
  var list = [];
  for (var key in store.banks) {
    if (Object.prototype.hasOwnProperty.call(store.banks, key)) {
      var b = store.banks[key];
      list.push({
        fileName: b.fileName,
        fileKey: b.fileKey,
        fileSize: (typeof b.fileSize === 'number') ? b.fileSize : null,
        executed: b.executedPointer,
        total: b.total,
        bankedAt: b.updatedAt
      });
    }
  }
  list.sort(function(a, b2) {
    return (b2.bankedAt || 0) - (a.bankedAt || 0);
  });
  status.comms.resumeBanks = list;
}

function resumeBankIsUnfinished(state) {
  return !!(state && !state.finished && typeof state.executedPointer === 'number' && state.executedPointer > 0 && state.executedPointer < state.total);
}

// File the current on-disk active bank into the per-file store (unless it
// already belongs to exceptKey, e.g. the job that is about to start).
// Returns the shelved state, or null when there was nothing worth keeping.
function resumeShelveActiveBank(exceptKey) {
  try {
    if (!fs.existsSync(resumeStateFile) || !fs.existsSync(resumeQueueFile)) {
      return null;
    }
    var state = JSON.parse(fs.readFileSync(resumeStateFile, 'utf8'));
    if (!resumeBankIsUnfinished(state)) {
      return null;
    }
    var key = state.fileKey || resumeBankKey(state.fileName, state.fileSize);
    if (key === exceptKey) {
      return null;
    }
    var store = resumeLoadBanks();
    fs.copyFileSync(resumeQueueFile, resumeBankQueueFile(key));
    resumeFsyncFile(resumeBankQueueFile(key));
    store.banks[key] = {
      // Display name without the " (resumed)" suffix(es) the active bank
      // accumulates; identity is the key, which is left untouched.
      fileName: String(state.fileName || 'job').replace(/(\s\(resumed\))+$/, ''),
      fileKey: key,
      fileSize: (typeof state.fileSize === 'number') ? state.fileSize : null,
      total: state.total,
      sentPointer: state.sentPointer,
      executedPointer: state.executedPointer,
      lineDomain: state.lineDomain || 'file',
      originFileName: state.originFileName || null,
      originLineOffset: (typeof state.originLineOffset === 'number') ? state.originLineOffset : null,
      startedAt: state.startedAt,
      updatedAt: state.updatedAt || new Date().getTime()
    };
    resumeSaveBanks(store);
    debug_log('E-Stop Job Resume: bank for ' + state.fileName + ' shelved at line ' + state.executedPointer + ' of ' + state.total);
    return state;
  } catch (resumeShelveErr) {
    debug_log('E-Stop Job Resume: shelve failed: ' + resumeShelveErr.message);
    return null;
  }
}

function resumeRemoveBank(key) {
  if (!key) {
    return;
  }
  try {
    var store = resumeLoadBanks();
    if (store.banks[key]) {
      delete store.banks[key];
      resumeSaveBanks(store);
    }
    resumeRemoveWithBackups(resumeBankQueueFile(key));
  } catch (resumeRemoveErr) {
    debug_log('E-Stop Job Resume: bank removal failed: ' + resumeRemoveErr.message);
  }
}

function resumeExecutedPointer() {
  var n = queuePointer - sentBuffer.length;
  return n > 0 ? n : 0;
}


// Atomic file write for the resume bank (hardened Dec 7 2026, Dennis's
// power-outage scenario): write the full contents to a temp file in the
// same folder, then rename it over the real file. A power cut can leave
// the old file or the new file, never a torn half of each -- the rename
// is a single filesystem operation. Sync writes use their own temp name
// ('.stmp') so they can never collide with an async state write that is
// in flight on the '.tmp' path.
function resumeWriteFileAtomic(file, data, syncWrite) {
  var tmpFile = file + (syncWrite ? '.stmp' : '.tmp');
  if (syncWrite) {
    // Restart Redesign (index-v18): sync writes of resume records go
    // through the durable path below (backup rotation + fsync +
    // rename), so a crash can no longer zero a bank file.
    resumeWriteFileDurable(file, data, /\.json$/.test(file));
  } else {
    fs.writeFile(tmpFile, data, function(writeErr) {
      if (writeErr) {
        return;
      }
      fs.rename(tmpFile, file, function() {});
    });
  }
}

// --- Restart Redesign (index-v18, Dec 9 2026) BEGIN -------------------
// Dennis's design, confirmed live Dec 9 2026 after the resume-after-
// reboot flow failed twice in one day: "The program should ask, and
// the program should remember." Machinery in this block:
//   * Durable records: every bank write goes temp-file -> fsync ->
//     rename -> directory fsync, with 3 rotating backups (.rbak1
//     newest ... .rbak3) per file, so a crash mid-write can no longer
//     leave a zeroed or torn bank behind (Dec 9: a green-screen crash
//     zeroed job-resume-state.json and the death line was lost).
//   * Boot recovery: at startup each primary record is validated
//     (exists, parses, not all zero bytes); an invalid primary is
//     restored from the newest valid backup, the restore is logged,
//     and the fact is published so the recovery prompt can mention it.
//   * Recovery decision: resumeRecoveryCandidate() picks the job the
//     startup prompt offers (active bank first, else the newest
//     unfinished shelved bank whose queue file is still on disk).
//   * Pickup math: resumeComputeStopPointer() is the single place the
//     stop pointer is decided; the operator override (an explicit
//     opt-in in the dialog) is the only way past the recorded stop.
// This block is extracted and exercised by harness-v2.js — keep its
// dependencies to fs, path, debug_log, status and the resume path
// globals declared above it.
var resumeRecoveredNote = null;

function resumeBackupPaths(file) {
  return [file + '.rbak1', file + '.rbak2', file + '.rbak3'];
}

function resumeFileLooksValid(file, isJson) {
  try {
    if (!fs.existsSync(file)) {
      return false;
    }
    var size = fs.statSync(file).size;
    if (size === 0) {
      return false;
    }
    var fd = fs.openSync(file, 'r');
    var probeLen = Math.min(size, 8192);
    var probe = Buffer.alloc(probeLen);
    try {
      fs.readSync(fd, probe, 0, probeLen, 0);
    } finally {
      // SBL v3.0 defect fix (Dec 11 2026): the close used to sit after
      // the read with no finally — when readSync threw (the EMFILE
      // "too many open files" storm hit in walk-through Step 3), the
      // descriptor leaked on every call and the leak fed the storm.
      fs.closeSync(fd);
    }
    var anyNonZero = false;
    for (var i = 0; i < probeLen; i++) {
      if (probe[i] !== 0) {
        anyNonZero = true;
        break;
      }
    }
    if (!anyNonZero) {
      return false;
    }
    if (isJson) {
      JSON.parse(fs.readFileSync(file, 'utf8'));
    }
    return true;
  } catch (resumeValidErr) {
    return false;
  }
}

function resumeFsyncFile(file) {
  try {
    var fd = fs.openSync(file, 'r');
    fs.fsyncSync(fd);
    fs.closeSync(fd);
  } catch (resumeFsyncErr) {}
}

function resumeFsyncDirOf(file) {
  try {
    var fd = fs.openSync(path.dirname(file), 'r');
    fs.fsyncSync(fd);
    fs.closeSync(fd);
  } catch (resumeDirSyncErr) {}
}

// Shift the backup chain for a file and snapshot the CURRENT primary
// into .rbak1. Runs before the primary is replaced, so the chain always
// holds the last three known contents. Only a valid primary is
// snapshotted — a corrupt primary must never push corruption into the
// chain over a good backup.
function resumeRotateBackups(file, isJson) {
  try {
    var chain = resumeBackupPaths(file);
    if (fs.existsSync(chain[2])) {
      fs.unlinkSync(chain[2]);
    }
    if (fs.existsSync(chain[1])) {
      fs.renameSync(chain[1], chain[2]);
    }
    if (fs.existsSync(chain[0])) {
      fs.renameSync(chain[0], chain[1]);
    }
    if (resumeFileLooksValid(file, isJson)) {
      fs.copyFileSync(file, chain[0]);
      resumeFsyncFile(chain[0]);
    }
  } catch (resumeRotateErr) {
    debug_log('[Resume] backup rotation failed for ' + file + ': ' + resumeRotateErr.message);
  }
}

// The durable write path for every resume record (index-v18): snapshot
// the old primary into the backup chain, write the new contents to a
// temp file, fsync the temp file, rename it over the primary, fsync
// the directory. A power cut or OS crash can now leave the old primary,
// the new primary, or a stray temp file — never a zeroed primary with
// no way back.
function resumeWriteFileDurable(file, data, isJson) {
  resumeRotateBackups(file, isJson);
  var tmpFile = file + '.stmp';
  var fd = fs.openSync(tmpFile, 'w');
  try {
    fs.writeSync(fd, data);
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  fs.renameSync(tmpFile, file);
  resumeFsyncDirOf(file);
}

// Delete a record AND its backups. Used when a job is finished or the
// operator discards it: a missing primary with backups still present
// means "crashed mid-rename" to the boot recovery, so a deliberate
// delete must take the whole chain or the job would resurrect.
function resumeRemoveWithBackups(file) {
  try {
    if (fs.existsSync(file)) {
      fs.unlinkSync(file);
    }
  } catch (resumeRemoveErr) {}
  var chain = resumeBackupPaths(file);
  for (var i = 0; i < chain.length; i++) {
    try {
      if (fs.existsSync(chain[i])) {
        fs.unlinkSync(chain[i]);
      }
    } catch (resumeRemoveBakErr) {}
  }
}

// Validate one primary record; if it is missing-but-backed-up or
// invalid (torn / zeroed / unparseable), restore the newest valid
// backup over it. Returns the file's base name when a restore happened.
function resumeRecoverOne(file, isJson) {
  if (fs.existsSync(file) && resumeFileLooksValid(file, isJson)) {
    return null;
  }
  var chain = resumeBackupPaths(file);
  for (var i = 0; i < chain.length; i++) {
    if (resumeFileLooksValid(chain[i], isJson)) {
      fs.copyFileSync(chain[i], file);
      resumeFsyncFile(file);
      debug_log('[Resume] Recovered ' + path.basename(file) + ' from backup');
      return path.basename(file);
    }
  }
  return null;
}

function resumeBootRecoverFiles() {
  var recovered = [];
  var one = resumeRecoverOne(resumeStateFile, true);
  if (one) {
    recovered.push(one);
  }
  one = resumeRecoverOne(resumeBanksFile, true);
  if (one) {
    recovered.push(one);
  }
  one = resumeRecoverOne(resumeQueueFile, false);
  if (one) {
    recovered.push(one);
  }
  if (recovered.length > 0) {
    resumeRecoveredNote = 'Job record recovered from backup after a crash: ' + recovered.join(', ');
    debug_log('[Resume] Boot recovery restored: ' + recovered.join(', '));
  }
  return recovered;
}

// The full list (Dennis, Dec 9 2026 ~16:15 EST: "a drop down file
// search whatever to select the job that you wish to resume"): every
// resumable job — the active bank first, then shelved banks newest
// first — so the operator picks from the dropdown instead of the
// program guessing a single job.
function resumeRecoveryCandidates(state, store, queueExists) {
  function makeCandidate(source, fileName, fileKey, fileSize, executed, total, updatedAt, lineDomain, originFileName) {
    return {
      source: source,
      fileName: fileName,
      fileKey: fileKey,
      fileSize: (typeof fileSize === 'number') ? fileSize : null,
      executed: executed,
      total: total,
      pct: (typeof total === 'number' && total > 0) ? Math.floor(100 * executed / total) : 0,
      updatedAt: (typeof updatedAt === 'number') ? updatedAt : 0,
      lineDomain: lineDomain || 'file',
      originFileName: originFileName || null
    };
  }
  function valid(executed, total) {
    return typeof executed === 'number' && executed > 0 && typeof total === 'number' && executed < total;
  }
  var list = [];
  if (state && !state.finished && valid(state.executedPointer, state.total) && queueExists('active', null)) {
    list.push(makeCandidate('active', String(state.fileName || 'job'), state.fileKey || null, state.fileSize, state.executedPointer, state.total, state.updatedAt, state.lineDomain || 'file', state.originFileName || null));
  }
  if (store && store.banks && typeof store.banks === 'object') {
    var shelved = [];
    for (var key in store.banks) {
      if (Object.prototype.hasOwnProperty.call(store.banks, key)) {
        var entry = store.banks[key];
        if (entry && valid(entry.executedPointer, entry.total) && queueExists('shelved', key)) {
          shelved.push(makeCandidate('shelved', String(entry.fileName || 'job'), entry.fileKey || key, entry.fileSize, entry.executedPointer, entry.total, entry.updatedAt, entry.lineDomain || 'file', entry.originFileName || null));
        }
      }
    }
    shelved.sort(function(a, b) {
      return b.updatedAt - a.updatedAt;
    });
    list = list.concat(shelved);
  }
  return list;
}

// The startup prompt's decision (pure): given the active bank state and
// the per-file store, which unfinished job should the program offer?
// The active bank wins; otherwise the newest unfinished shelved bank
// whose queue file still exists. queueExists(kind, key) answers the
// on-disk checks so this stays testable.
function resumeRecoveryCandidate(state, store, queueExists) {
  var list = resumeRecoveryCandidates(state, store, queueExists);
  return list.length ? list[0] : null;
}

// The single place the resume stop pointer is decided. Default: the
// recorded stop line; a typed line below it wins; a typed line ABOVE
// it is clamped back to the recorded stop — unless the operator
// explicitly overrode in the dialog, in which case the typed line is
// honored (still bounded by the lines actually on disk).
function resumeComputeStopPointer(executedPointer, queueLength, requestedLine, override) {
  if (typeof requestedLine !== 'number' || !isFinite(requestedLine)) {
    return executedPointer;
  }
  var requested = Math.floor(requestedLine);
  if (override) {
    return Math.max(0, Math.min(requested, queueLength));
  }
  return Math.max(0, Math.min(requested, executedPointer, queueLength));
}

// Publish the startup-prompt data (and any boot-recovery note) into
// the broadcast status for the frontend.
function resumePublishRecovery() {
  var state = null;
  var store = null;
  try {
    if (fs.existsSync(resumeStateFile)) {
      state = JSON.parse(fs.readFileSync(resumeStateFile, 'utf8'));
    }
  } catch (resumePubStateErr) {}
  try {
    if (fs.existsSync(resumeBanksFile)) {
      store = JSON.parse(fs.readFileSync(resumeBanksFile, 'utf8'));
    }
  } catch (resumePubBanksErr) {}
  var candidates = resumeRecoveryCandidates(state, store, function(kind, key) {
    return fs.existsSync(kind === 'active' ? resumeQueueFile : resumeBankQueueFile(key));
  });
  status.comms.resumeRecovery = candidates.length ? candidates[0] : null;
  status.comms.resumeRecoveryList = candidates;
  status.comms.resumeRecovered = resumeRecoveredNote;
  // v2.0.2: expose the recorded stop point's tool position so the
  // Resume dialog can show it without asking.
  resumePublishStopPoint(candidates.length ? candidates[0] : null);
  return status.comms.resumeRecovery;
}

// Total time a job has spent carving, across ALL its segments
// (Dennis, Dec 9 2026 ~16:18 EST): a job interrupted and resumed —
// even across PC crashes — reports one true total. elapsedBaseMs
// carries the finished segments; the live segment adds on top.
function resumeElapsedTotalMs(meta, now) {
  if (!meta) {
    return 0;
  }
  var base = (typeof meta.elapsedBaseMs === 'number') ? meta.elapsedBaseMs : 0;
  // SBL v3.6.2 hardening: a corrupt or legacy bank must not
  // poison every later total (or the Shop Overhead price
  // that rides it). A negative base counts as zero, and the
  // accumulated base is capped at 31 days -- no real job
  // segment chain runs longer; anything past that is bad
  // data, not carve time. The live segment counts only
  // from a real (positive) segment start.
  if (!(base > 0)) {
    base = 0;
  }
  var SBL_ELAPSED_BASE_CEILING_MS = 31 * 24 * 3600000;
  if (base > SBL_ELAPSED_BASE_CEILING_MS) {
    base = SBL_ELAPSED_BASE_CEILING_MS;
  }
  var live = (typeof meta.startedAt === 'number' && meta.startedAt > 0 && typeof now === 'number' && now > meta.startedAt) ? (now - meta.startedAt) : 0;
  return base + live;
}

// Job log (Dennis, Dec 9 2026 ~16:17 EST: "Ideally all jobs should be
// logged"): every job leaves a permanent record — started, stopped
// (banked), resumed, finished — in job-log.json next to the banks.
// Append-style, newest last, capped at 300 entries; written with the
// same fsync'd atomic writer as the banks. Fail-silent by design: a
// log problem must never break a job.
function resumeJobLog(event, meta) {
  try {
    var file = (typeof resumeJobLogFile !== 'undefined') ? resumeJobLogFile : null;
    if (!file || !meta) {
      return;
    }
    var entries = [];
    if (fs.existsSync(file)) {
      var parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (Array.isArray(parsed)) {
        entries = parsed;
      }
    }
    var executed = (typeof meta.executed === 'number') ? meta.executed : ((typeof meta.maxExecuted === 'number') ? meta.maxExecuted : null);
    var total = (typeof meta.total === 'number') ? meta.total : null;
    entries.push({
      ts: new Date().toISOString(),
      event: event,
      fileName: meta.fileName || null,
      fileKey: meta.fileKey || null,
      fileSize: (typeof meta.fileSize === 'number') ? meta.fileSize : null,
      total: total,
      executed: executed,
      pct: (total && executed !== null) ? Math.floor(100 * executed / total) : null,
      elapsedMs: (typeof meta.elapsedMs === 'number') ? meta.elapsedMs : null,
      electricCostUsd: (typeof meta.electricCostUsd === 'number') ? meta.electricCostUsd : null,
      saved: false
    });
    if (entries.length > 300) {
      entries = entries.slice(entries.length - 300);
    }
    resumeWriteFileAtomic(file, JSON.stringify(entries, null, 1), true);
  } catch (jobLogErr) {}
}
// --- Restart Redesign (index-v18, Dec 9 2026) END ---------------------
// --- Duplicate-Job Guard (index-v19, Dec 9 2026) BEGIN -----------------
// Fail-safe against a job ever being loaded into the run queue twice.
//
// Incident (Dec 9 2026, ~17:39 EST): "3D Finish 1.gcode" (2,558,684 file
// lines, 65,174,481 bytes) was submitted twice, 8.6 seconds apart -
// job-log.json shows two 'started' captures, the second with total
// 5,117,382 = exactly 2x the first (2,558,691 queue lines per pass).
//
// Root cause: runJob() APPENDS every submitted line to the global
// gcodeQueue via addQToEnd() and never clears or checks the queue first,
// and it accepted a new job submission while a job was already running
// (connectionStatus 3). The queue is only emptied when a job completes,
// is stopped, or the port closes - so the second submission (a re-click
// while the first 2.5M-line parse made the start look unresponsive)
// silently concatenated the file onto itself, and resumeCaptureStart()
// recorded the doubled queue length as the job total.
//
// The guard, in three parts:
//  1. jobRunGuardDecision(): while a job is active (running, or its
//     queue still loaded), ANY new job submission is refused -
//     'block-duplicate' if the content is byte-identical to the active
//     job, 'block-busy' if it is a different file. The refusal happens
//     before any state is mutated, so the active job is never touched.
//     Once the active job finishes or is stopped (queue dumped), the
//     SAME file can be run again as a fresh job - that is normal and is
//     NOT blocked; the guard only targets duplication within one queue.
//  2. jobContentSelfDuplicate(): a single submission whose content is
//     the same G-code twice back-to-back (a doubled file on disk) is
//     trimmed to ONE copy and the trim is announced in the log - never
//     run twice, never a dead-end block. A size threshold (below) keeps
//     small files out of this check entirely, so a small job that
//     legitimately repeats a pattern can never be misread as a double.
//  3. Fingerprints are SHA-256 over the exact submitted text. The active
//     job's fingerprint is recorded when a job starts - including a
//     resumed job - and cleared when it completes; activeness is ALSO
//     derived from the live queue at decision time, so a stop or a
//     disconnect can never leave the guard stuck on.
var jobGuardRecord = null;
var JOB_GUARD_MIN_HALF = 10000; // chars; self-duplicate halves below this are never trimmed

function jobContentHash(data) {
  return crypto.createHash('sha256').update(data, 'utf8').digest('hex');
}

function jobContentFingerprint(data) {
  return { hash: jobContentHash(data), bytes: Buffer.byteLength(data, 'utf8') };
}

function jobContentSelfDuplicate(data) {
  var none = { doubled: false, data: data };
  if (typeof data !== 'string' || data.length < JOB_GUARD_MIN_HALF * 2) {
    return none;
  }
  var splits = [];
  if (data.length % 2 === 0) {
    splits.push(data.length / 2);
  }
  if ((data.length - 1) % 2 === 0) {
    splits.push((data.length - 1) / 2); // halves joined by one separator char, e.g. '\n'
  }
  for (var s = 0; s < splits.length; s++) {
    var half = splits[s];
    if (half < JOB_GUARD_MIN_HALF) {
      continue;
    }
    var first = data.substring(0, half);
    var second = data.substring(data.length - half);
    if (jobContentHash(first) === jobContentHash(second)) {
      return { doubled: true, data: first };
    }
  }
  return none;
}

function jobRunGuardDecision(input) {
  if (!input || !input.jobActive) {
    return 'allow';
  }
  if (input.activeHash && input.incomingHash && input.activeHash === input.incomingHash) {
    return 'block-duplicate';
  }
  return 'block-busy';
}

function jobGuardNoteStart(fingerprint, fileName) {
  jobGuardRecord = {
    hash: fingerprint.hash,
    bytes: fingerprint.bytes,
    fileName: fileName || 'job'
  };
}

function jobGuardNoteEnd() {
  jobGuardRecord = null;
}

function jobGuardCurrent() {
  return jobGuardRecord;
}
// --- Duplicate-Job Guard (index-v19, Dec 9 2026) END -------------------


// --- Resume state write coalescing (index-v12, Dec 8 2026) -------------
// Z-stutter fix. The 500 ms progress tick used to fire a temp-file write
// + rename on EVERY tick, even when the executed pointer had not moved,
// and overlapping async writes raced on the same temp path. On the shop
// PC (Core 2 Duo, spinning disk, Defender scanning every created file)
// that was a twice-a-second disk pulse inside the same process that
// feeds Grbl; with Z-heavy toolpaths (tiny segments, only fractions of
// a second of planner buffer) any hiccup starves the planner and the
// axis stutters. Now: a progress write is issued only when the banked
// executed pointer actually changed, async writes are coalesced (at
// most one in flight; ticks landing during a write just refresh the
// pending snapshot), and a generation counter makes sync writes (job
// start / final bank) and bank clears authoritative -- a stale async
// write can never rename over them or resurrect a cleared bank.
var resumeLastBankedPointer = -1;
var resumeStateWriteInFlight = false;
var resumeStateWritePending = null;
var resumeStateGeneration = 0;

function resumeFlushPendingState() {
  if (resumeStateWriteInFlight || resumeStateWritePending === null) {
    return;
  }
  var data = resumeStateWritePending;
  var generation = resumeStateGeneration;
  resumeStateWritePending = null;
  resumeStateWriteInFlight = true;
  resumeStateWriteStartedAt = new Date().getTime();
  var tmpFile = resumeStateFile + '.tmp';
  // Restart Redesign (index-v18): snapshot the current primary into the
  // backup chain before this write replaces it.
  resumeRotateBackups(resumeStateFile, true);
  fs.writeFile(tmpFile, data, function(writeErr) {
    if (writeErr) {
      resumeStateWriteInFlight = false;
      resumeStateWriteStartedAt = 0;
      resumeFlushPendingState();
      return;
    }
    if (generation !== resumeStateGeneration) {
      // A sync write or a bank clear superseded this snapshot while it
      // was being written: discard it, never rename it over the bank.
      fs.unlink(tmpFile, function() {
        resumeStateWriteInFlight = false;
        resumeStateWriteStartedAt = 0;
        resumeFlushPendingState();
      });
      return;
    }
    // Restart Redesign (index-v18): fsync the temp file BEFORE the
    // rename, so a crash can never promote a renamed-but-unflushed
    // (zeroed) state file — the exact failure that ate the bank on
    // Dec 9 2026.
    fs.open(tmpFile, 'r', function(openErr, fd) {
      if (openErr) {
        resumeStateWriteInFlight = false;
        resumeStateWriteStartedAt = 0;
        resumeFlushPendingState();
        return;
      }
      fs.fsync(fd, function() {
        fs.close(fd, function() {
          fs.rename(tmpFile, resumeStateFile, function() {
            resumeFsyncDirOf(resumeStateFile);
            resumeStateWriteInFlight = false;
            resumeStateWriteStartedAt = 0;
            resumeFlushPendingState();
          });
        });
      });
    });
  });
}

function resumeWriteStateAsync(data) {
  resumeStateWritePending = data;
  resumeFlushPendingState();
}

function resumeWriteState(syncWrite) {
  if (!resumeJobMeta) {
    return;
  }
  // The banked executed count is MONOTONIC (bug found live by Dennis
  // Schall, Dec 7 2026): when an e-stop drops the serial port, CONTROL
  // zeroes queuePointer and sentBuffer, so a state write landing after
  // the drop would bank 0 over the true stop line and the resume would
  // restart the job from the top. Never write a lower executed count
  // than the highest one already banked for this job.
  var pointer = resumeExecutedPointer();
  if (typeof resumeJobMeta.maxExecuted !== 'number') {
    resumeJobMeta.maxExecuted = 0;
  }
  if (pointer < resumeJobMeta.maxExecuted) {
    pointer = resumeJobMeta.maxExecuted;
  } else {
    resumeJobMeta.maxExecuted = pointer;
  }
  var state = {
    fileName: resumeJobMeta.fileName,
    fileKey: resumeJobMeta.fileKey || resumeBankKey(resumeJobMeta.fileName, resumeJobMeta.fileSize),
    fileSize: (typeof resumeJobMeta.fileSize === 'number') ? resumeJobMeta.fileSize : null,
    total: resumeJobMeta.total,
    sentPointer: queuePointer,
    executedPointer: pointer,
    startedAt: resumeJobMeta.startedAt,
    elapsedMs: resumeElapsedTotalMs(resumeJobMeta, new Date().getTime()),
    updatedAt: new Date().getTime(),
    lineDomain: resumeJobMeta.lineDomain || 'file',
    originFileName: resumeJobMeta.originFileName || null,
    originLineOffset: (typeof resumeJobMeta.originLineOffset === 'number') ? resumeJobMeta.originLineOffset : null,
    finished: false
  };
  status.comms.resumeAvailable = true;
  status.comms.resumeFileName = state.fileName;
  status.comms.resumeFileKey = state.fileKey;
  status.comms.resumeFileSize = state.fileSize;
  status.comms.resumeExecuted = state.executedPointer;
  status.comms.resumeTotal = state.total;
  status.comms.resumeLineDomain = state.lineDomain;
  status.comms.resumeOriginFileName = state.originFileName;
  status.comms.resumeOriginLineOffset = state.originLineOffset;
  try {
    if (syncWrite) {
      // Authoritative write (job start, or the final bank before the
      // queue is dumped): it supersedes any async snapshot in flight.
      resumeStateGeneration++;
      resumeStateWritePending = null;
      resumeWriteFileAtomic(resumeStateFile, JSON.stringify(state), true);
      resumeLastBankedPointer = pointer;
    } else if (pointer !== resumeLastBankedPointer) {
      // Progress tick: bank only when the executed pointer moved --
      // an unchanged pointer would rewrite the identical state file
      // for nothing (see the v12 note above resumeFlushPendingState).
      resumeLastBankedPointer = pointer;
      resumeWriteStateAsync(JSON.stringify(state));
    }
  } catch (resumeWriteErr) {
    debug_log('E-Stop Job Resume: state write failed: ' + resumeWriteErr.message);
  }
}

function resumeCaptureStart(object) {
  if (!resumeEngine) {
    return;
  }
  // v2.0.2: preserve the previous job's records before this start
  // overwrites them (once per launch), and start the checkpoint clock.
  resumeArchiveStateOnce();
  resumeNoteSyncCheckpoint(new Date().getTime());
  var newFileName = object.fileName || 'job';
  var newFileSize = (typeof object.fileSize === 'number' && isFinite(object.fileSize) && object.fileSize > 0) ? Math.floor(object.fileSize) : null;
  var newKey = resumeBankKey(newFileName, newFileSize);
  // Per-file banks (index-v16): starting a job replaces the active bank.
  // If the bank being replaced is an unfinished job for a DIFFERENT file,
  // shelve it into the per-file store first instead of losing it.
  var shelved = resumeShelveActiveBank(newKey);
  if (shelved) {
    resumeEmitInfo('Bank for ' + shelved.fileName + ' shelved at line ' + shelved.executedPointer + ' of ' + shelved.total + ' — load that file again any time to resume it.');
  }
  // A fresh run of a file supersedes any older shelved bank for that same
  // file: the new capture below becomes its only resume point.
  if (resumeLoadBanks().banks[newKey]) {
    resumeRemoveBank(newKey);
  }
  resumeJobMeta = {
    fileName: newFileName,
    fileKey: newKey,
    fileSize: newFileSize,
    total: gcodeQueue.length,
    startedAt: new Date().getTime(),
    elapsedBaseMs: 0,
    maxExecuted: 0,
    lineDomain: 'file',
    originFileName: null,
    originLineOffset: null
  };
  resumeAlarmStopPending = false;
  try {
    resumeWriteFileAtomic(resumeQueueFile, gcodeQueue.join('\n'), true);
  } catch (resumeQueueErr) {
    debug_log('E-Stop Job Resume: queue snapshot failed: ' + resumeQueueErr.message);
  }
  resumeWriteState(true);
  resumeJobLog('started', resumeJobMeta);
  debug_log('E-Stop Job Resume: capturing ' + resumeJobMeta.fileName + ' (' + resumeJobMeta.total + ' lines)');
}

function resumeCaptureProgress() {
  // v2.0.2 watchdog first: a stalled async writer latch (see the
  // Stopping Point + Writer Watchdog block) must be reset even if the
  // status check below bails out.
  resumeWriterWatchdog(new Date().getTime());
  // Only bank progress while a job is actually running (connectionStatus
  // 3). After an e-stop drops the port the status leaves 3 and CONTROL
  // zeroes its queue counters; a progress write then would bank garbage.
  // The monotonic guard in resumeWriteState is the second line of defence.
  if (!status || !status.comms || status.comms.connectionStatus !== 3) {
    return;
  }
  // v2.0.2 hard checkpoint: at least once a minute, bank through the
  // durable SYNC path so progress survives even if the async write
  // chain is dead.
  var nowMs = new Date().getTime();
  if (resumeSyncCheckpointDue(nowMs)) {
    resumeNoteSyncCheckpoint(nowMs);
    resumeWriteState(true);
    return;
  }
  resumeWriteState(false);
}

function resumeCaptureFinal() {
  // Called before the queue is dumped (stop / clear alarm): bank the exact
  // executed count synchronously so the e-stop record is never lost.
  resumeWriteState(true);
  if (resumeJobMeta) {
    resumeJobLog('stopped', {
      fileName: resumeJobMeta.fileName,
      fileKey: resumeJobMeta.fileKey,
      fileSize: resumeJobMeta.fileSize,
      total: resumeJobMeta.total,
      executed: resumeLastBankedPointer,
      elapsedMs: resumeElapsedTotalMs(resumeJobMeta, new Date().getTime())
    });
  }
  // SBL v3.0: a stopped project step is recorded as stopped (the
  // finish path in send1Q records its own outcome; this covers the
  // stop button and Clear Alarm, which both bank through here).
  projectsNoteStepOutcome('stopped', resumeJobMeta ? resumeElapsedTotalMs(resumeJobMeta, new Date().getTime()) : null);
}

// --- Stopping Point + Writer Watchdog (index-v20, Dec 11 2026) BEGIN -
// v2.0.2 — three repairs from the Dec 9/10 finish-pass loss, where a
// 2.5M-line 3D Finish run carved for hours but the banked record froze
// at executed line 4,439 (~11.5 minutes in):
//  (1) STOPPING POINT: the Resume dialog can ask "where was the tool
//      at line N?" (resumePointAtLine), and the reverse — "which line
//      matches where the tool is sitting now?" (resumeFindLines) — so
//      a pickup can be matched to the visible cut boundary on the
//      piece when the recorded stop point is wrong or missing.
//  (2) WRITER WATCHDOG: the async state writer (index-v12 coalescing)
//      latches resumeStateWriteInFlight while a write chain runs; if a
//      callback in the writeFile -> fsync -> rename chain is ever
//      lost, the latch sticks and every later progress write is
//      silently swallowed while the carve runs on. The watchdog
//      force-resets a latch older than 10 s, and resumeCaptureProgress
//      banks a durable sync checkpoint at least every 60 s regardless.
//  (3) ARCHIVE-ONCE: once per launch, before the first state/queue
//      overwrite, the state/banks/log records are copied into
//      archive/state-<YYYYMMDD-HHmmss>/ under the state dir, so a
//      resume can never again destroy the only copy of a previous
//      record (the Dec 11 resume overwrote the .rbak chain within
//      seconds of starting).
var resumeStateWriteStartedAt = 0;
var resumeLastSyncCheckpointMs = 0;
var resumeArchiveDoneThisLaunch = false;
var resumePointCacheKey = null;
var resumePointCacheLines = null;

function resumeParseWords(line) {
  // Mirrors resume-engine's parseWords (not exported there): letter ->
  // value for every word token on the line.
  var words = {};
  var re = /([A-Za-z])(-?\d+\.?\d*)/g;
  var m;
  var text = String(line || '');
  while ((m = re.exec(text)) !== null) {
    words[m[1].toUpperCase()] = parseFloat(m[2]);
  }
  return words;
}

function resumeParseAllG(line) {
  // Every G word on a line, in the order they stand
  // (v3.6.0 amend 20). resumeParseWords keeps only the
  // LAST value per letter, which reads a combined line
  // lossily: "G21 G1 X.." loses the units word's
  // company, and a line whose last G word is a mode
  // word (G90/G91) loses its motion word entirely. The
  // find now walks a file the way a controller runs
  // it: every G word counts, in order, and the motion
  // mode is MODAL -- a bare-coordinate line (no G word
  // at all, as some posts write) keeps moving in
  // whatever mode the last G0-G3 set.
  var out = [];
  var re = /([Gg])(-?\d+\.?\d*)/g;
  var m;
  var text = String(line || '');
  while ((m = re.exec(text)) !== null) {
    out.push(parseFloat(m[2]));
  }
  return out;
}

function resumeWriterStalled(nowMs) {
  return !!(resumeStateWriteInFlight && resumeStateWriteStartedAt > 0 && (nowMs - resumeStateWriteStartedAt) > 10000);
}

function resumeWriterWatchdog(nowMs) {
  if (!resumeWriterStalled(nowMs)) {
    return false;
  }
  debug_log('[Resume] state writer stalled: a write has been in flight for ' + (nowMs - resumeStateWriteStartedAt) + ' ms — resetting the latch and flushing the pending state.');
  resumeStateWriteInFlight = false;
  resumeStateWriteStartedAt = 0;
  resumeFlushPendingState();
  return true;
}

function resumeSyncCheckpointDue(nowMs) {
  return (nowMs - resumeLastSyncCheckpointMs) >= 60000;
}

function resumeNoteSyncCheckpoint(nowMs) {
  resumeLastSyncCheckpointMs = nowMs;
}

function resumeArchiveStateOnce() {
  if (resumeArchiveDoneThisLaunch) {
    return null;
  }
  resumeArchiveDoneThisLaunch = true;
  try {
    var now = new Date();
    function pad(n) {
      return (n < 10 ? '0' : '') + n;
    }
    var stamp = now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate()) + '-' + pad(now.getHours()) + pad(now.getMinutes()) + pad(now.getSeconds());
    var dir = path.join(resumeStateDir, 'archive', 'state-' + stamp);
    var sources = [resumeStateFile, resumeBanksFile, resumeJobLogFile];
    var copied = [];
    for (var i = 0; i < sources.length; i++) {
      if (sources[i] && fs.existsSync(sources[i])) {
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
        fs.copyFileSync(sources[i], path.join(dir, path.basename(sources[i])));
        copied.push(path.basename(sources[i]));
      }
    }
    if (copied.length) {
      debug_log('[Resume] archived job records to ' + dir + ' (' + copied.join(', ') + ')');
      return dir;
    }
    return null;
  } catch (archiveErr) {
    debug_log('[Resume] archive-once failed: ' + archiveErr.message);
    return null;
  }
}

// --- Resume Queue Loader (index-v23, v3.0, Dec 11 2026) BEGIN -------
// Defect fix (Dec 11 2026): walk-through Step 3 died with EMFILE "too
// many open files" — resumeFileLooksValid leaked a descriptor
// whenever its read threw (fixed in that function), and this loader
// surfaced the raw OS error text to the operator. Now: one read
// serves both the stopping-point readout and the reverse lookup
// (mtime/size cache), a failed read retries once, a still-failing
// read falls back to the cached copy when there is one, and anything
// that does reach the operator is phrased for a human
// (resumeFriendlyReadError — the socket handlers map errors through
// it, never err.message).
function resumeFriendlyReadError(err) {
  var msg = (err && err.message) ? String(err.message) : '';
  if (/EMFILE|ENFILE|too many open files/i.test(msg)) {
    return 'too many files are open on this PC right now — close a few programs and try again';
  }
  if (/ENOENT|no such file/i.test(msg)) {
    return 'no saved job file was found for this bank';
  }
  return 'the saved job could not be read just now — try again';
}

function resumeLoadQueueLinesCached() {
  var st = fs.statSync(resumeQueueFile);
  var key = st.mtimeMs + ':' + st.size;
  if (resumePointCacheLines && resumePointCacheKey === key) {
    return resumePointCacheLines;
  }
  var lastErr = null;
  for (var attempt = 0; attempt < 2; attempt++) {
    try {
      var lines = fs.readFileSync(resumeQueueFile, 'utf8').split('\n');
      resumePointCacheKey = key;
      resumePointCacheLines = lines;
      return lines;
    } catch (queueReadErr) {
      lastErr = queueReadErr;
    }
  }
  if (resumePointCacheLines) {
    debug_log('[Resume] queue read failed (' + (lastErr ? lastErr.message : 'unknown') + ') — using the cached copy');
    return resumePointCacheLines;
  }
  throw new Error(resumeFriendlyReadError(lastErr));
}
// --- Resume Queue Loader (index-v23, v3.0, Dec 11 2026) END ---------

function resumePointAtLine(lines, line) {
  if (!resumeEngine) {
    throw new Error('resume engine unavailable');
  }
  var total = lines.length;
  var n = (typeof line === 'number' && isFinite(line)) ? Math.floor(line) : 0;
  n = Math.max(0, Math.min(n, total));
  var st = resumeEngine.scanExecuted(lines, n);
  return {
    line: n,
    total: total,
    x: st.pos.x,
    y: st.pos.y,
    z: st.pos.z,
    safeZ: st.maxZ,
    units: st.units
  };
}

function resumeBankFileName() {
  // Amend 21 (v3.6.0): the recorded run's file name,
  // cleaned the way the client cleans it (a resumed
  // run's name carries its " (resumed)" tail). The
  // find's answer names this file so the dialog can
  // say outright which file was searched.
  var n = (status && status.comms && status.comms.resumeFileName) ? String(status.comms.resumeFileName) : '';
  return n.replace(/(\s\(resumed\))+$/, '');
}

function resumeFindLines(lines, targetMm) {
  // Reverse lookup. targetMm is the live WORK position in mm (the
  // server always stores DRO positions in mm). File positions are
  // tracked in the file's own units; the target is converted using
  // the units in effect at each line.
  //
  // Amend 20 (v3.6.0, Dennis's Dec 15 2026 nuance): three tiers.
  // Tier 1 is the original match -- a motion line whose END lands
  // within tolerance in X and Y (0.5 mm in a mm file, 0.02 in in
  // an inch file). But a job stops where it stops: mid-move, most
  // of the time, and the operator jogs to the visible end of the
  // cut, which sits ON a segment, not at its end -- tier 1 alone
  // answered "no line ends at that position" to exactly the spot
  // the feature exists for. So when no endpoint lands, tier 2
  // returns cutting lines (G1/G2/G3; arcs ride their chord) whose
  // SEGMENT passes within 5x tolerance of the tool, labeled with
  // the distance -- the line the tool is sitting on. When even
  // that fails, tier 3 offers the single closest cutting line
  // END, labeled with its distance, instead of a dead end. The
  // parse is modal now (resumeParseAllG): every G word counts,
  // and bare-coordinate lines keep the last motion mode, so
  // posts that do not repeat G1 still track.
  var total = lines.length;
  var globalMaxZ = null;
  if (resumeEngine) {
    globalMaxZ = resumeEngine.scanExecuted(lines, total).maxZ;
  }
  var pos = { x: 0, y: 0, z: 0 };
  var absolute = true;
  var units = 21;
  var motionMode = null;
  var matches = [];
  var segMatches = [];
  var nearestEnd = null;
  // A candidate's "segment end" flag can only be decided once the
  // NEXT motion line is known (it changes Y by more than ~a stepover,
  // or it retracts Z to the file's safe height), so candidates are
  // held in `pending` and resolved one motion line later.
  var pending = null;
  function flushPending(nextDeltaY, nextZ, hasNext) {
    if (!pending) {
      return;
    }
    var segEnd = false;
    if (!hasNext) {
      segEnd = true; // no further motion: end of program
    } else if (nextDeltaY !== null && Math.abs(nextDeltaY) > pending.tol * 2) {
      segEnd = true;
    } else if (globalMaxZ !== null && nextZ !== null && Math.abs(nextZ - globalMaxZ) < 0.001) {
      segEnd = true;
    }
    pending.segmentEnd = segEnd;
    matches.push(pending);
    pending = null;
  }
  for (var i = 0; i < total; i++) {
    var w = resumeParseWords(lines[i]);
    var gs = resumeParseAllG(lines[i]);
    var explicitMotion = null;
    for (var gi = 0; gi < gs.length; gi++) {
      var gv = gs[gi];
      if (gv === 20 || gv === 21) {
        units = gv;
      } else if (gv === 90) {
        absolute = true;
      } else if (gv === 91) {
        absolute = false;
      } else if (gv === 0 || gv === 1 || gv === 2 || gv === 3) {
        motionMode = gv;
        explicitMotion = gv;
      }
    }
    var hasAxes = (typeof w.X === 'number' || typeof w.Y === 'number' || typeof w.Z === 'number');
    var isMotion = (explicitMotion !== null) || (motionMode !== null && hasAxes);
    if (!isMotion) {
      continue;
    }
    var modeHere = (explicitMotion !== null) ? explicitMotion : motionMode;
    var prev = { x: pos.x, y: pos.y, z: pos.z };
    var axes = ['X', 'Y', 'Z'];
    for (var a = 0; a < 3; a++) {
      var letter = axes[a];
      if (typeof w[letter] === 'number') {
        var key = letter.toLowerCase();
        pos[key] = absolute ? w[letter] : pos[key] + w[letter];
      }
    }
    flushPending(pos.y - prev.y, pos.z, true);
    var tol = (units === 20) ? 0.02 : 0.5;
    var scale = (units === 20) ? (1 / 25.4) : 1;
    var tx = targetMm.x * scale;
    var ty = targetMm.y * scale;
    var dx = pos.x - tx;
    var dy = pos.y - ty;
    if (Math.abs(dx) <= tol && Math.abs(dy) <= tol) {
      var zClose = false;
      if (typeof targetMm.z === 'number') {
        zClose = Math.abs(pos.z - targetMm.z * scale) <= tol;
      }
      pending = {
        line: i + 1,
        x: pos.x,
        y: pos.y,
        z: pos.z,
        dist: Math.sqrt(dx * dx + dy * dy),
        zClose: zClose,
        tol: tol,
        units: units,
        segmentEnd: false
      };
    }
    if (modeHere === 1 || modeHere === 2 || modeHere === 3) {
      var endDist = Math.sqrt(dx * dx + dy * dy);
      if (!nearestEnd || endDist < nearestEnd.dist || (endDist === nearestEnd.dist && (i + 1) > nearestEnd.line)) {
        nearestEnd = { line: i + 1, x: pos.x, y: pos.y, z: pos.z, dist: endDist, units: units };
      }
      var sx = pos.x - prev.x;
      var sy = pos.y - prev.y;
      var segLen2 = sx * sx + sy * sy;
      if (segLen2 > 0) {
        var tt = ((tx - prev.x) * sx + (ty - prev.y) * sy) / segLen2;
        tt = Math.max(0, Math.min(1, tt));
        var cx = prev.x + tt * sx;
        var cy = prev.y + tt * sy;
        var sdx = cx - tx;
        var sdy = cy - ty;
        var segDist = Math.sqrt(sdx * sdx + sdy * sdy);
        if (segDist <= tol * 5) {
          var cz = prev.z + tt * (pos.z - prev.z);
          var segZClose = false;
          if (typeof targetMm.z === 'number') {
            segZClose = Math.abs(cz - targetMm.z * scale) <= tol;
          }
          segMatches.push({
            line: i + 1,
            x: pos.x,
            y: pos.y,
            z: pos.z,
            nearX: cx,
            nearY: cy,
            dist: segDist,
            zClose: segZClose,
            units: units
          });
        }
      }
    }
  }
  flushPending(null, null, false);
  var out = [];
  if (matches.length) {
    matches.sort(function(a, b) {
      if (a.segmentEnd !== b.segmentEnd) {
        return a.segmentEnd ? -1 : 1;
      }
      if (a.zClose !== b.zClose) {
        return a.zClose ? -1 : 1;
      }
      if (a.line !== b.line) {
        return b.line - a.line;
      }
      return a.dist - b.dist;
    });
    for (var k = 0; k < Math.min(matches.length, 10); k++) {
      out.push({ line: matches[k].line, x: matches[k].x, y: matches[k].y, z: matches[k].z, dist: matches[k].dist, match: 'endpoint', units: matches[k].units });
    }
  } else if (segMatches.length) {
    segMatches.sort(function(a, b) {
      if (a.dist !== b.dist) {
        return a.dist - b.dist;
      }
      if (a.zClose !== b.zClose) {
        return a.zClose ? -1 : 1;
      }
      return b.line - a.line;
    });
    for (var k2 = 0; k2 < Math.min(segMatches.length, 5); k2++) {
      out.push({ line: segMatches[k2].line, x: segMatches[k2].x, y: segMatches[k2].y, z: segMatches[k2].z, nearX: segMatches[k2].nearX, nearY: segMatches[k2].nearY, dist: segMatches[k2].dist, match: 'segment', units: segMatches[k2].units });
    }
  } else if (nearestEnd) {
    out.push({ line: nearestEnd.line, x: nearestEnd.x, y: nearestEnd.y, z: nearestEnd.z, dist: nearestEnd.dist, match: 'nearest', units: nearestEnd.units });
  }
  return { candidates: out, total: total };
}


function resumePublishStopPoint(candidate) {
  try {
    status.comms.resumeStopX = null;
    status.comms.resumeStopY = null;
    status.comms.resumeStopZ = null;
    status.comms.resumeStopSafeZ = null;
    status.comms.resumeStopUnits = null;
    if (!candidate || !resumeEngine) {
      return;
    }
    var lines = null;
    if (candidate.source === 'shelved' && candidate.fileKey) {
      var bankFile = resumeBankQueueFile(candidate.fileKey);
      if (!fs.existsSync(bankFile)) {
        return;
      }
      lines = fs.readFileSync(bankFile, 'utf8').split('\n');
    } else {
      lines = resumeLoadQueueLinesCached();
    }
    var pt = resumePointAtLine(lines, candidate.executed);
    status.comms.resumeStopX = pt.x;
    status.comms.resumeStopY = pt.y;
    status.comms.resumeStopZ = pt.z;
    status.comms.resumeStopSafeZ = pt.safeZ;
    status.comms.resumeStopUnits = pt.units;
  } catch (stopPointErr) {
    debug_log('[Resume] stop-point publish failed: ' + stopPointErr.message);
  }
}
// --- Stopping Point + Writer Watchdog (index-v20, Dec 11 2026) END ---

// --- Manual Resume From Loaded File (index-v21, Dec 11 2026) BEGIN ---
// v2.0.4: when the operator loads a file the program has NO recorded
// stop for (e.g. the bank lived on a PC that died), Resume Job used to
// dead-end at a warning whose question ("are you sure this is the
// file?") had no Yes. Now the operator can confirm the loaded file;
// the frontend uploads that exact loaded copy to /manualresume/prepare,
// the server normalizes it exactly like runJob does (comments and
// blanks stripped), and the manual dialog can then use the stopping
// point readout, the reverse lookup, and a guided pickup against those
// lines. Nothing runs until the operator confirms the pickup in the
// manual dialog. Preparing a manual resume never touches the recorded
// banks — a recorded job can still be resumed afterwards.
var manualResumeState = null;

function manualResumeNormalize(data) {
  var out = [];
  var raw = String(data || '').split('\n');
  for (var i = 0; i < raw.length; i++) {
    var line = raw[i].replace('%', '').split(';');
    var tosend = line[0].trim();
    if (tosend.length > 0) {
      out.push(tosend);
    }
  }
  return out;
}

function manualResumePrepare(fileName, fileSize, data) {
  if (status.comms.connectionStatus === 3) {
    throw new Error('a job is running — stop it before preparing a manual resume');
  }
  var lines = manualResumeNormalize(data);
  if (!lines.length) {
    throw new Error('the loaded file contains no executable G-code lines');
  }
  manualResumeState = {
    fileName: String(fileName || 'job'),
    fileSize: (typeof fileSize === 'number' && isFinite(fileSize) && fileSize > 0) ? Math.floor(fileSize) : null,
    lines: lines,
    preparedAt: new Date().getTime()
  };
  debug_log('[Manual Resume] prepared ' + manualResumeState.fileName + ' (' + lines.length + ' executable lines)');
  return { fileName: manualResumeState.fileName, fileSize: manualResumeState.fileSize, total: lines.length };
}

function manualResumeLines() {
  return (manualResumeState && manualResumeState.lines && manualResumeState.lines.length) ? manualResumeState.lines : null;
}

function resumeManualJob(requestedLine) {
  if (!resumeEngine) {
    resumeEmitInfo('Manual resume is unavailable (resume-engine.js missing).');
    return;
  }
  if (status.comms.connectionStatus === 3) {
    resumeEmitInfo('A job is already running — stop it before resuming another.');
    return;
  }
  if (status.comms.connectionStatus < 1) {
    resumeEmitInfo('Not connected to a machine — connect first, then resume.');
    return;
  }
  var lines = manualResumeLines();
  if (!lines) {
    resumeEmitInfo('Manual resume is not ready: open Resume Job, choose "Yes — use this file", and let the program prepare the loaded file first.');
    return;
  }
  resumeArchiveStateOnce();
  var total = lines.length;
  var pickup = (typeof requestedLine === 'number' && isFinite(requestedLine)) ? Math.floor(requestedLine) : 0;
  pickup = Math.max(1, Math.min(pickup, total));
  var plan = resumeEngine.buildResumePlan(lines, pickup);
  gcodeQueue.length = 0;
  queuePointer = 0;
  sentBuffer.length = 0;
  for (var p = 0; p < plan.preamble.length; p++) {
    addQToEnd(plan.preamble[p]);
  }
  for (var i = plan.restartIndex; i < lines.length; i++) {
    if (lines[i].length > 0) {
      addQToEnd(lines[i]);
    }
  }
  jobStartTime = new Date().getTime();
  resumeJobMeta = {
    fileName: manualResumeState.fileName + ' (resumed)',
    fileKey: manualResumeState.fileKey || resumeBankKey(manualResumeState.fileName, manualResumeState.fileSize),
    fileSize: manualResumeState.fileSize,
    total: gcodeQueue.length,
    startedAt: jobStartTime,
    elapsedBaseMs: 0,
    lineDomain: 'queue',
    originFileName: manualResumeState.fileName,
    originLineOffset: plan.restartIndex - plan.preamble.length
  };
  try {
    resumeWriteFileAtomic(resumeQueueFile, gcodeQueue.join('\n'), true);
  } catch (manualRequeueErr) {
    debug_log('[Manual Resume] re-capture failed: ' + manualRequeueErr.message);
  }
  resumeWriteState(true);
  jobGuardNoteStart(jobContentFingerprint(gcodeQueue.join('\n')), manualResumeState.fileName);
  clearInterval(queueCounter);
  queueCounter = setInterval(function() {
    status.comms.queue = gcodeQueue.length - queuePointer
    resumeCaptureProgress();
    if (jogWindow) {
      jogWindow.setProgressBar(queuePointer / gcodeQueue.length)
    }
  }, 500);
  send1Q();
  status.comms.connectionStatus = 3;
  resumeJobLog('resumed', {
    fileName: manualResumeState.fileName,
    fileKey: resumeJobMeta.fileKey,
    fileSize: manualResumeState.fileSize,
    total: total,
    executed: pickup
  });
  resumeEmitInfo('Manual resume (no recorded stop): the operator confirmed ' + manualResumeState.fileName + '; picking up at line ' + pickup + ' of ' + total + ', restarting from line ' + (plan.restartIndex + 1) + ' (' + plan.entryMode + ' entry). Make sure the machine is homed and the work zeros are untouched before the tool reaches the work.');
}
// --- Manual Resume From Loaded File (index-v21, Dec 11 2026) END ---


function resumeCaptureClear() {
  // Per-file banks (index-v16): a completed job's shelved bank (if any is
  // still on the shelf for its key) is cleared too — it has nothing left
  // to resume.
  var clearedKey = resumeJobMeta ? (resumeJobMeta.fileKey || resumeBankKey(resumeJobMeta.fileName, resumeJobMeta.fileSize)) : null;
  resumeJobMeta = null;
  // Invalidate any async state write still in flight: without this its
  // rename could resurrect the banked state file just deleted below.
  resumeStateGeneration++;
  resumeStateWritePending = null;
  resumeLastBankedPointer = -1;
  status.comms.resumeAvailable = false;
  try {
    // Restart Redesign (index-v18): take the backup chains too, or the
    // boot recovery would resurrect a job that finished / was cleared.
    resumeRemoveWithBackups(resumeStateFile);
    resumeRemoveWithBackups(resumeQueueFile);
  } catch (resumeClearErr) {
    debug_log('E-Stop Job Resume: clear failed: ' + resumeClearErr.message);
  }
  if (clearedKey) {
    resumeRemoveBank(clearedKey);
  }
  resumePublishRecovery();
}

function resumeRestoreAvailability() {
  // Once per run: if a previous session banked an unfinished job (the app
  // or the machine died mid-job), offer it for resume in this session too.
  if (resumeRestored) {
    return;
  }
  resumeRestored = true;
  if (!resumeEngine) {
    return;
  }
  // Restart Redesign (index-v18): validate the on-disk records before
  // anything reads them — a crash can leave a primary zeroed or torn,
  // in which case the newest valid backup takes its place.
  resumeBootRecoverFiles();
  try {
    // Per-file banks (index-v16): publish whatever is on the shelf. A
    // legacy single bank needs no migration step — it IS the active bank
    // below, and the shelve-on-capture path files it into the store the
    // first time a different job starts.
    resumePublishBanks();
    var bankCount = (status.comms.resumeBanks || []).length;
    if (bankCount > 0) {
      debug_log('E-Stop Job Resume: ' + bankCount + ' shelved bank(s) available in the per-file store');
    }
    if (fs.existsSync(resumeStateFile) && fs.existsSync(resumeQueueFile)) {
      var savedResume = JSON.parse(fs.readFileSync(resumeStateFile, 'utf8'));
      if (savedResume && !savedResume.finished && savedResume.executedPointer > 0 && savedResume.executedPointer < savedResume.total) {
        status.comms.resumeAvailable = true;
        status.comms.resumeFileName = savedResume.fileName;
        status.comms.resumeFileKey = savedResume.fileKey || resumeBankKey(savedResume.fileName, savedResume.fileSize);
        status.comms.resumeFileSize = (typeof savedResume.fileSize === 'number') ? savedResume.fileSize : null;
        status.comms.resumeExecuted = savedResume.executedPointer;
        status.comms.resumeTotal = savedResume.total;
        status.comms.resumeLineDomain = savedResume.lineDomain || 'file';
        status.comms.resumeOriginFileName = savedResume.originFileName || null;
        status.comms.resumeOriginLineOffset = (typeof savedResume.originLineOffset === 'number') ? savedResume.originLineOffset : null;
        debug_log('E-Stop Job Resume: interrupted job available: ' + savedResume.fileName + ' at line ' + savedResume.executedPointer + ' of ' + savedResume.total);
      }
    }
    resumePublishRecovery();
  } catch (resumeRestoreErr) {
    debug_log('E-Stop Job Resume: restore check failed: ' + resumeRestoreErr.message);
  }
}

// Per-file banks (index-v16): the frontend emits resumeSelectBank when a
// loaded file has a shelved bank. Promote that bank back to the active
// bank files so the existing Resume button / dialog / resumeLastJob flow
// work on it unchanged. Any different unfinished active bank is shelved
// first — switching files never destroys a resume point.
function resumePromoteBank(key) {
  if (!resumeEngine || !key) {
    return;
  }
  if (status.comms.connectionStatus === 3) {
    resumeEmitInfo('A job is running — its bank cannot be swapped right now.');
    return;
  }
  try {
    var activeKey = null;
    if (fs.existsSync(resumeStateFile)) {
      var activeState = JSON.parse(fs.readFileSync(resumeStateFile, 'utf8'));
      if (activeState) {
        activeKey = activeState.fileKey || resumeBankKey(activeState.fileName, activeState.fileSize);
      }
    }
    if (activeKey === key) {
      return; // already the active bank; the Resume offer already points at it
    }
    var store = resumeLoadBanks();
    var entry = store.banks[key];
    if (!entry) {
      return;
    }
    var shelfQueue = resumeBankQueueFile(key);
    if (!fs.existsSync(shelfQueue)) {
      debug_log('E-Stop Job Resume: shelved queue missing for key ' + key);
      return;
    }
    resumeShelveActiveBank(key);
    store = resumeLoadBanks(); // reload: shelving just rewrote the store
    // Authoritative swap: bump the generation so no in-flight async
    // progress write can rename over the promoted bank.
    resumeStateGeneration++;
    resumeStateWritePending = null;
    fs.copyFileSync(shelfQueue, resumeQueueFile);
    resumeFsyncFile(resumeQueueFile);
    var promotedState = {
      fileName: entry.fileName,
      fileKey: entry.fileKey,
      fileSize: entry.fileSize,
      total: entry.total,
      sentPointer: entry.sentPointer,
      executedPointer: entry.executedPointer,
      lineDomain: entry.lineDomain || 'file',
      originFileName: entry.originFileName || null,
      originLineOffset: (typeof entry.originLineOffset === 'number') ? entry.originLineOffset : null,
      startedAt: entry.startedAt,
      updatedAt: entry.updatedAt,
      finished: false
    };
    resumeWriteFileAtomic(resumeStateFile, JSON.stringify(promotedState), true);
    resumeLastBankedPointer = entry.executedPointer;
    delete store.banks[key];
    resumeSaveBanks(store);
    if (fs.existsSync(shelfQueue)) {
      fs.unlinkSync(shelfQueue);
    }
    status.comms.resumeAvailable = true;
    status.comms.resumeFileName = entry.fileName;
    status.comms.resumeFileKey = entry.fileKey;
    status.comms.resumeFileSize = entry.fileSize;
    status.comms.resumeExecuted = entry.executedPointer;
    status.comms.resumeTotal = entry.total;
    status.comms.resumeLineDomain = entry.lineDomain || 'file';
    status.comms.resumeOriginFileName = entry.originFileName || null;
    status.comms.resumeOriginLineOffset = (typeof entry.originLineOffset === 'number') ? entry.originLineOffset : null;
    resumePublishRecovery();
    resumeEmitInfo('Bank for ' + entry.fileName + ' restored: stopped at line ' + entry.executedPointer + ' of ' + entry.total + ' — press Resume Job to pick it up.');
    debug_log('E-Stop Job Resume: bank promoted for ' + entry.fileName + ' at line ' + entry.executedPointer);
  } catch (resumePromoteErr) {
    debug_log('E-Stop Job Resume: bank promotion failed: ' + resumePromoteErr.message);
  }
}

// --- Assign a file identity to a bank that has none (index-v17, Dec 8 2026)
// Dennis's addition to per-file banks: legacy banks know only their stop
// line (fileName is literally "job (resumed)...", no real name / size),
// and index-v16 could only heal that identity by resuming with the real
// file loaded. Dennis may need to run ANOTHER file first (his example:
// a clearance pocket around a deep carve, because the bit is too short
// and the router would hit the top of the material), so the Resume
// dialog now lets him TELL the bank which file it belongs to: the
// frontend sends the chosen file's name (+ size when picked through the
// file picker) and this updates the ACTIVE bank's state in place. From
// then on shelving / return-offers key on that identity exactly as for
// any index-v16 bank.
function resumeAssignBankIdentity(fileName, fileSize) {
  if (status.comms.connectionStatus === 3) {
    resumeEmitInfo('A job is running - bank identity can only be assigned while stopped.');
    return;
  }
  var cleanName = String(fileName || '').replace(/[\r\n]/g, ' ').trim();
  if (!cleanName) {
    resumeEmitInfo('No file name given - bank identity not assigned.');
    return;
  }
  var cleanSize = (typeof fileSize === 'number' && isFinite(fileSize) && fileSize > 0) ? Math.floor(fileSize) : null;
  try {
    if (!fs.existsSync(resumeStateFile) || !fs.existsSync(resumeQueueFile)) {
      resumeEmitInfo('No interrupted job bank was found to assign.');
      return;
    }
    var state = JSON.parse(fs.readFileSync(resumeStateFile, 'utf8'));
    if (!resumeBankIsUnfinished(state)) {
      resumeEmitInfo('The banked job is already finished - nothing to assign.');
      return;
    }
    var oldKey = state.fileKey || resumeBankKey(state.fileName, state.fileSize);
    state.fileName = cleanName;
    state.fileSize = cleanSize;
    state.fileKey = resumeBankKey(cleanName, cleanSize);
    state.updatedAt = new Date().getTime();
    // Authoritative write: supersede any async progress snapshot still in
    // flight so it cannot rename the old identity back over this one.
    resumeStateGeneration++;
    resumeStateWritePending = null;
    resumeWriteFileAtomic(resumeStateFile, JSON.stringify(state), true);
    resumeLastBankedPointer = state.executedPointer;
    // If the stopped job's capture meta is still around, keep it in step
    // so a later state write cannot resurrect the old identity.
    if (resumeJobMeta && resumeJobMeta.total === state.total) {
      resumeJobMeta.fileName = cleanName;
      resumeJobMeta.fileKey = state.fileKey;
      resumeJobMeta.fileSize = cleanSize;
    }
    status.comms.resumeAvailable = true;
    status.comms.resumeFileName = state.fileName;
    status.comms.resumeFileKey = state.fileKey;
    status.comms.resumeFileSize = state.fileSize;
    // If this bank had also been shelved under its old key (an earlier
    // session can shelve the legacy bank), drop that stale shelf entry:
    // the identity lives in the active bank now, under the new key.
    if (oldKey && oldKey !== state.fileKey) {
      resumeRemoveBank(oldKey);
    }
    var sizeText = cleanSize ? ' (' + cleanSize + ' bytes)' : ' (size unknown)';
    resumeEmitInfo('Bank assigned to file ' + cleanName + sizeText + ' at line ' + state.executedPointer + ' of ' + state.total + ' - load that file any time to resume it; other files can run first.');
    debug_log('E-Stop Job Resume: bank assigned to file ' + cleanName + ' (key ' + state.fileKey + ') at line ' + state.executedPointer + ' of ' + state.total);
  } catch (resumeAssignErr) {
    debug_log('E-Stop Job Resume: bank assignment failed: ' + resumeAssignErr.message);
    resumeEmitInfo('Bank assignment failed: ' + resumeAssignErr.message);
  }
}
// --- end resumeAssignBankIdentity (index-v17)

function resumeEmitInfo(text) {
  io.sockets.emit('data', {
    'command': '[job resume]',
    'response': text,
    'type': 'info'
  });
}

function resumeLastJob(requestedLine, adoptIdentity, override) {
  if (!resumeEngine) {
    resumeEmitInfo('Job resume is unavailable (resume-engine.js missing).');
    return;
  }
  if (status.comms.connectionStatus === 3) {
    resumeEmitInfo('A job is already running — stop it before resuming another.');
    return;
  }
  if (status.comms.connectionStatus < 1) {
    resumeEmitInfo('Not connected to a machine — connect first, then resume.');
    return;
  }
  // v2.0.2: archive the current records before the resume re-capture
  // overwrites them (once per launch).
  resumeArchiveStateOnce();
  var savedResume;
  var savedLines;
  try {
    savedResume = JSON.parse(fs.readFileSync(resumeStateFile, 'utf8'));
    savedLines = fs.readFileSync(resumeQueueFile, 'utf8').split('\n');
  } catch (resumeReadErr) {
    resumeEmitInfo('No interrupted job was found to resume.');
    return;
  }
  if (!savedResume || savedResume.finished || !savedLines.length) {
    resumeEmitInfo('No interrupted job was found to resume.');
    return;
  }
  // Per-file banks (index-v16): banks written before file identity was
  // threaded through /runjob carry no fileKey (the live Dec 8 bank is
  // literally named "job (resumed)..."). When the operator resumes with
  // the real file loaded, the frontend passes that file's name + size:
  // adopt it as this bank's identity so shelving, completion-clearing and
  // the return-offer all key on the real file from here on.
  if (!savedResume.fileKey && adoptIdentity && adoptIdentity.fileName) {
    savedResume.fileName = adoptIdentity.fileName;
    savedResume.fileSize = (typeof adoptIdentity.fileSize === 'number' && adoptIdentity.fileSize > 0) ? Math.floor(adoptIdentity.fileSize) : null;
    savedResume.fileKey = resumeBankKey(savedResume.fileName, savedResume.fileSize);
    debug_log('E-Stop Job Resume: legacy bank adopted file identity: ' + savedResume.fileName + ' (key ' + savedResume.fileKey + ')');
  }
  // The operator may type a line number in the Resume dialog to pick the
  // pickup point themselves (Dennis's spec). It is clamped to the file and
  // never past the recorded stop point: the controller may not have cut
  // beyond it, so resuming past it could skip uncut material. (index-v18:
  // an explicit operator override confirmed in the dialog is the one
  // exception — see resumeComputeStopPointer. Either way the outcome is
  // announced in the log; the clamp is never silent anymore.)
  var stopPointer = resumeComputeStopPointer(savedResume.executedPointer, savedLines.length, requestedLine, !!override);
  if (typeof requestedLine === 'number' && isFinite(requestedLine) && stopPointer !== savedResume.executedPointer) {
    if (override && stopPointer > savedResume.executedPointer) {
      resumeEmitInfo('Resume line set by operator OVERRIDE: starting at line ' + stopPointer + ' — PAST the recorded stop point (line ' + savedResume.executedPointer + '). The operator confirmed this in the dialog; material between the stop point and line ' + stopPointer + ' will NOT be cut by this resume.');
    } else {
      resumeEmitInfo('Resume line set by operator: line ' + stopPointer + ' (recorded stop point was line ' + savedResume.executedPointer + ').');
    }
  } else if (typeof requestedLine === 'number' && isFinite(requestedLine) && Math.floor(requestedLine) > savedResume.executedPointer && !override) {
    resumeEmitInfo('Requested line ' + Math.floor(requestedLine) + ' is past the recorded stop point (line ' + savedResume.executedPointer + ') and no override was confirmed — resuming from the recorded stop point.');
  }
  var plan = resumeEngine.buildResumePlan(savedLines, stopPointer);
  gcodeQueue.length = 0;
  queuePointer = 0;
  sentBuffer.length = 0;
  for (var p = 0; p < plan.preamble.length; p++) {
    addQToEnd(plan.preamble[p]);
  }
  for (var i = plan.restartIndex; i < savedLines.length; i++) {
    if (savedLines[i].length > 0) {
      addQToEnd(savedLines[i]);
    }
  }
  jobStartTime = new Date().getTime();
  // Re-capture the resumed job so progress banking and the completion
  // clear keep working exactly as for a fresh job.
  resumeJobMeta = {
    fileName: savedResume.fileName + ' (resumed)',
    // The bank's identity stays the ORIGINAL file's key, not the
    // " (resumed)" display name: completion clears the right shelf entry
    // and a later switch shelves the resumed job under its real file.
    fileKey: savedResume.fileKey || resumeBankKey(savedResume.fileName, savedResume.fileSize),
    fileSize: (typeof savedResume.fileSize === 'number') ? savedResume.fileSize : null,
    total: gcodeQueue.length,
    startedAt: jobStartTime,
    elapsedBaseMs: (typeof savedResume.elapsedMs === 'number') ? savedResume.elapsedMs : 0,
    lineDomain: 'queue',
    originFileName: savedResume.originFileName || savedResume.fileName,
    originLineOffset: plan.restartIndex - plan.preamble.length
  };
  try {
    resumeWriteFileAtomic(resumeQueueFile, gcodeQueue.join('\n'), true);
  } catch (resumeRequeueErr) {
    debug_log('E-Stop Job Resume: re-capture failed: ' + resumeRequeueErr.message);
  }
  resumeWriteState(true);
  jobGuardNoteStart(jobContentFingerprint(gcodeQueue.join('\n')), savedResume.fileName); // Duplicate-Job Guard (index-v19): a resumed job is an active job too
  clearInterval(queueCounter);
  queueCounter = setInterval(function() {
    status.comms.queue = gcodeQueue.length - queuePointer
    resumeCaptureProgress();
    if (jogWindow) {
      jogWindow.setProgressBar(queuePointer / gcodeQueue.length)
    }
  }, 500);
  send1Q(); // send first line
  status.comms.connectionStatus = 3;
  resumeJobLog('resumed', {
    fileName: savedResume.fileName,
    fileKey: savedResume.fileKey || null,
    fileSize: (typeof savedResume.fileSize === 'number') ? savedResume.fileSize : null,
    total: savedResume.total,
    executed: stopPointer
  });
  if (plan.entryMode === 'groove') {
    resumeEmitInfo('Resuming ' + savedResume.fileName + ': stopped at executed line ' + stopPointer + ' of ' + savedResume.total + '; no safe retract within ' + plan.retractWindow + ' lines of the pickup, so re-entering the cut groove at line ' + (plan.restartIndex + 1) + '. Make sure the machine is homed and Z is re-zeroed before the tool reaches the work.');
  } else {
    resumeEmitInfo('Resuming ' + savedResume.fileName + ': stopped at executed line ' + stopPointer + ' of ' + savedResume.total + '; restarting from line ' + (plan.restartIndex + 1) + ' at the last safe retract. Make sure the machine is homed and Z is re-zeroed before the tool reaches the work.');
  }
}
var jobStartTime = false;
var jobCompletedMsg = ""; // message sent when job is done
var uploadedgcode = ""; // var to store uploaded gcode
var uploadedworkspace = ""; // var to store uploaded OpenBuildsCAM Workspace

mkdirp(uploadsDir).then(made =>
  debug_log('Created Uploads Temp Directory'))

// Check USB Selective Suspend Settings
function checkPowerSettings() {
  if (process.platform == 'win32') {
    debug_log("Checking Power Settings")
    var powerplan = "",
      usbselectiveAC = false,
      usbselectiveDC = false;
    const {
      exec
    } = require('child_process');

    const cfg = exec('powercfg /GETACTIVESCHEME', function(error, stdout, stderr) {
      if (error) {
        debug_log(error.stack);
        debug_log('Error code: ' + error.code);
        debug_log('Signal received: ' + error.signal);
      }
      // console.log('Child Process STDOUT: ' + stdout);
      // console.log('Child Process STDERR: ' + stderr);
      powerplan = stdout.split(":")[1].split("()")[0].trim()
    });

    cfg.on('exit', function(code) {
      debug_log('powercfg /GETACTIVESCHEME exited with exit code ' + code);
      if (code == 0) {
        const usbsetting = exec('powercfg /q ' + powerplan, function(error, stdout, stderr) {
          if (error) {
            debug_log(error.stack);
            debug_log('Error code: ' + error.code);
            debug_log('Signal received: ' + error.signal);
          }
          // console.log('Child Process STDOUT: ' + stdout);
          // console.log('Child Process STDERR: ' + stderr);
          usbselective = (stdout.slice(stdout.search("USB selective suspend setting") - 1)).split("\n")
          usbselective.length = 7;

          if (usbselective[5].indexOf("0x00000000") != -1) {
            debug_log("USB Selective Suspend DISABLED on AC power ")
            status.driver.powersettings.usbselectiveAC = false;
          } else if (usbselective[5].indexOf("0x00000001") != -1) {
            debug_log("USB Selective Suspend ENABLED on AC power ")
            status.driver.powersettings.usbselectiveAC = true;
          }

          if (usbselective[6].indexOf("0x00000000") != -1) {
            debug_log("USB Selective Suspend DISABLED on DC power ")
            status.driver.powersettings.usbselectiveDC = false;
          } else if (usbselective[6].indexOf("0x00000001") != -1) {
            debug_log("USB Selective Suspend ENABLED on DC power ")
            status.driver.powersettings.usbselectiveDC = true;
          }
        });
        usbsetting.on('exit', function(code) {
          debug_log('powercfg /q exited with exit code ' + code);
          setTimeout(function() {
            debug_log(status.driver.powersettings.usbselectiveDC, status.driver.powersettings.usbselectiveAC)
          }, 100);
        })
      }
    });
    //  end USB Selective Suspend
  }
}


var oldiplist;
var oldpinslist;
// v3.1.1 (Dennis, Dec 12 2026): the base identity icon (tray,
// balloon, taskbar overlay) is the SBL logo -- the same
// app/img/sbl-logo.jpg the program header and splash use.
// app/icon.png was the OpenBuilds gear.
const iconPath = path.join(__dirname, 'app/img/sbl-logo.jpg');
const iconNoComm = path.join(__dirname, 'app/icon-notconnected.png');
const iconPlay = path.join(__dirname, 'app/icon-play.png');
const iconStop = path.join(__dirname, 'app/icon-stop.png');
const iconPause = path.join(__dirname, 'app/icon-pause.png');
const iconAlarm = path.join(__dirname, 'app/icon-bell.png');

var iosocket;
var lastCommand = false
var gcodeQueue = [];
var queuePointer = 0;
var statusLoop;
var frontEndUpdateLoop, sysinfoUpdateLoop

var queueCounter;
var listPortsLoop;

var GRBL_RX_BUFFER_SIZE = 127; // 128 characters
var GRBLHAL_RX_BUFFER_SIZE = 1023; // 128 characters
var sentBuffer = [];

var xPos = 0.00;
var yPos = 0.00;
var zPos = 0.00;
var aPos = 0.00;
var xOffset = 0.00;
var yOffset = 0.00;
var zOffset = 0.00;
var aOffset = 0.00;


var feedOverride = 100,
  spindleOverride = 100;


//regex to identify MD5hash on sdupload later
var re = new RegExp("^[a-f0-9]{32}");

var status = {
  login: false,
  driver: {
    version: require('./package').version,
    ipaddress: ip.address(),
    operatingsystem: false,
    powersettings: {
      usbselectiveAC: null,
      usbselectiveDC: null
    },
  },
  machine: {
    name: '',
    has4thAxis: false,
    inputs: [],
    overrides: {
      feedOverride: 100, //
      spindleOverride: 100, //
      realFeed: 0, //
      realSpindle: 0 //
    },
    //
    tool: {
      nexttool: {
        number: 0,
        line: ""
      }
    },
    modals: {
      //motionmode: "G0", // G0, G1, G2, G3, G38.2, G38.3, G38.4, G38.5, G80
      coordinatesys: "G54", // G54, G55, G56, G57, G58, G59
      plane: "G17", // G17, G18, G19
      distancemode: "G90", // G90, G91
      arcdistmode: "G91.1", // G91.1
      feedratemode: "G94", // G93, G94
      unitsmode: "G21", // G20, G21
      radiuscomp: "G40", // G40
      tlomode: "G49", // G43.1, G49
      // programmode: "M0", // M0, M1, M2, M30
      spindlestate: "M5", // M3, M4, M5
      coolantstate: "M9", // M7, M8, M9
      homedRecently: false
      // tool: "0",
      // spindle: "0",
      // feedrate: "0"
    },
    probe: {
      x: 0.00,
      y: 0.00,
      z: 0.00,
      state: -1
    },
    position: {
      work: {
        x: 0,
        y: 0,
        z: 0,
        a: 0,
        e: 0
      },
      offset: {
        x: 0,
        y: 0,
        z: 0,
        a: 0,
        e: 0
      }

    },
    firmware: {
      type: "",
      platform: "",
      version: "",
      date: "",
      buffer: [],
      features: [],
      blockBufferSize: 0,
      rxBufferSize: 0,
    },
  },
  comms: {
    connectionStatus: 0, //0 = not connected, 1 = opening, 2 = connected, 3 = playing, 4 = paused, 5 = alarm, 6 = firmware upgrade
    runStatus: "Pending", // 0 = init, 1 = idle, 2 = alarm, 3 = stop, 4 = run, etc?
    queue: 0,
    blocked: false,
    paused: false,
    controllerBuffer: 0, // Seems like you are tracking available buffer?  Maybe nice to have in frontend?
    interfaces: {
      type: "",
      ports: "",
      networkDevices: [],
      activePort: "" // or activeIP in the case of wifi/telnet?
    },
    alarm: "",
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
  interface: {
    diskdrive: false,
      firmware: {
        availVersion: "",
        installedVersion: "",
      },
      connected: false
  }
};


async function findPorts() {
  const ports = await SerialPort.list()
  // console.log(ports)
  status.comms.interfaces.ports = ports;
  for (i = 0; i < status.comms.interfaces.ports.length; i++) {
    var data = friendlyPort(status.comms.interfaces.ports[i])
    status.comms.interfaces.ports[i].img = data.img;
    status.comms.interfaces.ports[i].note = data.note;
  }
}
findPorts()

// async function findDisks() {
//   const drives = await drivelist.list();
//   status.interface.diskdrives = drives;
// } // removed in 1.0.350 due to Drivelist stability issues

var PortCheckinterval = setInterval(function() {
  if (status.comms.connectionStatus == 0) {
    findPorts();
  }
  //findDisks(); // removed in 1.0.350 due to Drivelist stability issues
}, 1000);

// var telnetCheckinterval = setInterval(function() {
//   if (status.comms.connectionStatus == 0) {
//     scanForTelnetDevices();
//   }
// }, 30000);
// scanForTelnetDevices();

checkPowerSettings()

// JSON API
app.get('/api/version', (req, res) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept");
  data = {
    "application": "OMD",
    "version": require('./package').version,
    "ipaddress": ip.address() + ":" + config.webPort
  }
  res.send(JSON.stringify(data), null, 2);
})

app.get('/activate', (req, res) => {
  debug_log(req.hostname)
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept");
  res.send('Host: ' + req.hostname + ' asked to activate SBL Mission Control v' + require('./package').version);
  showJogWindow()
  setTimeout(function() {
    io.sockets.emit('activate', req.hostname);
  }, 500);
})

// Upload
app.get('/upload', (req, res) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept");
  res.sendFile(__dirname + '/app/upload.html');
})

app.get('/gcode', (req, res) => {
  if (uploadedgcode.indexOf('$') != 0) { // Ignore grblSettings jobs
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept");
    res.send(uploadedgcode);
  }
})

app.get('/workspace', (req, res) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept");
  res.send(uploadedworkspace);
})

// http-post version of runJob


app.post('/runjob', (req, res) => {
  // 'firmwareBin' is the name of our file input field in the HTML form
  let upload = multer({
    storage: storage
  }).single('file');

  upload(req, res, function(err) {
    // req.file contains information of uploaded file
    // req.body contains information of text fields, if there were any
    if (err instanceof multer.MulterError) {
      return res.send(err);
    } else if (err) {
      return res.send(err);
    }
    fs.readFile(req.file.path, 'utf8', function(err, data) {
      if (err) {
        return console.log(err);
      }
      var object = {
        isJob: true,
        //completedMsg: "",
        data: data,
        // Per-file banks (index-v16): the frontend appends the loaded
        // file's real name + size to the form; until now /runjob dropped
        // them and every bank was captured under the fallback name "job".
        fileName: (req.body && req.body.fileName) ? String(req.body.fileName) : undefined,
        fileSize: (req.body && req.body.fileSize) ? parseInt(req.body.fileSize, 10) : undefined,
      }
      runJob(object)
    });
    res.send(`Running ` + req.file.path);

  });
});


// Manual-resume prepare (index-v21): the frontend uploads the exact
// loaded copy of a file that has no recorded stop; the server keeps its
// normalized lines in memory for the stopping-point readout, the
// reverse lookup, and resumeManualJob. Nothing is queued or run here.
app.post('/manualresume/prepare', (req, res) => {
  let upload = multer({
    storage: storage
  }).single('file');
  upload(req, res, function(err) {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ ok: false, error: String(err) });
    } else if (err) {
      return res.status(400).json({ ok: false, error: String(err) });
    }
    fs.readFile(req.file.path, 'utf8', function(readErr, data) {
      if (readErr) {
        return res.status(400).json({ ok: false, error: readErr.message });
      }
      try {
        var prepared = manualResumePrepare(
          (req.body && req.body.fileName) ? String(req.body.fileName) : undefined,
          (req.body && req.body.fileSize) ? parseInt(req.body.fileSize, 10) : undefined,
          data);
        return res.json({ ok: true, fileName: prepared.fileName, fileSize: prepared.fileSize, total: prepared.total });
      } catch (prepErr) {
        return res.status(400).json({ ok: false, error: prepErr.message });
      }
    });
  });
});

// File Post
app.post('/upload', function(req, res) {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept");
  //debug_log(req)
  uploadprogress = 0
  var form = new formidable.IncomingForm();
  form.maxFileSize = 300 * 1024 * 1024;
  form.parse(req, function(err, fields, files) {
    // debug_log(files);
  });

  form.on('fileBegin', function(name, file) {
    debug_log(JSON.stringify(name));
    debug_log(JSON.stringify(file));
    debug_log('Uploading ' + file.filepath);
  });

  form.on('progress', function(bytesReceived, bytesExpected) {
    uploadprogress = parseInt(((bytesReceived * 100) / bytesExpected).toFixed(0));
    if (uploadprogress != lastsentuploadprogress) {
      lastsentuploadprogress = uploadprogress;
    }
    debug_log('Progress ' + uploadprogress + "% / " + bytesReceived + "b");

  });

  form.on('file', function(name, file) {
    debug_log('Uploaded ' + file.filepath);
    showJogWindow()
    readFile(file.filepath)
  });

  form.on('aborted', function() {
    // Emitted when the request was aborted by the user. Right now this can be due to a 'timeout' or 'close' event on the socket. After this event is emitted, an error event will follow. In the future there will be a separate 'timeout' event (needs a change in the node core).
  });

  form.on('end', function() {
    //Emitted when the entire request has been received, and all contained files have finished flushing to disk. This is a great place for you to send your response.
    res.end();

  });

  res.sendFile(__dirname + '/app/upload.html');
});

app.on('certificate-error', function(event, webContents, url, error,
  certificate, callback) {
  event.preventDefault();
  callback(true);
});

io.on("connection", function(socket) {

  debug_log("New IO Connection ");

  io.sockets.emit("sysinfo", systemInformation);

  iosocket = socket;

  if (status.machine.firmware.type == 'grbl') {
    debug_log("Is Grbl");
    debug_log("Emit Grbl: 1");
    io.sockets.emit('grbl', status.machine.firmware)
  }

  // Global Update loop
  clearInterval(frontEndUpdateLoop);
  frontEndUpdateLoop = setInterval(function() {
    resumeRestoreAvailability();
    sblRefreshJobProgress();
    sblPauseRetractTick(); // SBL v3.6.0: the pause-retract state machine rides the same 100 ms loop
    // SBL (index-v33, v3.5.0, Dec 13 2026): the status
    // broadcast carries the Mini DRO window's state --
    // the slab loop walk (item I) reads laststatus.
    // miniDroOpen to show the DRO for the whole walk
    // and hand it back exactly as it found it.
    status.miniDroOpen = !!(miniDroWindow && !miniDroWindow.isDestroyed() && miniDroWindow.isVisible());
    io.sockets.emit("status", status);
  }, 100);

  clearInterval(sysinfoUpdateLoop);
  sysinfoUpdateLoop = setInterval(function() {
    io.sockets.emit("sysinfo", systemInformation);
  }, 1000 * 60);

  // --- Projects + Carve Database (index-v23, v3.0, Dec 11 2026) BEGIN ---
  function projectsFail(event, err) {
    socket.emit(event, {
      ok: false,
      error: (err && err.message) ? err.message : 'Something went wrong.'
    });
  }

  function projectsSendOpenResult(id) {
    var opened = projectsEngine.openProject(id);
    socket.emit('projectsOpenResult', {
      ok: true,
      project: opened.project,
      mismatches: opened.mismatches
    });
  }

  function projectsSendConfig() {
    if (!projectsEngine) {
      socket.emit('projectsConfig', {
        ok: false,
        projectsRoot: null,
        dbReady: false,
        error: 'Projects are unavailable — the engine failed to start.'
      });
      return;
    }
    var projectsCfg = projectsEngine.getConfig();
    socket.emit('projectsConfig', {
      ok: true,
      projectsRoot: projectsCfg.projectsRoot,
      dbReady: projectsCfg.dbReady
    });
  }

  socket.on('sblOverheadGet', function() {
    socket.emit('sblOverhead', sblOverheadRates());
  });

  socket.on('sblOverheadSet', function(data) {
    if (sblOverheadRatesSave(data)) {
      io.sockets.emit('sblOverhead', sblOverheadRates());
    }
  });

  socket.on('sblBrushGet', function(data) {
    // SBL (v3.6.0): the brush maintenance state. The
    // answer carries the ask's check flag through, so
    // the warning runs only on the answers that were
    // asked as checks (program start, job completion),
    // never on the Brush dialog's own refresh.
    var brushStatus = sblBrushStatus();
    brushStatus.check = !!(data && data.check);
    socket.emit('sblBrush', brushStatus);
  });

  socket.on('sblBrushLogChange', function() {
    // The server stamps the change -- the date is the
    // record. The operator's original state is never
    // mutated in place: the next state is built, then
    // saved whole, then broadcast.
    var brushCur = sblBrushState();
    var brushNext = { limitHours: brushCur.limitHours, changes: brushCur.changes.concat([{ at: new Date().toISOString() }]) };
    if (sblBrushSave(brushNext)) {
      io.sockets.emit('sblBrush', sblBrushStatus());
    }
  });

  socket.on('sblBrushSetLimit', function(data) {
    var brushLim = (data && typeof data.limitHours == "number") ? data.limitHours : NaN;
    if (isFinite(brushLim) && brushLim > 0 && brushLim <= 100000) {
      var brushOld = sblBrushState();
      var brushNew = { limitHours: brushLim, changes: brushOld.changes };
      if (sblBrushSave(brushNew)) {
        io.sockets.emit('sblBrush', sblBrushStatus());
      }
    }
  });

  socket.on('projectsGetConfig', function() {
    projectsSendConfig();
  });

  socket.on('projectsPickRoot', function() {
    if (!projectsEngine) {
      projectsSendConfig();
      return;
    }
    dialog.showOpenDialog(jogWindow, {
      properties: ['openDirectory', 'createDirectory'],
      title: 'Choose the Projects folder'
    }).then(function(pickResult) {
      if (!pickResult.canceled && pickResult.filePaths && pickResult.filePaths[0]) {
        try {
          projectsEngine.setRoot(pickResult.filePaths[0]);
        } catch (rootErr) {
          socket.emit('toastError', 'Projects: ' + rootErr.message);
        }
      }
      projectsSendConfig();
    }).catch(function(pickErr) {
      projectsSendConfig();
    });
  });

  socket.on('projectsSetRoot', function(data) {
    try {
      if (!projectsEngine) {
        throw new Error('Projects are unavailable — the engine failed to start.');
      }
      projectsEngine.setRoot(data && data.path);
    } catch (setRootErr) {
      socket.emit('toastError', 'Projects: ' + setRootErr.message);
    }
    projectsSendConfig();
  });

  socket.on('projectsList', function(data) {
    try {
      if (!projectsEngine) {
        throw new Error('Projects are unavailable — the engine failed to start.');
      }
      socket.emit('projectsListResult', {
        ok: true,
        projects: projectsEngine.listProjects(data || {})
      });
    } catch (listErr) {
      projectsFail('projectsListResult', listErr);
    }
  });

  socket.on('projectsPhoto', function(data) {
    var photoUrl = null;
    try {
      if (projectsEngine && data && data.id) {
        photoUrl = projectsEngine.photoDataUrl(data.id);
      }
    } catch (photoErr) {}
    socket.emit('projectsPhotoResult', {
      id: data && data.id,
      dataUrl: photoUrl
    });
  });

  socket.on('projectsPickStepFiles', function() {
    dialog.showOpenDialog(jogWindow, {
      properties: ['openFile', 'multiSelections'],
      title: 'Choose the step G-code files (in run order)',
      filters: [{ name: 'G-code', extensions: ['gcode', 'nc', 'tap', 'cnc', 'txt'] }, { name: 'All files', extensions: ['*'] }]
    }).then(function(pickResult) {
      socket.emit('projectsStepFilesPicked', {
        paths: (!pickResult.canceled && pickResult.filePaths) ? pickResult.filePaths : []
      });
    }).catch(function(pickErr) {
      socket.emit('projectsStepFilesPicked', { paths: [] });
    });
  });

  socket.on('projectsPickPhoto', function() {
    dialog.showOpenDialog(jogWindow, {
      properties: ['openFile'],
      title: 'Choose a photo of the finished piece',
      filters: [{ name: 'Images', extensions: ['jpg', 'jpeg', 'png'] }]
    }).then(function(pickResult) {
      socket.emit('projectsPhotoPicked', {
        path: (!pickResult.canceled && pickResult.filePaths) ? pickResult.filePaths[0] : null
      });
    }).catch(function(pickErr) {
      socket.emit('projectsPhotoPicked', { path: null });
    });
  });

  socket.on('projectsPickSourceFile', function() {
    // Amend 18 (v3.6.0): NO filters on this picker -- the
    // source file is the design or CAM file, ANY type
    // (.crv3d, .crv, .stl, Easel/Fusion exports), and a
    // filter list would shut out exactly the files Dennis
    // named. Omitting filters shows every file.
    dialog.showOpenDialog(jogWindow, {
      properties: ['openFile'],
      title: 'Choose the source file -- the design or CAM file this job came from'
    }).then(function(pickResult) {
      socket.emit('projectsSourceFilePicked', {
        path: (!pickResult.canceled && pickResult.filePaths) ? pickResult.filePaths[0] : null
      });
    }).catch(function(pickErr) {
      socket.emit('projectsSourceFilePicked', { path: null });
    });
  });

  socket.on('projectsCreate', function(data) {
    try {
      if (!projectsEngine) {
        throw new Error('Projects are unavailable — the engine failed to start.');
      }
      var createdProject = projectsEngine.createProject(data || {});
      socket.emit('projectsCreateResult', {
        ok: true,
        project: createdProject.manifest
      });
    } catch (createErr) {
      projectsFail('projectsCreateResult', createErr);
    }
  });

  socket.on('projectsAddSteps', function(data) {
    try {
      if (!projectsEngine) {
        throw new Error('Projects are unavailable — the engine failed to start.');
      }
      var addedStepsProject = projectsEngine.addSteps(data && data.id, data && data.steps);
      socket.emit('projectsAddStepsResult', {
        ok: true,
        project: addedStepsProject.manifest
      });
    } catch (addStepsErr) {
      projectsFail('projectsAddStepsResult', addStepsErr);
    }
  });

  socket.on('projectsSetSource', function(data) {
    try {
      if (!projectsEngine) {
        throw new Error('Projects are unavailable — the engine failed to start.');
      }
      var sourcedProject = projectsEngine.setSource(data && data.id, (data && data.path) || null);
      socket.emit('projectsSetSourceResult', {
        ok: true,
        project: sourcedProject.manifest
      });
    } catch (setSourceErr) {
      projectsFail('projectsSetSourceResult', setSourceErr);
    }
  });

  socket.on('projectsOpen', function(data) {
    try {
      if (!projectsEngine) {
        throw new Error('Projects are unavailable — the engine failed to start.');
      }
      projectsSendOpenResult(data && data.id);
    } catch (openErr) {
      projectsFail('projectsOpenResult', openErr);
    }
  });

  socket.on('projectsAcceptStep', function(data) {
    try {
      if (!projectsEngine) {
        throw new Error('Projects are unavailable — the engine failed to start.');
      }
      var acceptedStep = projectsEngine.acceptChangedStep(data && data.id, data && data.order);
      // Design Q4: accepting a changed step clears that step's resume
      // bank — the bank belongs to the OLD file version and must
      // never be offered as a resume point for the new one.
      var oldBankKey = resumeBankKey(acceptedStep.oldIdentity.fileName, acceptedStep.oldIdentity.fileSize);
      var activeBankState = null;
      try {
        if (fs.existsSync(resumeStateFile)) {
          activeBankState = JSON.parse(fs.readFileSync(resumeStateFile, 'utf8'));
        }
      } catch (activeReadErr) {}
      if (activeBankState && (activeBankState.fileKey || resumeBankKey(activeBankState.fileName, activeBankState.fileSize)) === oldBankKey) {
        resumeCaptureClear();
      } else {
        resumeRemoveBank(oldBankKey);
      }
      projectsSendOpenResult(data.id);
    } catch (acceptErr) {
      projectsFail('projectsOpenResult', acceptErr);
    }
  });

  socket.on('projectsDeclineStep', function(data) {
    try {
      if (!projectsEngine) {
        throw new Error('Projects are unavailable — the engine failed to start.');
      }
      projectsEngine.declineChangedStep(data && data.id, data && data.order);
      projectsSendOpenResult(data.id);
    } catch (declineErr) {
      projectsFail('projectsOpenResult', declineErr);
    }
  });

  socket.on('projectsSetZZero', function(data) {
    try {
      if (!projectsEngine) {
        throw new Error('Projects are unavailable — the engine failed to start.');
      }
      projectsEngine.setZZero(data && data.id, data && data.zZeroReference);
      projectsSendOpenResult(data.id);
    } catch (zErr) {
      projectsFail('projectsOpenResult', zErr);
    }
  });

  socket.on('projectsStartRun', function(data) {
    try {
      if (!projectsEngine) {
        throw new Error('Projects are unavailable — the engine failed to start.');
      }
      var runResult = projectsEngine.startRun(data && data.id, {
        blankThickness: (data && typeof data.blankThickness === 'number') ? data.blankThickness : null,
        speciesUsed: data && data.speciesUsed,
        flattened: !!(data && data.flattened)
      });
      projectsPublishStatus();
      socket.emit('projectsStartRunResult', {
        ok: true,
        runNumber: runResult.runNumber,
        needsWizard: runResult.needsWizard,
        firstOrder: runResult.firstOrder,
        belowMin: runResult.belowMin,
        flattenOrder: runResult.flattenOrder
      });
    } catch (runErr) {
      projectsFail('projectsStartRunResult', runErr);
    }
  });

  socket.on('projectsLoadStep', function(data) {
    try {
      if (!projectsEngine) {
        throw new Error('Projects are unavailable — the engine failed to start.');
      }
      var loadedStep = projectsEngine.loadStep(data && data.id, data && data.order);
      // Same event the file-open path uses: the frontend loads the
      // step into the editor exactly like an opened file, then runs it.
      io.sockets.emit('gcodeupload', {
        gcode: loadedStep.content,
        filename: loadedStep.fileName
      });
      uploadedgcode = loadedStep.content;
      socket.emit('projectsStepLoaded', {
        ok: true,
        id: data.id,
        order: data.order,
        fileName: loadedStep.fileName
      });
    } catch (loadStepErr) {
      socket.emit('projectsStepLoaded', {
        ok: false,
        id: data && data.id,
        order: data && data.order,
        error: loadStepErr.message
      });
    }
  });

  socket.on('projectsStepStarted', function(data) {
    try {
      if (projectsEngine && data && data.id) {
        projectsEngine.noteStepStarted(data.id, data.order);
        projectsPublishStatus();
      }
    } catch (stepStartErr) {
      debug_log('[Projects] step start note failed: ' + stepStartErr.message);
    }
  });

  socket.on('projectsArmWizardCapture', function(data) {
    try {
      if (projectsEngine && data && data.id) {
        projectsEngine.armWizardCapture(data.id);
      }
    } catch (armErr) {
      debug_log('[Projects] wizard capture arm failed: ' + armErr.message);
    }
  });

  socket.on('openMiniDro', function() {
    showMiniDroWindow();
  });

  socket.on('closeMiniDro', function() {
    closeMiniDroWindow();
  });

  socket.on('toggleMiniDro', function() {
    toggleMiniDroWindow();
  });

  // SBL In-Program Updater (index-v32, v3.2.0, Dec 13 2026): the main
  // window's "Check for Updates" ribbon button, its "Update Ready"
  // badge, and the updater window's own buttons all speak these
  // events; the engine is sbl-updater.js (see its wiring block
  // above). State flows back as 'sblUpdState' broadcasts.
  socket.on('sblUpdCheck', function() {
    if (sblUpdater) {
      sblUpdater.manualCheck();
    }
  });

  socket.on('sblUpdOpen', function() {
    if (sblUpdater) {
      sblUpdater.showWindow();
    }
  });

  socket.on('sblUpdInstall', function() {
    if (sblUpdater) {
      sblUpdater.install();
    }
  });

  socket.on('sblUpdCancel', function() {
    if (sblUpdater) {
      sblUpdater.cancel();
    }
  });

  socket.on('sblUpdRestart', function() {
    if (sblUpdater) {
      sblUpdater.restart();
    }
  });

  socket.on('sblUpdClose', function() {
    if (sblUpdater) {
      sblUpdater.closeWindow();
    }
  });

  socket.on('sblUpdGetState', function() {
    if (sblUpdater) {
      socket.emit('sblUpdState', sblUpdater.getState());
    }
  });

  // SBL v3.1: the main frontend reports its units choice here (on
  // load and on every mm/inch toggle) so the broadcast -- and with it
  // the Mini DRO -- mirrors the main window's DRO units.
  socket.on('setDisplayUnits', function(units) {
    if (units === 'in' || units === 'mm') {
      status.comms.displayUnits = units;
    }
  });
  // --- Projects + Carve Database (index-v23, v3.0, Dec 11 2026) END ---

  socket.on("scannetwork", function(data) {
    scanForTelnetDevices(data)
  })

  socket.on("openFile", function(data) {
    dialog.showOpenDialog(jogWindow, {
      properties: ['openFile']
    }).then(result => {
      console.log(result.canceled)
      console.log(result.filePaths)
      var openFilePath = result.filePaths[0];
      if (openFilePath !== "") {
        debug_log("path" + openFilePath);
        readFile(openFilePath);
      }

    }).catch(err => {
      console.log(err)
    })
  })

  socket.on("openInterfaceDir", function(data) {
    dialog.showOpenDialog(jogWindow, {
      properties: ['openDirectory'],
      title: "Select the USB Flashdrive you want to use with Interface"
    }).then(result => {
      console.log(result.canceled)
      console.log(result.filePaths)
      io.sockets.emit("interfaceDrive", result.filePaths[0]);
      status.interface.diskdrive = result.filePaths[0]
    }).catch(err => {
      console.log(err)
    })
  })

  socket.on("carveco", function(data) {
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

  socket.on("gpuinfo", function(data) {
    // GPU
    var gpuInfoWindow = new BrowserWindow({
      // 1366 * 768 == minimum to cater for
      width: 800,
      height: 800,
      fullscreen: false,
      center: true,
      resizable: true,
      maximizable: true,
      title: "SBL Mission Control: Chromium's GPU Report",
      frame: true,
      autoHideMenuBar: true,
      //icon: '/app/favicon.png',
      icon: nativeImage.createFromPath(
        path.join(__dirname, "/app/favicon.png")
      ),
      webgl: true,
      experimentalFeatures: true,
      experimentalCanvasFeatures: true,
      offscreen: true,
      backgroundColor: "#fff"
    });
    gpuInfoWindow.loadURL("chrome://gpu");

    gpuInfoWindow.once('ready-to-show', () => {
      gpuInfoWindow.show()
      gpuInfoWindow.setAlwaysOnTop(true);
      gpuInfoWindow.focus();
      gpuInfoWindow.setAlwaysOnTop(false);
    })
  });

  socket.on("minimisetotray", function(data) {
    // SBL (v3.1.12, Dec 12 2026): the titlebar X button
    // emits this. It used to hide the window to the tray
    // ("Close to Tray"). Dennis (20:50 EST): "If I click
    // the X button on the main control, I do not want it
    // to minimize to the taskbar or the system panel with
    // an icon. I actually want the program to close." The
    // X now runs the ordinary quit -- the process exits
    // and the tray icon dies with it. (The button is
    // labelled "Close" in app/index.html from this
    // version; the Minimize button next to it is
    // untouched.)
    electronApp.quit();
  });

  socket.on("minimize", function(data) {
    jogWindow.minimize();
  });

  socket.on("maximize", function(data) {
    if (jogWindow.isFullScreen()) {
      jogWindow.setFullScreen(false);
    }
    if (jogWindow.isMaximized()) {
      jogWindow.unmaximize();
    } else {
      jogWindow.maximize();
    }
  });

  socket.on("fullscreen", function(data) {
    if (jogWindow.isFullScreen()) {
      jogWindow.setFullScreen(false);
    } else {
      jogWindow.setFullScreen(true);
    }
  });

  socket.on("quit", function(data) {
    if (appIcon) {
      appIcon.destroy();
    }
    electronApp.exit(0);
  });

  // v3.1.1: the update socket hooks went out with the
  // OpenBuilds auto-updater (Dennis, Dec 12 2026).

  socket.on("flashGrbl", function(data) {

    var port = data.port;
    var firmwareImagePath = data.file;
    var customImg = data.customImg
    console.log(__dirname, file, data.file)
    if (customImg) {
      var firmwarePath = data.file
    } else {
      var firmwarePath = path.join(__dirname, data.file)
    }

    console.log("-------------------------------------------")
    console.log(firmwarePath)
    console.log("-------------------------------------------")

    if (status.comms.connectionStatus > 0) {
      debug_log('WARN: Closing Port ' + port);
      stopPort();
    } else {
      debug_log('ERROR: Machine connection not open!');
    }

    function flashGrblCallback(debugString, port) {
      debug_log(port, debugString);
      var data = {
        'port': port,
        'string': debugString
      }
      io.sockets.emit("progStatus", data);
    }

    // setTimeout(function() {
    //   var avrgirl = new Avrgirl({
    //     board: board,
    //     port: port,
    //     debug: function(debugString) {
    //       var port = this.connection.options.port;
    //       flashGrblCallback(debugString, port)
    //     }
    //   });
    //
    //   debug_log(JSON.stringify(avrgirl));
    //
    //   status.comms.connectionStatus = 6;
    //   avrgirl.flash(firmwarePath, function(error) {
    //     if (error) {
    //       console.error(error);
    //       io.sockets.emit("progStatus", 'Flashing FAILED!');
    //       status.comms.connectionStatus = 0;
    //     } else {
    //       console.info('done.');
    //       io.sockets.emit("progStatus", 'Programmed Succesfully');
    //       io.sockets.emit("progStatus", 'Please Reconnect');
    //       status.comms.connectionStatus = 0;
    //     }
    //     status.comms.connectionStatus = 0;
    //   });
    // }, 1000)
  })

  socket.on("flashGrblHal", function(data) {
    if (status.comms.connectionStatus > 0) {
      debug_log('WARN: Closing Port ' + port);
      stopPort();
    } else {
      debug_log('ERROR: Machine connection not open!');
    }
    console.log(JSON.stringify(data), null, 4);
    flashGrblHal(data)
  })

  socket.on("flashInterface", function(data) {
    if (status.comms.connectionStatus > 0) {
      debug_log('WARN: Closing Port ' + port);
      stopPort();
    } else {
      debug_log('ERROR: Machine connection not open!');
    }
    flashInterface(data)
  })

  socket.on("flashBLOX", function(data) {
    if (status.comms.connectionStatus > 0) {
      debug_log('WARN: Closing Port ' + port);
      stopPort();
    } else {
      debug_log('ERROR: Machine connection not open!');
    }
    flashBLOX(data)
  })

  socket.on("writeInterfaceUsbDrive", function(data) {

    debug_log(data)
    //data.drive = mountpoint dest
    //data.controller = type of controller
    if (data.controller == "blackbox4x" || data.controller == "genericgrbl") {
      var probesrc = path.join(__dirname, './app/wizards/interface/PROBE/');
      var profilesrc = path.join(__dirname, './app/wizards/interface/PROFILESGRBL/');
    } else if (data.controller == "blackboxx32" || data.controller == "genericgrblhal") {
      var probesrc = path.join(__dirname, './app/wizards/interface/PROBE/');
      var profilesrc = path.join(__dirname, './app/wizards/interface/PROFILESHAL/');
    }

    var probedest = path.join(data.drive, "/PROBE/");
    var profiledest = path.join(data.drive, "/PROFILES/");

    var ncp = require('ncp').ncp;
    ncp.limit = 16;

    var output = {
      'command': 'Interface USB Drive',
      'response': "Starting to copy data to " + data.drive,
      'type': 'info'
    }
    io.sockets.emit('data', output);

    var errorCount = 0;

    if (data.ssid && data.psk) {


      const folderPath = path.join(data.drive, "CONFIG");

      // Create the subfolder if it doesn't exist and then write the file
      fs.mkdir(folderPath, {
        recursive: true
      }, (err) => {
        if (err) {
          var output = {
            'command': 'Interface USB Drive',
            'response': `Failed to create folder ${folderPath}! Error: ${err}`,
            'type': 'error'
          };
          io.sockets.emit('data', output);
        } else {
          var fileContent = `${data.ssid}\n${data.psk}`;

          fs.writeFile(path.join(folderPath, "wifi.cfg"), fileContent, (err) => {
            if (err) {
              errorCount++;
              var output = {
                'command': 'Interface USB Drive',
                'response': `Failed to create Wifi Configuration file in ${folderPath}! Error: ${err}`,
                'type': 'error'
              };
              io.sockets.emit('data', output);
            } else {
              var output = {
                'command': 'Interface USB Drive',
                'response': `Created Wifi Configuration file in ${folderPath} successfully!`,
                'type': 'success'
              };
              io.sockets.emit('data', output);
            }
          });
        }
      });

    }

    ncp(probesrc, probedest, function(err) {
      if (err) {
        var output = {
          'command': 'Interface USB Drive',
          'response': "Failed to copy PROBE macros to " + probedest + ":  " + JSON.stringify(err),
          'type': 'error'
        }
        io.sockets.emit('data', output);
        errorCount++
      } else {
        var output = {
          'command': 'Interface USB Drive',
          'response': "Copied PROBE macros to " + probedest + " succesfully!",
          'type': 'success'
        }
        io.sockets.emit('data', output);
      }
    });


    ncp(profilesrc, profiledest, function(err) {
      if (err) {
        var output = {
          'command': 'Interface USB Drive',
          'response': "Failed to copy MACHINE PROFILES to " + profiledest + ":  " + JSON.stringify(err),
          'type': 'error'
        }
        io.sockets.emit('data', output);
        errorCount++
      } else {
        var output = {
          'command': 'Interface USB Drive',
          'response': "Copied MACHINE PROFILES to " + profiledest + " succesfully!",
          'type': 'success'
        }
        io.sockets.emit('data', output);
      }
    });



    setTimeout(function() {
      if (errorCount == 0) {
        var output = {
          'command': 'Interface USB Drive',
          'response': "Finished copying supporting files to Drive " + data.drive,
          'type': 'success'
        }
        io.sockets.emit('data', output);
        var output = {
          'command': 'Interface USB Drive',
          'response': "Please Eject the drive (Safely Remove) and insert it into your Interface's USB port",
          'type': 'info'
        }
        io.sockets.emit('data', output);
      }
    }, 500);
  });

  socket.on("connectTo", function(data) { // If a user picks a port to connect to, open a Node SerialPort Instance to it

    if (status.comms.connectionStatus < 1) {

      if (data.type == "usb") {
        console.log("connect", "Connecting to " + data.port + " via " + data.type);


        var allowRtsCts = false
        var allowHupcl = false
        if (process.platform == 'darwin') {
          allowRtsCts = true // Fix for autoreset getting stuck on MacOS with Silabs Chip
          allowHupcl = true // Fix for autoreset getting stuck on MacOS with Silabs Chip
        }

        port = new SerialPort({
          path: data.port,
          baudRate: parseInt(data.baud),
          rtscts: allowRtsCts,
          hupcl: allowHupcl // Don't set DTR - useful for X32 Reset
        });
      } else if (data.type == "telnet") {
        console.log("connect", "Connecting to " + data.ip + " via " + data.type);
        port = net.connect(23, data.ip);
        port.isOpen = true;
      }

      const parser = port.pipe(new ReadlineParser({
        delimiter: '\r\n'
      }))


      // port.on("data", function(data) {
      //   console.log(data)
      // })

      port.on("error", function(err) {
        if (err.message != "Port is not open") {
          debug_log("Error: ", err.message);
          var output = {
            'command': '',
            'response': "PORT ERROR: " + err.message,
            'type': 'error'
          }
          io.sockets.emit('data', output);

          if (status.comms.connectionStatus > 0) {
            debug_log('WARN: Closing Port ' + port.path);
            status.comms.connectionStatus = 0;
            stopPort();
          } else {
            debug_log('ERROR: Machine connection not open!');
          }
        }

      });


      port.on("ready", function(e) {
        portOpened(port, data)
      });

      port.on("open", function(e) {
        portOpened(port, data)
      });

      port.on("close", function() { // open errors will be emitted as an error event
        debug_log("PORT INFO: Port closed");
        var output = {
          'command': 'disconnect',
          'response': "PORT INFO: Port closed",
          'type': 'info'
        }
        io.sockets.emit('data', output);
        status.comms.connectionStatus = 0;
        stopPort() // also clear queues etc
      }); // end port.onclose


      function portOpened(port, data) {
        // setup listeners first

        parser.on("data", function(data) {
          //console.log(data)
          var command = sentBuffer[0];

          if (command == "$CD" && data != "ok") {
            fluidncConfig = fluidncConfig += data + "\n"
          }

          if (data.indexOf("<") != 0) {
            debug_log('data:', data)
          }

          // Grbl $I parser
          if (data.indexOf("[VER:") === 0) {
            // Extracting the full version (1.1f)
            const version = data.split(':')[1].split('.')[0] + '.' + data.split(':')[1].split('.')[1];
            // Extracting the date (20240402)
            const date = data.split(':')[1].split('.')[2];

            status.machine.firmware.version = version;
            status.machine.firmware.date = date;

            io.sockets.emit("status", status);

            status.machine.name = data.split(':')[2].split(']')[0].toLowerCase()
            io.sockets.emit("machinename", data.split(':')[2].split(']')[0].toLowerCase());
          }

          if (data.indexOf("[OPT:") === 0) {

            var startOpt = data.search(/opt:/i) + 4;
            var grblOpt;
            if (startOpt > 4) {
              var grblOptLen = data.substr(startOpt).search(/]/);
              grblOpts = data.substr(startOpt, grblOptLen).split(/,/);

              status.machine.firmware.blockBufferSize = grblOpts[1];
              status.machine.firmware.rxBufferSize = grblOpts[2];

              var features = []

              var i = grblOpts[0].length;
              while (i--) {
                features.push(grblOpts[0].charAt(i))
                switch (grblOpts[0].charAt(i)) {
                  case 'Q':
                    debug_log('SPINDLE_IS_SERVO Enabled')
                    //
                    break;
                  case 'V': //	Variable spindle enabled
                    debug_log('Variable spindle enabled')
                    //
                    break;
                  case 'N': //	Line numbers enabled
                    debug_log('Line numbers enabled')
                    //
                    break;
                  case 'M': //	Mist coolant enabled
                    debug_log('Mist coolant enabled')
                    //
                    break;
                  case 'C': //	CoreXY enabled
                    debug_log('CoreXY enabled')
                    //
                    break;
                  case 'P': //	Parking motion enabled
                    debug_log('Parking motion enabled')
                    //
                    break;
                  case 'Z': //	Homing force origin enabled
                    debug_log('Homing force origin enabled')
                    //
                    break;
                  case 'H': //	Homing single axis enabled
                    debug_log('Homing single axis enabled')
                    //
                    break;
                  case 'T': //	Two limit switches on axis enabled
                    debug_log('Two limit switches on axis enabled')
                    //
                    break;
                  case 'A': //	Allow feed rate overrides in probe cycles
                    debug_log('Allow feed rate overrides in probe cycles')
                    //
                    break;
                  case '$': //	Restore EEPROM $ settings disabled
                    debug_log('Restore EEPROM $ settings disabled')
                    //
                    break;
                  case '#': //	Restore EEPROM parameter data disabled
                    debug_log('Restore EEPROM parameter data disabled')
                    //
                    break;
                  case 'I': //	Build info write user string disabled
                    debug_log('Build info write user string disabled')
                    //
                    break;
                  case 'E': //	Force sync upon EEPROM write disabled
                    debug_log('Force sync upon EEPROM write disabled')
                    //
                    break;
                  case 'W': //	Force sync upon work coordinate offset change disabled
                    debug_log('Force sync upon work coordinate offset change disabled')
                    //
                    break;
                  case 'L': //	Homing init lock sets Grbl into an alarm state upon power up
                    debug_log('Homing init lock sets Grbl into an alarm state upon power up')
                    //
                    break;
                }
              }
              status.machine.firmware.features = features;
              io.sockets.emit("features", features);
            }
          }

          // [PRB:0.000,0.000,0.000:0]
          //if (data.indexOf("[PRB:") === 0 && command != "$#" && command != undefined) {
          if (data.indexOf("[PRB:") === 0) {
            debug_log(data)
            var prbLen = data.substr(5).search(/\]/);
            var prbData = data.substr(5, prbLen).split(/,/);
            var success = data.split(':')[2].split(']')[0];
            status.machine.probe.x = prbData[0];
            status.machine.probe.y = prbData[1];
            status.machine.probe.z = prbData[2].split(':')[0];
            status.machine.probe.state = success;
            if (success > 0) {
              var output = {
                'command': '[ PROBE ]',
                'response': "Probe Completed.",
                'type': 'success'
              }
              io.sockets.emit('data', output);
            } else {
              var output = {
                'command': '[ PROBE ]',
                'response': "Probe move ERROR - probe did not make contact within specified distance",
                'type': 'error'
              }
              io.sockets.emit('data', output);
            }
            io.sockets.emit('prbResult', status.machine.probe);
          };

          if (data.indexOf("[GC:") === 0) {
            gotModals(data)
          }

          if (data.indexOf("[INTF:") === 0) {
            var output = {
              'command': 'connect',
              'response': "Detected an OpenBuilds Interface on port " + port.path,
              'type': 'success'
            }
            io.sockets.emit('data', output);
            status.interface.connected = true;
            if (data.split(":")[1].indexOf("ver") == 0) {
              var installedVersion = parseFloat(data.split(":")[1].split("]")[0].split("-")[1])
              status.interface.firmware.installedVersion = installedVersion
              var output = {
                'command': 'connect',
                'response': "OpenBuilds Interface Firmware Version: v" + installedVersion,
                'type': 'info'
              }
              io.sockets.emit('data', output);
              if (installedVersion < status.interface.firmware.availVersion) {
                var output = {
                  'command': 'connect',
                  'response': "OpenBuilds Interface Firmware OUTDATED: v" + installedVersion + " can be upgraded to v" + status.interface.firmware.availVersion,
                  'type': 'error'
                }
                io.sockets.emit('data', output);
                io.sockets.emit('interfaceOutdated', status);
              }
            }
            io.sockets.emit("status", status);
          }

          // Machine Identification
          if (data.indexOf("Grbl") === 0 || data.indexOf("[FIRMWARE:grblHAL]") === 0) { // Check if it's Grbl
            debug_log(data)
            status.comms.blocked = false;
            if (data.indexOf("GrblHAL") === 0) {
              status.machine.firmware.type = "grbl";
              status.machine.firmware.platform = "grblHAL"
              status.machine.firmware.version = data.substr(8, 4); // get version
            } else if (data.indexOf("[FIRMWARE:grblHAL]") === 0) {
              status.machine.firmware.type = "grbl";
              status.machine.firmware.platform = "grblHAL"
              // Parse version from seperate [VER:...] line not here for this response
            } else if (data.indexOf("FluidNC") != -1) { // Grbl 3.6 [FluidNC v3.6.5 (wifi) '$' for help]
              status.machine.firmware.type = "grbl";
              status.machine.firmware.platform = "FluidNC"
              status.machine.firmware.version = data.substr(19, 5); // get version
            } else {
              status.machine.firmware.type = "grbl";
              status.machine.firmware.platform = "gnea"
              status.machine.firmware.version = data.substr(5, 4); // get version
            }
            if (parseFloat(status.machine.firmware.version) < 1.1) { // If version is too old
              if (status.machine.firmware.version.length < 3) {
                debug_log('invalid version string, stay connected')
              } else {
                if (status.comms.connectionStatus > 0) {
                  debug_log('WARN: Closing Port ' + port.path + " /  v" + parseFloat(status.machine.firmware.version));
                  // stopPort();
                } else {
                  debug_log('ERROR: Machine connection not open!');
                }
                var output = {
                  'command': command,
                  'response': "Detected an unsupported version: Grbl " + status.machine.firmware.version + ". This is sadly outdated. Please upgrade to Grbl 1.1 or newer to use this software.  Go to http://github.com/gnea/grbl",
                  'type': 'error'
                }
                io.sockets.emit('data', output);
              }
            }
            // debug_log("GRBL detected");
            // setTimeout(function() {
            //   io.sockets.emit('grbl', status.machine.firmware)
            //   //v1.0.318 - commented out as a test - too many normal alarms clear prematurely
            //   //io.sockets.emit('errorsCleared', true);
            // }, 600)
            // // Start interval for status queries
            // clearInterval(statusLoop);
            // statusLoop = setInterval(function() {
            //   if (status.comms.connectionStatus > 0) {
            //     addQRealtime("?");
            //   }
            // }, 200);
            status.machine.modals.homedRecently = false;
          } else if (data.indexOf("LPC176") >= 0) { // LPC1768 or LPC1769 should be Smoothieware
            status.comms.blocked = false;
            debug_log("Smoothieware detected");
            status.machine.firmware.type = "smoothie";
            status.machine.firmware.version = data.substr(data.search(/version:/i) + 9).split(/,/);
            status.machine.firmware.date = new Date(data.substr(data.search(/Build date:/i) + 12).split(/,/)).toDateString();
            // Start interval for status queries
            // statusLoop = setInterval(function() {
            //   if (status.comms.connectionStatus > 0) {
            //     addQRealtime("?");
            //   }
            // }, 200);
            var output = {
              'command': "FIRMWARE ERROR",
              'response': "Detected an unsupported version: Smoothieware " + status.machine.firmware.version + ". This software no longer support Smoothieware. \nLuckilly there is an alternative firmware you can install on your controller to make it work with this software. Check out Grbl-LPC at https://github.com/cprezzi/grbl-LPC - Grbl-LPC is a Grbl port for controllers using the NXP LPC176x chips, for example Smoothieboards",
              'type': 'error'
            }
            io.sockets.emit('data', output);
            stopPort();
          } // end of machine identification

          // SBL TWEAK: learn the controller's report units from Grbl
          // settings dumps ($$ is already requested on connect). $13=1
          // means the controller reports positions in inches, not mm.
          if (data.indexOf("$13=") === 0) {
            status.machine.firmware.reportInches = (data.charAt(4) === "1");
          }

          // Machine Feedback: Position
          if (data.indexOf("<") === 0) {
            // debug_log(' Got statusReport (Grbl & Smoothieware)')
            // statusfeedback func
            parseFeedback(data)
            if (command == "?") {
              var output = {
                'command': command,
                'response': data,
                'type': 'info'
              }
              // debug_log(output.response)
              io.sockets.emit('data', output);
            }

            // debug_log(data)
          } else if (data.indexOf("ok") === 0) { // Got an OK so we are clear to send
            io.sockets.emit('ok', command); // added per #325
            // debug_log("OK FOUND")
            if (status.machine.firmware.type === "grbl") {
              // debug_log('got OK from ' + command)
              command = sentBuffer.shift();
            }
            if (command == "$CD") {
              io.sockets.emit('fluidncConfig', fluidncConfig);
            }
            status.comms.blocked = false;
            send1Q();
          } else if (data.indexOf('ALARM') === 0) { //} || data.indexOf('HALTED') === 0) {
            debug_log("ALARM:  " + data)
            status.comms.connectionStatus = 5;
            switch (status.machine.firmware.type) {
              case 'grbl':
                // sentBuffer.shift();
                var alarmCode = parseInt(data.split(':')[1]);
                debug_log('ALARM: ' + alarmCode + ' - ' + grblStrings.alarms(alarmCode));
                status.comms.alarm = alarmCode + ' - ' + grblStrings.alarms(alarmCode)
                if (resumeJobMeta) {
                  // SBL v3.0 defect fix (Dec 11 2026): an alarm during a
                  // job means the job STOPPED, not finished. Remember
                  // it here; when the queue drains after the unlock,
                  // send1Q's end-of-job decision (resumeJobEndDecision)
                  // banks the job as interrupted instead of completed.
                  resumeAlarmStopPending = true;
                }
                if (alarmCode != 5) {
                  io.sockets.emit("toastErrorAlarm", 'ALARM: ' + alarmCode + ' - ' + grblStrings.alarms(alarmCode) + " [ " + command + " ]")
                }
                var output = {
                  'command': '',
                  'response': 'ALARM: ' + alarmCode + ' - ' + grblStrings.alarms(alarmCode) + " [ " + command + " ]",
                  'type': 'error'
                }
                io.sockets.emit('data', output);
                break;
            }
            status.comms.connectionStatus = 5;
          } else if (data.indexOf('WARNING: After HALT you should HOME as position is currently unknown') != -1) { //} || data.indexOf('HALTED') === 0) {
            status.comms.connectionStatus = 2;
          } else if (data.indexOf('Emergency Stop Requested') != -1) { //} || data.indexOf('HALTED') === 0) {
            debug_log("Emergency Stop Requested")
            status.comms.connectionStatus = 5;
          } else if (data.indexOf('wait') === 0) { // Got wait from Repetier -> ignore
            // do nothing
          } else if (data.indexOf('error') === 0) { // Error received -> stay blocked stops queue
            switch (status.machine.firmware.type) {
              case 'grbl':
                // sentBuffer.shift();
                var errorCode = parseInt(data.split(':')[1]);

                var lastAlarm = "";
                if (errorCode == 9 && status.comms.connectionStatus == 5 && status.comms.alarm.length > 0) {
                  lastAlarm = "<hr>This error may just be a symptom of an earlier event:<br> ALARM: " + status.comms.alarm
                }
                debug_log('error: ' + errorCode + ' - ' + grblStrings.errors(errorCode) + " [ " + command + " ]");
                var output = {
                  'command': '',
                  'response': 'error: ' + errorCode + ' - ' + grblStrings.errors(errorCode) + " [ " + command + " ]" + lastAlarm,
                  'type': 'error'
                }
                io.sockets.emit('data', output);
                io.sockets.emit("toastError", 'error: ' + errorCode + ' - ' + grblStrings.errors(errorCode) + " [ " + command + " ]" + lastAlarm)
                break;
            }
            debug_log("error;")
            sentBuffer.shift();
            status.comms.connectionStatus = 5;
          } else if (data === ' ') {
            // nothing
          } else {
            // do nothing with +data
          }

          if (data.indexOf("[MSG:Reset to continue]") === 0) {
            switch (status.machine.firmware.type) {
              case 'grbl':
                debug_log("[MSG:Reset to continue] -> Sending Reset")
                addQRealtime(String.fromCharCode(0x18)); // ctrl-x
                break;
            }
          }


          if (command) {
            command = command.replace(/(\r\n|\n|\r)/gm, "");
            // debug_log("CMD: " + command + " / DATA RECV: " + data.replace(/(\r\n|\n|\r)/gm, ""));

            if (command != "?" && command != "M105" && data.length > 0 && data.indexOf('<') == -1) {
              var string = "";
              if (status.comms.sduploading) {
                string += "SD: "
              }
              string += data //+ "  [ " + command + " ]"
              var output = {
                'command': command,
                'response': string,
                'type': 'info'
              }
              // debug_log(output.response)
              io.sockets.emit('data', output);
            }
          } else {
            if (data.indexOf("<") != 0) {
              var output = {
                'command': "",
                'response': data,
                'type': 'info'
              }
              io.sockets.emit('data', output);
            }
          }
        }); // end of parser.on(data)

        // Then try to connect
        // set status
        status.comms.connectionStatus = 1;

        // Log attempt 1
        debug_log("PORT INFO: Connected to " + port.path + " at " + port.baudRate);
        var output = {
          'command': 'connect',
          'response': "PORT INFO: Port is now open: " + port.path + " - Attempting to detect Controller...",
          'type': 'info'
        }
        console.log(port, friendlyPort(port));
        io.sockets.emit('data', output);
        // do attempt 1
        addQRealtime("\n"); // this causes smoothie and grblHAL to send the welcome string

        // log attempt 2
        var output = {
          'command': 'connect',
          'response': "Attempting to detect Controller (1): (Autoreset)",
          'type': 'info'
        }
        io.sockets.emit('data', output);

        // do attempt 2 after 1 second
        setTimeout(function() { //wait for controller to be ready
          if (status.machine.firmware.type.length < 1) {
            debug_log("Didnt detect firmware after AutoReset. Lets see if we have Grbl instance with a board that doesnt have AutoReset");
            var output = {
              'command': 'connect',
              'response': "Attempting to detect Controller (2): (Ctrl+X)",
              'type': 'info'
            }
            io.sockets.emit('data', output);
            addQRealtime(String.fromCharCode(0x18)); // ctrl-x (needed for rx/tx connection)
            debug_log("Sent: Ctrl+x");
          }
        }, config.grblWaitTime * 1000);

        //do attempt 3 after 2 seconds Smoothie and soft-usb
        setTimeout(function() { //wait for controller to be ready
          if (status.machine.firmware.type.length < 1) {
            debug_log("No firmware yet, probably not Grbl then. lets see if we have Smoothie?");
            var output = {
              'command': 'connect',
              'response': "Attempting to detect Controller (3): (others)",
              'type': 'info'
            }
            io.sockets.emit('data', output);
            addQRealtime("version\n"); // Check if it's Smoothieware?
            debug_log("Sent: version");
          }
        }, config.grblWaitTime * 2000);


        // Not smoothie, maybe DTR
        setTimeout(function() { //wait for controller to be ready
          if (status.machine.firmware.type.length < 1) {
            debug_log("Didnt detect firmware after AutoReset or Ctrl+X. Lets try toggling DTR");
            var output = {
              'command': 'connect',
              'response': "Attempting to detect Controller (4): (DTR Enable)",
              'type': 'info'
            }
            io.sockets.emit('data', output);

            // toggle DTR on
            port.set({
              "dtr": true
            }, console.log("Set DTR"));

            // then try Ctrl+X again
            setTimeout(function() {

              setTimeout(function() {
                addQRealtime(String.fromCharCode(0x18)); // ctrl-x (needed for rx/tx connection)
              }, 100);

              addQRealtime(String.fromCharCode(0x18)); // ctrl-x (needed for rx/tx connection)
              debug_log("Sent: Ctrl+x after DTR toggle");

              // port.set({
              //   "dtr": false
              // }, console.log("Set DTR"));
            }, 100);
          }

          // port.set({ // toggle Off again else grbl on Uno gets stuck
          //   "dtr": false
          // }, console.log("Set DTR"));
        }, config.grblWaitTime * 3000);


        setTimeout(function() {
          // Close port if we don't detect supported firmware after 2s.
          if (status.machine.firmware.type.length < 1) {
            debug_log("No supported firmware detected. Closing port " + port.path);
            if (status.interface.connected) {
              var output = {
                'command': 'connect',
                'response': `ERROR!:  Connection established to INTERFACE, but no response from Grbl on the upstream controller. Closing port ` + port.path,
                'type': 'error'
              }
            } else {
              var output = {
                'command': 'connect',
                'response': `ERROR!:  No Response from Controller. Closing port ` + port.path,
                'type': 'error'
              }
            }
            io.sockets.emit('data', output);
            stopPort();
          } else {

            if (status.machine.firmware.type === "grbl") {
              debug_log("GRBL detected");
              var output = {
                'command': 'connect',
                'response': "Detecting Firmware: Detected Grbl Succesfully",
                'type': 'info'
              }

              setTimeout(function() {
                io.sockets.emit('grbl', status.machine.firmware)
                //v1.0.318 - commented out as a test - too many normal alarms clear prematurely
                //io.sockets.emit('errorsCleared', true);
              }, 100)
              // Start interval for status queries
              clearInterval(statusLoop);
              statusLoop = setInterval(function() {
                if (status.comms.connectionStatus > 0) {
                  addQRealtime("?");
                }
              }, 200);
              status.machine.modals.homedRecently = false;
            }

            if (data.type == "usb") {
              var output = {
                'command': 'connect',
                'response': "Firmware Detected:  " + status.machine.firmware.platform + " version " + status.machine.firmware.version + " dated " + status.machine.firmware.date + " on " + port.path,
                'type': 'success'
              }
            } else if (data.type = "telnet") {
              var output = {
                'command': 'connect',
                'response': "Firmware Detected:  " + status.machine.firmware.platform + " version " + status.machine.firmware.version + " dated " + status.machine.firmware.date + " on " + data.ip,
                'type': 'success'
              }
            }
            io.sockets.emit('data', output);
          }
        }, config.grblWaitTime * 4000);



        status.comms.connectionStatus = 2;
        if (data.type == "usb") {
          status.comms.interfaces.activePort = port.path;
          status.comms.interfaces.type = data.type
          status.comms.interfaces.activeBaud = port.baudRate;
        } else if (data.type = "telnet") {
          status.comms.interfaces.activePort = data.ip;
          status.comms.interfaces.type = data.type
          status.comms.interfaces.activeBaud = "net";
        }
      }


    }
  });

  socket.on('saveToSd', function(datapack) {
    saveToSd(datapack);
  });


  socket.on('setqueuePointer', function(data) {
    debug_log('Setting queuePointer to ' + data)
    queuePointer = data
  });

  socket.on('runJob', function(object) {
    // debug_log(data)
    runJob(object);
  });

  socket.on('resumeLastJob', function(data) {
    // The Resume dialog may pass {lineNumber: N} when the operator typed a
    // pickup line; a bare true / no payload resumes from the recorded stop.
    // It also passes {fileName, fileSize} of the file loaded in the page so
    // a legacy keyless bank can adopt its real identity (index-v16).
    var requestedLine = null;
    var adoptIdentity = null;
    var override = false;
    if (data && typeof data === 'object') {
      if (data.lineNumber !== undefined && data.lineNumber !== null && data.lineNumber !== '') {
        var parsedLine = parseInt(data.lineNumber, 10);
        if (!isNaN(parsedLine)) {
          requestedLine = parsedLine;
        }
      }
      if (data.override === true) {
        override = true;
      }
      if (data.fileName) {
        var parsedSize = parseInt(data.fileSize, 10);
        adoptIdentity = {
          fileName: String(data.fileName),
          fileSize: isNaN(parsedSize) ? null : parsedSize
        };
      }
    }
    resumeLastJob(requestedLine, adoptIdentity, override);
  });

  // Manual resume (index-v21, v2.0.4): no recorded stop — the operator
  // confirmed the loaded file and chose the pickup line in the manual
  // dialog. data.lineNumber is the pickup (the dialog already applied
  // the 10-line overlap), exactly like the guided resume.
  socket.on('resumeManualJob', function(data) {
    var manualLine = null;
    if (data && typeof data === 'object' && data.lineNumber !== undefined && data.lineNumber !== null && data.lineNumber !== '') {
      var parsedManualLine = parseInt(data.lineNumber, 10);
      if (!isNaN(parsedManualLine)) {
        manualLine = parsedManualLine;
      }
    }
    resumeManualJob(manualLine);
  });

  // Stopping point (index-v20, v2.0.2): the Resume dialog asks where
  // the tool was at a given line of the banked queue.
  socket.on('resumePointAtLine', function(data) {
    var result;
    try {
      if (!resumeEngine) {
        result = { error: 'resume engine unavailable' };
      } else {
        var pointLines = (data && data.source === 'manual') ? manualResumeLines() : resumeLoadQueueLinesCached();
        if (!pointLines) {
          result = { error: 'manual resume file not prepared' };
        } else {
          result = resumePointAtLine(pointLines, data && data.line);
        }
      }
    } catch (pointErr) {
      result = { error: resumeFriendlyReadError(pointErr) };
    }
    socket.emit('resumePointResult', result);
  });

  // Reverse lookup (index-v20, v2.0.2): the operator moved the
  // carriage to where the cut visibly stopped; data is the live work
  // position in mm. Answer with the line(s) whose endpoint matches.
  socket.on('resumeFindLine', function(data) {
    var result;
    try {
      if (!resumeEngine) {
        result = { candidates: [], total: 0, error: 'resume engine unavailable' };
      } else if (!data || typeof data.x !== 'number' || typeof data.y !== 'number') {
        result = { candidates: [], total: 0, error: 'no position given' };
      } else {
        var findLines = (data && data.source === 'manual') ? manualResumeLines() : resumeLoadQueueLinesCached();
        if (!findLines) {
          result = { candidates: [], total: 0, error: 'manual resume file not prepared' };
        } else {
          result = resumeFindLines(findLines, data);
          // Amend 20: the answer names WHICH lines were
          // searched, so the dialog can say so -- the
          // recorded run's lines (bank), or the loaded
          // file's prepared lines (manual).
          result.source = (data && data.source === 'manual') ? 'manual' : 'bank';
          // Amend 21: the answer also names the FILE
          // whose lines those were -- the loaded file
          // for a manual search (Dennis, Dec 16 2026:
          // "Gcode is gcode" -- the search follows the
          // file in front of the operator), the
          // recorded run's file for a bank search.
          result.fileName = (result.source === 'manual') ? manualResumeState.fileName : resumeBankFileName();
        }
      }
    } catch (findErr) {
      result = { candidates: [], total: 0, error: resumeFriendlyReadError(findErr) };
    }
    socket.emit('resumeFindLineResult', result);
  });

  // Per-file banks (index-v16): the frontend emits this when a loaded file
  // has a bank on the shelf; the bank is promoted to the active bank so
  // the standard Resume flow offers it.
  socket.on('resumeSelectBank', function(data) {
    if (data && typeof data === 'object' && data.fileName) {
      var selSize = parseInt(data.fileSize, 10);
      resumePromoteBank(resumeBankKey(String(data.fileName), isNaN(selSize) ? null : selSize));
    }
  });

  // Per-file banks (index-v17): the Resume dialog's "This bank belongs
  // to:" control emits this so a legacy bank with no file identity can
  // be assigned one without resuming it first.
  socket.on('resumeAssignBank', function(data) {
    if (data && typeof data === 'object' && data.fileName) {
      var assignSize = parseInt(data.fileSize, 10);
      resumeAssignBankIdentity(String(data.fileName), isNaN(assignSize) ? null : assignSize);
    }
  });

  socket.on('forceQueue', function(data) {
    send1Q();
  });

  socket.on('serialInject', function(data) {
    // Inject a live command into Serial stream in real-time (dev tool) even while a job is running, etc (straight Port.write from machineSend)
    machineSend(data, true);
  });

  socket.on("dump", function(data) {
    console.log(queuePointer);
    console.log(gcodeQueue);
    console.log(sentBuffer);
  })

  // SBL GUARD (index-v9, compat only since index-v16): the frontend used
  // to ask before loading a different file over a banked interrupted job
  // and emit this on a confirmed discard. Per-file banks replaced that
  // prompt with automatic shelving, so nothing emits this anymore; the
  // handler is kept so an older cached page cannot error against it.
  socket.on('resumeDiscardBank', function() {
    // Keep an in-flight async state write from resurrecting the bank.
    resumeStateGeneration++;
    resumeStateWritePending = null;
    resumeLastBankedPointer = -1;
    try {
      // Restart Redesign (index-v18): backups go too, or the boot
      // recovery would resurrect the discarded bank next launch.
      resumeRemoveWithBackups(resumeStateFile);
      resumeRemoveWithBackups(resumeQueueFile);
    } catch (discardErr) {
      debug_log('E-Stop Job Resume: bank discard failed: ' + discardErr.message);
    }
    resumeJobMeta = null;
    status.comms.resumeAvailable = false;
    status.comms.resumeFileName = null;
    resumePublishRecovery();
    debug_log('E-Stop Job Resume: bank discarded by user (new file loaded)');
  });

  // Restart Redesign (index-v18): the startup recovery prompt's
  // Discard for a SHELVED bank (the active bank uses resumeDiscardBank).
  socket.on('resumeDiscardBankByKey', function(data) {
    if (data && typeof data === 'object' && data.fileKey) {
      resumeRemoveBank(String(data.fileKey));
      resumePublishRecovery();
      debug_log('E-Stop Job Resume: shelved bank discarded by user (key ' + String(data.fileKey) + ')');
    }
  });

  // Job log (Dennis, Dec 9 2026): at completion the program asks "Do
  // you wish to save this for future reference?" — Yes lands here and
  // pins the job's finished entry (with its total elapsed time) in
  // job-log.json.
  socket.on('jobLogSaveReference', function(data) {
    try {
      var entries = JSON.parse(fs.readFileSync(resumeJobLogFile, 'utf8'));
      if (Array.isArray(entries)) {
        for (var li = entries.length - 1; li >= 0; li--) {
          if (entries[li].event === 'finished' && (!data || !data.fileName || entries[li].fileName === String(data.fileName).replace(/(\s\(resumed\))+$/, '') || entries[li].fileName === String(data.fileName || ''))) {
            entries[li].saved = true;
            entries[li].savedAt = new Date().toISOString();
            break;
          }
        }
        resumeWriteFileAtomic(resumeJobLogFile, JSON.stringify(entries, null, 1), true);
        debug_log('Job log: reference saved for ' + ((data && data.fileName) || 'finished job'));
      }
    } catch (jobLogSaveErr) {
      debug_log('Job log: save-reference failed: ' + jobLogSaveErr.message);
    }
  });

  socket.on('runCommand', function(data) {
    debug_log('Run Command (' + data.replace('\n', '|') + ')');
    if (status.comms.connectionStatus > 0) {
      if (data) {
        data = data.split('\n');
        for (var i = 0; i < data.length; i++) {
          var line = data[i].split(';'); // Remove everything after ; = comment
          var tosend = line[0].trim();
          // SBL SHIELD (index-v8): never queue a malformed command. A NaN or
          // undefined token (e.g. "$J=... FNaN" from a poisoned jog rate, or a
          // bare "undefined" from a widget with missing state) makes Grbl
          // throw error:2 and can lock the session into alarm-clearing loops.
          // Drop the line and say so in the log instead.
          if (tosend.length > 0 && /(^|[^A-Za-z])NaN([^A-Za-z]|$)|(^|[^A-Za-z])undefined([^A-Za-z]|$)/.test(tosend)) {
            debug_log('BLOCKED malformed command (not sent): ' + tosend);
            tosend = '';
          }
          if (tosend.length > 0) {
            addQToEnd(tosend);
          }
        }
        status.comms.runStatus = 'Running'
        // debug_log('sending ' + JSON.stringify(gcodeQueue))
        send1Q();
      }
    } else {
      debug_log('ERROR: Machine connection not open!');
    }
  });

  socket.on('jog', function(data) {
    debug_log('Jog ' + data);
    if (status.comms.connectionStatus > 0) {
      data = data.split(',');
      var dir = data[0];
      var dist = parseFloat(data[1]);
      var feed;
      if (data.length > 2) {
        feed = parseInt(data[2]);
        if (feed) {
          feed = 'F' + feed;
        }
      }
      if (dir && dist && feed) {
        debug_log('Adding jog commands to queue. Firmw=' + status.machine.firmware.type + ', blocked=' + status.comms.blocked + ', paused=' + status.comms.paused + ', Q=' + gcodeQueue.length);
        switch (status.machine.firmware.type) {
          case 'grbl':
            addQToEnd('$J=G91G21' + dir + dist + feed);
            send1Q();
            break;
          default:
            debug_log('ERROR: Unknown firmware!');
            break;
        }
      } else {
        debug_log('ERROR: Invalid params!');
      }
    } else {
      debug_log('ERROR: Machine connection not open!');
    }
  });

  socket.on('jogXY', function(data) {
    debug_log('Jog XY' + data);
    if (status.comms.connectionStatus > 0) {
      // var data = {
      //   x: xincrement,
      //   y: yincrement,
      //   feed: feed
      // }
      var xincrement = parseFloat(data.x);
      var yincrement = parseFloat(data.y);
      var feed = parseFloat(data.feed)
      if (feed) {
        feed = 'F' + feed;
      }

      if (xincrement && yincrement && feed) {
        debug_log('Adding jog commands to queue. blocked=' + status.comms.blocked + ', paused=' + status.comms.paused + ', Q=' + gcodeQueue.length);
        switch (status.machine.firmware.type) {
          case 'grbl':
            addQToEnd('$J=G91G21X' + xincrement + " Y" + yincrement + " " + feed);
            send1Q();
            break;
          default:
            debug_log('ERROR: Unknown firmware!');
            break;
        }
      } else {
        debug_log('ERROR: Invalid params!');
      }
    } else {
      debug_log('ERROR: Machine connection not open!');
    }
  });

  socket.on('jogTo', function(data) { // data = {x:xVal, y:yVal, z:zVal, mode:0(absulute)|1(relative), feed:fVal}
    debug_log('JogTo ' + JSON.stringify(data));
    if (status.comms.connectionStatus > 0) {
      if (data.x !== undefined || data.y !== undefined || data.z !== undefined) {
        var xVal = (data.x !== undefined ? 'X' + parseFloat(data.x) : '');
        var yVal = (data.y !== undefined ? 'Y' + parseFloat(data.y) : '');
        var zVal = (data.z !== undefined ? 'Z' + parseFloat(data.z) : '');
        var mode = ((data.mode == 0) ? 0 : 1);
        var feed = (data.feed !== undefined ? 'F' + parseInt(data.feed) : '');
        debug_log('Adding jog commands to queue. blocked=' + status.comms.blocked + ', paused=' + status.comms.paused + ', Q=' + gcodeQueue.length);
        switch (status.machine.firmware.type) {
          case 'grbl':
            addQToEnd('$J=G91G21' + mode + xVal + yVal + zVal + feed);
            break;
          default:
            debug_log('ERROR: Unknown firmware!');
            break;
        }
      } else {
        debug_log('error Invalid params!');
      }
    } else {
      debug_log('ERROR: Machine connection not open!');
    }
  });

  socket.on('setZero', function(data) {
    debug_log('setZero(' + data + ')');
    if (status.comms.connectionStatus > 0) {
      switch (data) {
        case 'x':
          addQToEnd('G10 L20 P0 X0');
          break;
        case 'y':
          addQToEnd('G10 L20 P0 Y0');
          break;
        case 'z':
          addQToEnd('G10 L20 P0 Z0');
          break;
        case 'a':
          addQToEnd('G10 L20 P0 A0');
          break;
        case 'all':
          addQToEnd('G10 L20 P0 X0 Y0 Z0');
          break;
        case 'xyza':
          addQToEnd('G10 L20 P0 X0 Y0 Z0 A0');
          break;
      }
      send1Q();
    } else {
      debug_log('ERROR: Machine connection not open!');
    }
  });

  socket.on('gotoZero', function(data) {
    debug_log('gotoZero(' + data + ')');
    if (status.comms.connectionStatus > 0) {
      switch (data) {
        case 'x':
          addQToEnd('G0 X0');
          break;
        case 'y':
          addQToEnd('G0 Y0');
          break;
        case 'z':
          addQToEnd('G0 Z0');
          break;
        case 'a':
          addQToEnd('G0 A0');
          break;
        case 'all':
          addQToEnd('G0 X0 Y0 Z0');
          break;
        case 'xyza':
          addQToEnd('G0 X0 Y0 Z0 A0');
          break;
      }
      send1Q();
    } else {
      debug_log('ERROR: Machine connection not open!');
    }
  });

  socket.on('setPosition', function(data) {
    debug_log('setPosition(' + JSON.stringify(data) + ')');
    if (status.comms.connectionStatus > 0) {
      if (data.x !== undefined || data.y !== undefined || data.z !== undefined) {
        var xVal = (data.x !== undefined ? 'X' + parseFloat(data.x) + ' ' : '');
        var yVal = (data.y !== undefined ? 'Y' + parseFloat(data.y) + ' ' : '');
        var zVal = (data.z !== undefined ? 'Z' + parseFloat(data.z) + ' ' : '');
        var aVal = (data.a !== undefined ? 'A' + parseFloat(data.a) + ' ' : '');
        addQToEnd('G10 L20 P0 ' + xVal + yVal + zVal + aVal);
        send1Q();
      }
    } else {
      debug_log('ERROR: Machine connection not open!');
    }
  });

  socket.on('probe', function(data) {
    debug_log('probe(' + JSON.stringify(data) + ')');
    if (status.comms.connectionStatus > 0) {
      switch (status.machine.firmware.type) {
        case 'grbl':
          addQToEnd('G38.2 ' + data.direction + '-5 F1');
          addQToEnd('G92 ' + data.direction + ' ' + data.probeOffset);
          send1Q();
          break;
        default:
          //not supported
          debug_log('Command not supported by firmware!');
          break;
      }
    } else {
      debug_log('ERROR: Machine connection not open!');
    }
  });

  socket.on('feedOverride', function(data) {
    debug_log(data)
    if (status.comms.connectionStatus > 0) {
      switch (status.machine.firmware.type) {
        case 'grbl':
          debug_log("current FRO = " + status.machine.overrides.feedOverride)
          debug_log("requested FRO = " + data)
          var curfro = parseInt(status.machine.overrides.feedOverride)
          var reqfro = parseInt(data)
          var delta;

          if (reqfro == 100) {
            addQRealtime(String.fromCharCode(0x90));
          } else if (curfro < reqfro) {
            // FRO Increase
            delta = reqfro - curfro
            debug_log("delta = " + delta)
            var tens = Math.floor(delta / 10)

            debug_log("need to send " + tens + " x10s increase")
            // for (i = 0; i < tens; i++) {
            //   addQRealtime(String.fromCharCode(0x91));
            // }
            for (let i = 1; i < tens + 1; i++) {
              setTimeout(function timer() {
                addQRealtime(String.fromCharCode(0x91));
                addQRealtime("?");
              }, i * 50);
            }

            var ones = delta - (10 * tens);
            debug_log("need to send " + ones + " x1s increase")
            // for (i = 0; i < ones; i++) {
            //   addQRealtime(String.fromCharCode(0x93));
            // }
            for (let i = 1; i < ones + 1; i++) {
              setTimeout(function timer() {
                addQRealtime(String.fromCharCode(0x93));
                addQRealtime("?");
              }, i * 50);
            }
          } else if (curfro > reqfro) {
            // FRO Decrease
            delta = curfro - reqfro
            debug_log("delta = " + delta)

            var tens = Math.floor(delta / 10)
            debug_log("need to send " + tens + " x10s decrease")
            // for (i = 0; i < tens; i++) {
            //   addQRealtime(String.fromCharCode(0x92));
            // }
            for (let i = 1; i < tens + 1; i++) {
              setTimeout(function timer() {
                addQRealtime(String.fromCharCode(0x92));
                addQRealtime("?");
              }, i * 50);
            }

            var ones = delta - (10 * tens);
            debug_log("need to send " + ones + " x1s decrease")
            // for (i = 0; i < tens; i++) {
            //   addQRealtime(String.fromCharCode(0x94));
            // }
            for (let i = 1; i < ones + 1; i++) {
              setTimeout(function timer() {
                addQRealtime(String.fromCharCode(0x94));
                addQRealtime("?");
              }, i * 50);
            }
          }
          addQRealtime("?");
          status.machine.overrides.feedOverride = parseInt(reqfro); // Set now, but will be overriden from feedback from Grbl itself in next queryloop
          break;
      }
    } else {
      debug_log('ERROR: Machine connection not open!');
    }
  });

  socket.on('spindleOverride', function(data) {
    if (status.comms.connectionStatus > 0) {
      switch (status.machine.firmware.type) {
        case 'grbl':
          debug_log("current SRO = " + status.machine.overrides.spindleOverride)
          debug_log("requested SRO = " + data)
          var cursro = parseInt(status.machine.overrides.spindleOverride)
          var reqsro = parseInt(data)
          var delta;

          if (reqsro == 100) {
            addQRealtime(String.fromCharCode(153));
          } else if (cursro < reqsro) {
            // FRO Increase
            delta = reqsro - cursro
            debug_log("delta = " + delta)
            var tens = Math.floor(delta / 10)

            debug_log("need to send " + tens + " x10s increase")
            // for (i = 0; i < tens; i++) {
            //   addQRealtime(String.fromCharCode(154));
            // }
            for (let i = 1; i < tens + 1; i++) {
              setTimeout(function timer() {
                addQRealtime(String.fromCharCode(154));
                addQRealtime("?");
              }, i * 50);
            }

            var ones = delta - (10 * tens);
            debug_log("need to send " + ones + " x1s increase")
            // for (i = 0; i < ones; i++) {
            //   addQRealtime(String.fromCharCode(156));
            // }
            for (let i = 1; i < ones + 1; i++) {
              setTimeout(function timer() {
                addQRealtime(String.fromCharCode(156));
                addQRealtime("?");
              }, i * 50);
            }
          } else if (cursro > reqsro) {
            // FRO Decrease
            delta = cursro - reqsro
            debug_log("delta = " + delta)

            var tens = Math.floor(delta / 10)
            debug_log("need to send " + tens + " x10s decrease")
            // for (i = 0; i < tens; i++) {
            //   addQRealtime(String.fromCharCode(155));
            // }
            for (let i = 1; i < tens + 1; i++) {
              setTimeout(function timer() {
                addQRealtime(String.fromCharCode(155));
                addQRealtime("?");
              }, i * 50);
            }

            var ones = delta - (10 * tens);
            debug_log("need to send " + ones + " x1s decrease")
            // for (i = 0; i < tens; i++) {
            //   addQRealtime(String.fromCharCode(157));
            // }
            for (let i = 1; i < ones + 1; i++) {
              setTimeout(function timer() {
                addQRealtime(String.fromCharCode(157));
                addQRealtime("?");
              }, i * 50);
            }
          }
          addQRealtime("?");
          status.machine.overrides.spindleOverride = parseInt(reqsro); // Set now, but will be overriden from feedback from Grbl itself in next queryloop
          break;
      }
    } else {
      debug_log('ERROR: Machine connection not open!');
    }
  });

  socket.on('laserTest', function(data) { // Laser Test Fire
    laserTest(data);
  });

  socket.on('pause', function() {
    pause();
  });

  socket.on('resume', function() {
    unpause();
  });

  socket.on('stop', function(data) {
    stop(data);
  });

  socket.on('clearAlarm', function(data) { // Clear Alarm
    if (status.comms.connectionStatus > 0) {
      data = parseInt(data);
      debug_log('Clearing Queue: Method ' + data);
      switch (data) {
        case 1:
          debug_log('Clearing Lockout');
          switch (status.machine.firmware.type) {
            case 'grbl':
              addQRealtime('$X\n');
              debug_log('Sent: $X');
              break;
          }
          debug_log('Resuming Queue Lockout');
          var output = {
            'command': '[clear alarm]',
            'response': "Operator clicked Clear Alarm: Cleared Lockout",
            'type': 'info'
          }
          io.sockets.emit('data', output);
          break;
        case 2:
          resumeCaptureFinal(); // E-Stop Job Resume: bank the executed line count before the queue is dumped
          debug_log('Emptying Queue');
          status.comms.queue = 0
          queuePointer = 0;
          gcodeQueue.length = 0; // Dump the queue
          sentBuffer.length = 0; // Dump bufferSizes
          queuePointer = 0;
          debug_log('Clearing Lockout');
          switch (status.machine.firmware.type) {
            case 'grbl':
              clearInterval(queueCounter);
              if (jogWindow) {
                jogWindow.setProgressBar(0);
              }
              addQRealtime(String.fromCharCode(0x18)); // ctrl-x
              setTimeout(function() {
                addQRealtime('$X\n');
                debug_log('Sent: $X');
              }, 500);
              status.comms.blocked = false;
              status.comms.paused = false;
              break;
          }
          var output = {
            'command': '[clear alarm]',
            'response': "Operator clicked Clear Alarm: Cleared Lockout and Emptied Queue",
            'type': 'info'
          }
          io.sockets.emit('data', output);
          break;
      }
      status.comms.runStatus = 'Stopped'
      status.comms.connectionStatus = 2;
      status.comms.alarm = "";
      io.sockets.emit('errorsCleared', true);
    } else {
      debug_log('ERROR: Machine connection not open!');
    }
  });

  socket.on('resetMachine', function() {
    if (status.comms.connectionStatus > 0) {
      debug_log('Reset Machine');
      switch (status.machine.firmware.type) {
        case 'grbl':
          addQRealtime(String.fromCharCode(0x18)); // ctrl-x
          debug_log('Sent: Code(0x18)');
          break;
      }
    } else {
      debug_log('ERROR: Machine connection not open!');
    }
  });

  socket.on('closePort', function(data) { // Close machine port and dump queue
    if (status.comms.connectionStatus > 0) {
      debug_log('WARN: Closing Port ' + port.path);
      stopPort();
    } else {
      debug_log('ERROR: Machine connection not open!');
    }
  });




});

function readFile(filePath) {
  if (filePath) {
    if (filePath.length > 1) {
      var filename = path.parse(filePath)
      filename = filename.name + filename.ext
      debug_log('readfile: ' + filePath)
      fs.readFile(filePath, 'utf8',
        function(err, data) {
          if (err) {
            debug_log(err);
            var output = {
              'command': '',
              'response': "ERROR: File Upload Failed"
            }
            uploadedgcode = "";
          }
          if (data) {
            if (filePath.endsWith('.obc')) { // OpenBuildsCAM Workspace
              // v3.1.1 (Dennis, Dec 12 2026): the workspace is still
              // accepted, but uploading one no longer launches the
              // OpenBuilds web CAM in the browser -- the outbound
              // OpenBuilds links were removed from the program.
              uploadedworkspace = data;
            } else { // GCODE
              var payload = {
                gcode: data,
                filename: filename
              }
              io.sockets.emit('gcodeupload', payload);
              uploadedgcode = data;
              return data
            }
          }
        });
    }
  }
}

function machineSend(gcode, realtime) {
  debug_log("SENDING: " + gcode)
  if (port.isOpen) {
    if (realtime) {
      // realtime commands doesnt count toward the queue, does not generate OK
      port.write(gcode);
    } else {
      if (gcode.match(/T([\d.]+)/i)) {
        var tool = parseFloat(RegExp.$1);
        status.machine.tool.nexttool.number = tool
        status.machine.tool.nexttool.line = gcode
      }
      var queueLeft = parseInt((gcodeQueue.length - queuePointer))
      var queueTotal = parseInt(gcodeQueue.length)
      // debug_log("Q: " + queueLeft)
      var data = []
      data.push(queueLeft);
      data.push(queueTotal);
      io.sockets.emit("queueCount", data);
      // debug_log(gcode)
      port.write(gcode);
      debug_log("SENT: " + gcode)
    }
  } else {
    debug_log("PORT NOT OPEN")
  }
}

function runJob(object) {

  // object = {
  //   isJob: true,
  //   completedMsg: "",
  //   data: "",
  // }

  var data = object.data

  // Duplicate-Job Guard (index-v19): checked BEFORE any state is
  // mutated, so a refused submission leaves the active job completely
  // untouched. Non-job submissions (macros, wizards) keep stock
  // behavior and are not guarded.
  if (object.isJob && typeof data === 'string') {
    var dedup = jobContentSelfDuplicate(data);
    if (dedup.doubled) {
      var dedupMsg = 'WARNING: the submitted G-code ("' + (object.fileName || 'job') + '") contains the same content twice back-to-back - only ONE copy will be run.';
      debug_log('[Duplicate-Job Guard] ' + dedupMsg);
      resumeEmitInfo(dedupMsg);
      data = dedup.data;
      object.data = data;
    }
    var guardFp = jobContentFingerprint(data);
    var guardRec = jobGuardCurrent();
    var guardDecision = jobRunGuardDecision({
      jobActive: !!guardRec && (status.comms.connectionStatus === 3 || gcodeQueue.length > 0),
      activeHash: guardRec ? guardRec.hash : null,
      incomingHash: guardFp.hash
    });
    if (guardDecision !== 'allow') {
      var guardMsg = (guardDecision === 'block-duplicate')
        ? 'Duplicate job blocked: "' + (object.fileName || (guardRec && guardRec.fileName) || 'job') + '" is already loaded and running - the same file was submitted again and was NOT added to the queue a second time.'
        : 'Job start blocked: "' + (guardRec ? guardRec.fileName : 'another job') + '" is still running/queued. Stop it before starting "' + (object.fileName || 'a new job') + '" - nothing was added to the queue.';
      debug_log('[Duplicate-Job Guard] ' + guardMsg);
      resumeEmitInfo(guardMsg);
      return;
    }
    object._guardFingerprint = guardFp;
  }

  jobStartTime = false;

  if (object.isJob) {
    if (data.length < 20000) {
      uploadedgcode = data;
    }
    jobStartTime = new Date().getTime();
  }

  if (object.completedMsg) {
    jobCompletedMsg = object.completedMsg
  }


  // debug_log('Run Job (' + data.length + ')');
  if (status.comms.connectionStatus > 0) {
    if (data) {
      data = data.split('\n');
      for (var i = 0; i < data.length; i++) {

        var line = data[i].replace("%", "").split(';'); // Remove everything after ; = comment
        var tosend = line[0].trim();
        if (tosend.length > 0) {
          addQToEnd(tosend);
        }
      }
      if (i > 0) {
        // Start interval for qCount messages to socket clients
        queueCounter = setInterval(function() {
          status.comms.queue = gcodeQueue.length - queuePointer
          resumeCaptureProgress();
          if (jogWindow) {
            jogWindow.setProgressBar(queuePointer / gcodeQueue.length)
          }
        }, 500);
        if (object.isJob) {
          resumeCaptureStart(object);
          if (object._guardFingerprint) {
            jobGuardNoteStart(object._guardFingerprint, object.fileName);
          }
        }
        send1Q(); // send first line
        status.comms.connectionStatus = 3;
      }

    }
  } else {
    debug_log('ERROR: Machine connection not open!');
  }
}

function stopPort() {
  clearInterval(queueCounter);
  clearInterval(statusLoop);
  if (jogWindow) {
    jogWindow.setProgressBar(0);
  }
  status.comms.interfaces.activePort = false;
  status.comms.interfaces.activeBaud = false;
  status.comms.connectionStatus = 0;
  status.machine.firmware.type = "";
  status.machine.firmware.version = ""; // get version
  status.machine.firmware.date = "";
  status.machine.firmware.buffer = "";
  gcodeQueue.length = 0;
  sentBuffer.length = 0; // dump bufferSizes
  // port.drain(port.close());

  if (status.comms.interfaces.type == "usb") {
    if (port.isOpen) {
      port.drain(port.close());
    }
  } else if (status.comms.interfaces.type == "telnet") {
    if (port.isOpen) {
      port.destroy();
      port.isOpen = false;
    }
  }
}

// SBL TWEAK (D. Schall): some controllers (e.g. an Inventables X-Controller
// that has been used with Easel) are set to report positions in inches
// (Grbl $13=1). CONTROL's position math assumes status reports are always in
// millimeters, so with such a controller the DRO ends up 25.4x too small in
// inch mode. When $13=1 is detected (see the serial data handler below, which
// watches the $$ settings dumps CONTROL already requests on connect), the
// incoming report values are scaled back to millimeters here so that every
// downstream calculation stays correct.
function scaleReportToMm(values) {
  // Only X/Y/Z (the first three values) are linear axes. A 4th (rotary) axis
  // reports in degrees regardless of $13 and must not be scaled.
  for (var i = 0; i < Math.min(3, values.length); i++) {
    values[i] = (parseFloat(values[i]) * 25.4).toString();
  }
  return values;
}

function parseFeedback(data) {
  //debug_log(data)
  var state = data.substring(1, data.search(/(,|\|)/));
  status.comms.runStatus = state
  if (state == "Alarm") {
    // debug_log("ALARM:  " + data)
    status.comms.connectionStatus = 5;
    switch (status.machine.firmware.type) {
      case 'grbl':
        //var alarmCode = parseInt(data.split(':')[1]);
        debug_log('ALARM: ' + data);
        //status.comms.alarm = alarmCode + ' - ' + grblStrings.alarms(alarmCode)
        break;
    }
    status.comms.connectionStatus = 5;
  } else if (state == "Hold:0") {
    pause();
  }
  if (status.machine.firmware.type == "grbl") {
    // Extract work offset (for Grbl > 1.1 only!)
    var startWCO = data.search(/wco:/i) + 4;
    var wco;
    if (startWCO > 4) {
      wco = data.replace(">", "").substr(startWCO).split(/,|\|/, 4);
    }
    if (Array.isArray(wco) && status.machine.firmware.reportInches) {
      wco = scaleReportToMm(wco);
    }
    if (Array.isArray(wco)) {
      xOffset = parseFloat(wco[0]).toFixed(config.posDecimals);
      yOffset = parseFloat(wco[1]).toFixed(config.posDecimals);
      zOffset = parseFloat(wco[2]).toFixed(config.posDecimals);
      if (status.machine.has4thAxis) {
        aOffset = parseFloat(wco[3]).toFixed(config.posDecimals);
        status.machine.position.offset.x = parseFloat(xOffset);
        status.machine.position.offset.y = parseFloat(yOffset);
        status.machine.position.offset.z = parseFloat(zOffset);
        status.machine.position.offset.a = parseFloat(aOffset);
      } else {
        status.machine.position.offset.x = parseFloat(xOffset);
        status.machine.position.offset.y = parseFloat(yOffset);
        status.machine.position.offset.z = parseFloat(zOffset);
      }
    }
    // Extract wPos (for Grbl > 1.1 only!)
    var startWPos = data.search(/wpos:/i) + 5;
    var wPos;
    if (startWPos > 5) {
      var wPosLen = data.substr(startWPos).search(/>|\|/);
      wPos = data.substr(startWPos, wPosLen).split(/,/);
    }
    var startMPos = data.search(/mpos:/i) + 5;
    var mPos;
    if (startMPos > 5) {
      var mPosLen = data.substr(startMPos).search(/>|\|/);
      mPos = data.substr(startMPos, mPosLen).split(/,/);
    }
    if (status.machine.firmware.reportInches) {
      if (Array.isArray(wPos)) {
        wPos = scaleReportToMm(wPos);
      }
      if (Array.isArray(mPos)) {
        mPos = scaleReportToMm(mPos);
      }
    }
    // If we got a WPOS
    if (Array.isArray(wPos)) {
      // debug_log('wpos')
      if (xPos !== parseFloat(wPos[0]).toFixed(config.posDecimals)) {
        xPos = parseFloat(wPos[0]).toFixed(config.posDecimals);
      }
      if (yPos !== parseFloat(wPos[1]).toFixed(config.posDecimals)) {
        yPos = parseFloat(wPos[1]).toFixed(config.posDecimals);
      }
      if (zPos !== parseFloat(wPos[2]).toFixed(config.posDecimals)) {
        zPos = parseFloat(wPos[2]).toFixed(config.posDecimals);
      }
      if (wPos.length > 3) {
        if (aPos !== parseFloat(wPos[3]).toFixed(config.posDecimals)) {
          aPos = parseFloat(wPos[3]).toFixed(config.posDecimals);
          status.machine.has4thAxis = true;
        }
      } else {
        status.machine.has4thAxis = false;
      }
      if (status.machine.has4thAxis) {
        status.machine.position.work.x = parseFloat(xPos);
        status.machine.position.work.y = parseFloat(yPos);
        status.machine.position.work.z = parseFloat(zPos);
        status.machine.position.work.a = parseFloat(aPos);
      } else {
        status.machine.position.work.x = parseFloat(xPos);
        status.machine.position.work.y = parseFloat(yPos);
        status.machine.position.work.z = parseFloat(zPos);
      }
      // end is WPOS
    } else if (Array.isArray(mPos)) {
      // debug_log('mpos', mPos)
      if (xPos !== parseFloat(mPos[0]).toFixed(config.posDecimals)) {
        xPos = parseFloat(mPos[0]).toFixed(config.posDecimals);
      }
      if (yPos !== parseFloat(mPos[1]).toFixed(config.posDecimals)) {
        yPos = parseFloat(mPos[1]).toFixed(config.posDecimals);
      }
      if (zPos !== parseFloat(mPos[2]).toFixed(config.posDecimals)) {
        zPos = parseFloat(mPos[2]).toFixed(config.posDecimals);
      }
      if (mPos.length > 3) {
        if (aPos !== parseFloat(mPos[3]).toFixed(config.posDecimals)) {
          aPos = parseFloat(mPos[3]).toFixed(config.posDecimals);
          status.machine.has4thAxis = true;
        }
      } else {
        status.machine.has4thAxis = false;
      }
      if (status.machine.has4thAxis) {
        status.machine.position.work.x = parseFloat(parseFloat(xPos - status.machine.position.offset.x).toFixed(config.posDecimals));
        status.machine.position.work.y = parseFloat(parseFloat(yPos - status.machine.position.offset.y).toFixed(config.posDecimals));
        status.machine.position.work.z = parseFloat(parseFloat(zPos - status.machine.position.offset.z).toFixed(config.posDecimals));
        status.machine.position.work.a = parseFloat(parseFloat(aPos - status.machine.position.offset.a).toFixed(config.posDecimals));
      } else {
        status.machine.position.work.x = parseFloat(parseFloat(xPos - status.machine.position.offset.x).toFixed(config.posDecimals));
        status.machine.position.work.y = parseFloat(parseFloat(yPos - status.machine.position.offset.y).toFixed(config.posDecimals));
        status.machine.position.work.z = parseFloat(parseFloat(zPos - status.machine.position.offset.z).toFixed(config.posDecimals));
      }
      // end if MPOS
    }

  }
  // Extract override values (for Grbl > v1.1 only!)
  var startOv = data.search(/ov:/i) + 3;
  if (startOv > 3) {
    var ov = data.replace(">", "").substr(startOv).split(/,|\|/, 3);
    if (Array.isArray(ov)) {
      if (ov[0]) {
        status.machine.overrides.feedOverride = parseInt(ov[0]);
      }
      if (ov[1]) {
        status.machine.overrides.rapidOverride = parseInt(ov[1]);
      }
      if (ov[2]) {
        status.machine.overrides.spindleOverride = parseInt(ov[2]);
      }
    }
  }
  // Extract realtime Feed and Spindle (for Grbl > v1.1 only!)
  var startFS = data.search(/\|FS:/i) + 4;
  if (startFS > 4) {
    var fs = data.replace(">", "").substr(startFS).split(/,|\|/);
    if (Array.isArray(fs)) {
      if (fs[0]) {
        status.machine.overrides.realFeed = parseInt(fs[0]);
        if (status.machine.firmware.reportInches) {
          // $13=1 also reports feed in in/min; CONTROL stores it as mm/min
          status.machine.overrides.realFeed = Math.round(status.machine.overrides.realFeed * 25.4);
        }
      }
      if (fs[1]) {
        status.machine.overrides.realSpindle = parseInt(fs[1]);
      }
    }
  }

  // extras realtime feed (if variable spindle is disabled)
  var startF = data.search(/\|F:/i) + 3;
  if (startF > 3) {
    var f = data.replace(">", "").substr(startF).split(/,|\|/);
    console.log(JSON.stringify(f, null, 4))
    if (Array.isArray(f)) {
      if (f[0]) {
        status.machine.overrides.realFeed = parseInt(f[0]);
        if (status.machine.firmware.reportInches) {
          status.machine.overrides.realFeed = Math.round(status.machine.overrides.realFeed * 25.4);
        }
      }
    }
  }

  // Extract Pin Data
  var startPin = data.search(/Pn:/i) + 3;
  if (startPin > 3) {
    var pinsdata = data.replace(">", "").replace("\r", "").substr(startPin).split(/,|\|/, 1);
    var pins = pinsdata[0].split('')
    status.machine.inputs = pins;
    if (!_.isEqual(pins, oldpinslist)) {
      if (pins.includes('H') && !pins.includes('D')) {
        // pause
        pause();
        var output = {
          'command': '[external from hardware]',
          'response': "SBL Mission Control received a FEEDHOLD notification from Grbl: This could be due to someone pressing the HOLD button (if connected)",
          'type': 'info'
        }
        io.sockets.emit('data', output);
      } // end if HOLD

      if (pins.includes('D')) {
        // pause
        pause();
      }

      if (pins.includes('R')) {
        // abort
        stop(true);
        var output = {
          'command': '[external from hardware]',
          'response': "SBL Mission Control received a RESET/ABORT notification from Grbl: This could be due to someone pressing the RESET/ABORT button (if connected)",
          'type': 'info'
        }
        io.sockets.emit('data', output);
      } // end if ABORT

      if (pins.includes('S')) {
        // abort
        unpause();
        var output = {
          'command': '[external from hardware]',
          'response': "SBL Mission Control received a CYCLESTART/RESUME notification from Grbl: This could be due to someone pressing the CYCLESTART/RESUME button (if connected)",
          'type': 'info'
        }
        io.sockets.emit('data', output);
      } // end if RESUME/START
    }
  } else {
    status.machine.inputs = [];
  }
  oldpinslist = pins;
  // Extract Buffer Data
  var startBuf = data.search(/Bf:/i) + 3;
  if (startBuf > 3) {
    var buffer = data.replace(">", "").replace("\r", "").substr(startBuf).split(/,|\|/, 2);
    // debug_log("BUF: " + JSON.stringify(buffer, null, 2));
    status.machine.firmware.buffer = buffer;
  } else {
    status.machine.firmware.buffer = [];
  }
  // end statusreport
}

function gotModals(data) {
  // as per https://github.com/gnea/grbl/wiki/Grbl-v1.1-Commands#g---view-gcode-parser-state
  // The shown g-code are the current modal states of Grbl's g-code parser.
  // This may not correlate to what is executing since there are usually
  // several motions queued in the planner buffer.
  // [GC:G0 G54 G17 G21 G90 G94 M5 M9 T0 F0.0 S0]

  // defaults

  data = data.split(/:|\[|\]/)[2].split(" ")

  for (i = 0; i < data.length; i++) {
    // if (data[i] == "G0") {
    //   status.machine.modals.motionmode = "G0";
    // }
    // if (data[i] == "G1") {
    //   status.machine.modals.motionmode = "G1";
    // }
    // if (data[i] == "G2") {
    //   status.machine.modals.motionmode = "G2";
    // }
    // if (data[i] == "G3") {
    //   status.machine.modals.motionmode = "G3";
    // }
    // if (data[i] == "G38.2") {
    //   status.machine.modals.motionmode = "G38.2";
    // }
    // if (data[i] == "G38.3") {
    //   status.machine.modals.motionmode = "G38.3";
    // }
    // if (data[i] == "G38.4") {
    //   status.machine.modals.motionmode = "G38.4";
    // }
    // if (data[i] == "G38.5") {
    //   status.machine.modals.motionmode = "G38.5";
    // }
    // if (data[i] == "G80") {
    //   status.machine.modals.motionmode = "G80";
    // }

    //   status.machine.modals.coordinatesys = "G54"; // G54, G55, G56, G57, G58, G59
    if (data[i] == "G54") {
      status.machine.modals.coordinatesys = "G54";
    }
    if (data[i] == "G55") {
      status.machine.modals.coordinatesys = "G55";
    }
    if (data[i] == "G56") {
      status.machine.modals.coordinatesys = "G56";
    }
    if (data[i] == "G57") {
      status.machine.modals.coordinatesys = "G57";
    }
    if (data[i] == "G58") {
      status.machine.modals.coordinatesys = "G58";
    }
    if (data[i] == "G59") {
      status.machine.modals.coordinatesys = "G59";
    }

    //   status.machine.modals.plane = "G17"; // G17, G18, G19
    if (data[i] == "G17") {
      status.machine.modals.plane = "G17";
    }
    if (data[i] == "G18") {
      status.machine.modals.plane = "G18";
    }
    if (data[i] == "G19") {
      status.machine.modals.plane = "G19";
    }

    //   status.machine.modals.distancemode = "G90"; // G90, G91
    if (data[i] == "G90") {
      status.machine.modals.distancemode = "G90";
    }
    if (data[i] == "G91") {
      status.machine.modals.distancemode = "G91";
    }

    //   status.machine.modals.arcdistmode = "G91.1"; // G91.1
    if (data[i] == "G91.1") {
      status.machine.modals.arcdistmode = "G91.1";
    }

    //   status.machine.modals.feedratemode = "G94"; // G93, G94
    if (data[i] == "G93") {
      status.machine.modals.feedratemode = "G93";
    }
    if (data[i] == "G94") {
      status.machine.modals.feedratemode = "G94";
    }

    //   status.machine.modals.unitsmode = "G21"; // G20, G21
    if (data[i] == "G20") {
      status.machine.modals.unitsmode = "G20";
    }
    if (data[i] == "G21") {
      status.machine.modals.unitsmode = "G21";
    }

    //   status.machine.modals.radiuscomp = "G40"; // G40
    if (data[i] == "G40") {
      status.machine.modals.radiuscomp = "G40";
    }

    //   status.machine.modals.tlomode = "G49"; // G43.1, G49
    if (data[i] == "G49") {
      status.machine.modals.tlomode = "G49";
    }
    if (data[i] == "G43.1") {
      status.machine.modals.tlomode = "G43.1";
    }

    //   status.machine.modals.programmode = "M0"; // M0, M1, M2, M30
    // if (data[i] == "M0") {
    //   status.machine.modals.programmode = "M0";
    // }
    // if (data[i] == "M1") {
    //   status.machine.modals.programmode = "M1";
    // }
    // if (data[i] == "M2") {
    //   status.machine.modals.programmode = "M2";
    // }
    // if (data[i] == "M30") {
    //   status.machine.modals.programmode = "M30";
    // }

    //   status.machine.modals.spindlestate = "M5"; // M3, M4, M5
    if (data[i] == "M3") {
      status.machine.modals.spindlestate = "M3";
    }
    if (data[i] == "M4") {
      status.machine.modals.spindlestate = "M4";
    }
    if (data[i] == "M5") {
      status.machine.modals.spindlestate = "M5";
    }

    //   status.machine.modals.coolantstate = "M9"; // M7, M8, M9
    if (data[i] == "M7") {
      status.machine.modals.coolantstate = "M7";
    }
    if (data[i] == "M8") {
      status.machine.modals.coolantstate = "M8";
    }
    if (data[i] == "M9") {
      status.machine.modals.coolantstate = "M9";
    }

    // //   status.machine.modals.tool = "0",
    // if (data[i].indexOf("T") === 0) {
    //   status.machine.modals.tool = parseFloat(data[i].substr(1))
    // }
    //
    // //   status.machine.modals.spindle = "0"
    // if (data[i].indexOf("S") === 0) {
    //   status.machine.modals.spindle = parseFloat(data[i].substr(1))
    // }
    //
    // //   status.machine.modals.feedrate = "0"
    // if (data[i].indexOf("F") === 0) {
    //   status.machine.modals.feedrate = parseFloat(data[i].substr(1))
    // }
  }
} // end gotModals

function laserTest(data) {
  if (status.comms.connectionStatus > 0) {
    data = data.split(',');
    var power = parseFloat(data[0]);
    var duration = parseInt(data[1]);
    var maxS = parseFloat(data[2]);
    if (power > 0) {
      if (!laserTestOn) {
        // laserTest is off
        // debug_log('laserTest: ' + 'Power ' + power + ', Duration ' + duration + ', maxS ' + maxS);
        if (duration >= 0) {
          switch (status.machine.firmware.type) {
            case 'grbl':
              addQToEnd('G1F1');
              addQToEnd('M3S' + parseInt(power * maxS / 100));
              laserTestOn = true;
              io.sockets.emit('laserTest', power);
              if (duration > 0) {
                addQToEnd('G4 P' + duration / 1000);
                addQToEnd('M5S0');
                laserTestOn = false;
              }
              send1Q();
              break;
          }
        }
      } else {
        // debug_log('laserTest: ' + 'Power off');
        switch (status.machine.firmware.type) {
          case 'grbl':
            addQToEnd('M5S0');
            send1Q();
            break;
        }
        laserTestOn = false;
        io.sockets.emit('laserTest', 0);
      }
    }
  } else {
    debug_log('ERROR: Machine connection not open!');
  }
}

// queue
function BufferSpace(firmware) {
  var total = 0;
  var len = sentBuffer.length;
  for (var i = 0; i < len; i++) {
    total += sentBuffer[i].length;
  }
  if (firmware == "grbl") {
    if (status.machine.firmware.rxBufferSize > 0) {
      return (status.machine.firmware.rxBufferSize - 1) - total;
    } else {
      if (status.machine.firmware.platform == "grblHAL") {
        return GRBLHAL_RX_BUFFER_SIZE - total;
      } else {
        return GRBL_RX_BUFFER_SIZE - total;
      }
    }

  }
}


// --- Line-Number Domains + Job-End Decision (index-v23, v3.0, Dec 11 2026) BEGIN ---
// Two Dec 11 2026 defect fixes live here:
//  (1) ALARM STOPS BANKED AS "FINISHED": after an alarm, Clear Alarm
//      unlocked the controller and the rest of the queue drained
//      through Grbl errors until it was empty — and queue exhaustion
//      was treated as completion, so the job was logged 'finished',
//      its resume bank was CLEARED, and the UI announced
//      [JOB COMPLETE]. resumeAlarmStopPending is set when an ALARM
//      arrives while a job bank is active (and by Clear Alarm method
//      2); resumeJobEndDecision is the single place the end of a job
//      is classified.
//  (3) LINE-NUMBER DOMAINS: a bank's executed/total counts lines of
//      whatever queue was captured. For a fresh job that queue is the
//      original file's lines ('file' domain); for a resumed job it is
//      the restart plan's queue ('queue' domain) — on Dec 11 the
//      dialog showed a queue-domain count (71,481 of 387,003) beside
//      an original-file line (174,045) with nothing saying which was
//      which. Banks now carry lineDomain + originFileName +
//      originLineOffset (original line ~ queue line + offset; the
//      offset is approximate because queue building inserts $G lines
//      after modal commands), and the frontend labels them.
var resumeAlarmStopPending = false;

function resumeJobEndDecision(alarmPending, queueLength) {
  if (!(queueLength > 1)) {
    return 'failed-empty';
  }
  return alarmPending ? 'interrupted' : 'finished';
}

function resumeOriginalLineFor(queueLine, originLineOffset) {
  if (typeof queueLine !== 'number' || !isFinite(queueLine) || typeof originLineOffset !== 'number' || !isFinite(originLineOffset)) {
    return null;
  }
  return queueLine + originLineOffset;
}
// --- Line-Number Domains + Job-End Decision (index-v23, v3.0, Dec 11 2026) END ---

function send1Q() {
  // console.time('send1Q');
  var gcode;
  var gcodeLen = 0;
  var spaceLeft = 0;
  if (status.comms.connectionStatus > 0) {
    switch (status.machine.firmware.type) {
      case 'grbl':
        if ((gcodeQueue.length - queuePointer) > 0 && !status.comms.blocked && !status.comms.paused) {
          spaceLeft = BufferSpace('grbl');

          // Do we have enough space in the buffer?
          if (gcodeQueue[queuePointer].length < spaceLeft) {
            gcode = gcodeQueue[queuePointer];
            queuePointer++;
            sentBuffer.push(gcode);
            machineSend(gcode + '\n', false);
            // debug_log('Sent: ' + gcode + ' Q: ' + (gcodeQueue.length - queuePointer) + ' Bspace: ' + (spaceLeft - gcode.length - 1));
          } else {
            status.comms.blocked = true;
          }
        }
        break;
    }
    if (queuePointer >= gcodeQueue.length) {
      // SBL v3.0 (Dec 11 2026): the end of a job is classified in ONE
      // place — resumeJobEndDecision. An alarm-stopped job whose queue
      // drained after the unlock is INTERRUPTED: banked, resumable,
      // and never announced or logged as finished.
      var endDecision = resumeJobEndDecision(resumeAlarmStopPending, gcodeQueue.length);
      resumeAlarmStopPending = false;
      if (endDecision === 'interrupted') {
        var totalElapsedMs = resumeJobMeta ? resumeElapsedTotalMs(resumeJobMeta, new Date().getTime()) : null;
        var data = {
          completed: false,
          failed: true,
          interrupted: true,
          jobCompletedMsg: jobCompletedMsg,
          jobStartTime: jobStartTime,
          jobEndTime: new Date().getTime(),
          totalElapsedMs: totalElapsedMs
        }
        io.sockets.emit('jobComplete', data);
        if (resumeJobMeta) {
          resumeJobLog('interrupted', {
            fileName: resumeJobMeta.fileName,
            fileKey: resumeJobMeta.fileKey,
            fileSize: resumeJobMeta.fileSize,
            total: resumeJobMeta.total,
            executed: (typeof resumeJobMeta.maxExecuted === 'number') ? resumeJobMeta.maxExecuted : resumeExecutedPointer(),
            elapsedMs: totalElapsedMs
          });
        }
        projectsNoteStepOutcome('stopped', totalElapsedMs);
        resumeWriteState(true); // bank the stop — do NOT clear: this job is resumable
        jobGuardNoteEnd(); // Duplicate-Job Guard (index-v19): job ended - the same file may be run again
      } else if (endDecision === 'finished') {
        var totalElapsedMs = resumeJobMeta ? resumeElapsedTotalMs(resumeJobMeta, new Date().getTime()) : null;
        // SBL (v3.6.0): the finished job's electric cost
        // -- its run time at the Shop Overhead rates --
        // rides the completion and lands in the job log
        // entry: the job record carries its cost.
        // SBL v3.6.2: price ONLY from a real job clock. The
        // v3.6.0 fallback (now - jobStartTime) exploded on
        // non-job queue drains: with no resume meta the
        // total is null and jobStartTime is false, so the
        // subtraction yielded the full epoch in ms --
        // ~499,300 hours -- and the console printed a
        // $317,029.93 electric cost (Dennis, Dec 17 2026).
        // No real clock, no cost: the completion and the
        // job log simply carry none.
        var sblJobMs = null;
        if (typeof totalElapsedMs === 'number' && totalElapsedMs > 0) {
          sblJobMs = totalElapsedMs;
        } else if (typeof jobStartTime === 'number' && jobStartTime > 0) {
          sblJobMs = new Date().getTime() - jobStartTime;
        }
        var sblJobCost = (sblJobMs !== null && sblJobMs > 0) ? sblOverheadCostFor(sblJobMs, sblOverheadRates()) : null;
        var data = {
          completed: true,
          failed: false,
          jobCompletedMsg: jobCompletedMsg,
          jobStartTime: jobStartTime,
          jobEndTime: new Date().getTime(),
          totalElapsedMs: totalElapsedMs,
          electricCost: sblJobCost
        }
        io.sockets.emit('jobComplete', data);
        if (resumeJobMeta) {
          resumeJobLog('finished', {
            fileName: resumeJobMeta.fileName,
            fileKey: resumeJobMeta.fileKey,
            fileSize: resumeJobMeta.fileSize,
            total: resumeJobMeta.total,
            executed: resumeJobMeta.total,
            elapsedMs: totalElapsedMs,
            electricCostUsd: sblJobCost ? sblJobCost.usd : null
          });
        }
        projectsNoteStepOutcome('finished', totalElapsedMs);
        resumeCaptureClear(); // E-Stop Job Resume: job finished — nothing left to resume
        jobGuardNoteEnd(); // Duplicate-Job Guard (index-v19): job done - the same file may be run again as a fresh job
      } else {
        var data = {
          completed: true,
          failed: true,
          jobCompletedMsg: jobCompletedMsg,
          jobStartTime: jobStartTime,
          jobEndTime: new Date().getTime()
        }
        io.sockets.emit('jobComplete', data);
      }
      status.comms.connectionStatus = 2; // finished
      clearInterval(queueCounter);
      if (jogWindow) {
        jogWindow.setProgressBar(0);
      }
      gcodeQueue.length = 0; // Dump the Queye
      queuePointer = 0;
      status.comms.connectionStatus = 2; // finished
      jobCompletedMsg = ""
      jobStartTime = false;
    }
  } else {
    debug_log('Not Connected')
  }
  // console.timeEnd('send1Q');
}

var modalCommands = ['G54', 'G55', 'G56', 'G57', 'G58', 'G59', 'G17', 'G18', 'G19', 'G90', 'G91', 'G91.1', 'G93', 'G94', 'G20', 'G21', 'G40', 'G43.1', 'G49', 'M0', 'M1', 'M2', 'M30', 'M3', 'M4', 'M5', 'M7', 'M8', 'M9']
var modalCommandsRegExp = new RegExp(modalCommands.join("|"));

function addQToEnd(gcode) {
  // debug_log('added ' + gcode)
  gcodeQueue.push(gcode);
  // if (gcode.indexOf("G54") != -1 || gcode.indexOf("G55") != -1 || gcode.indexOf("G56") != -1 || gcode.indexOf("G57") != -1 || gcode.indexOf("G58") != -1 || gcode.indexOf("G59") != -1) {
  //   gcodeQueue.push("$G");
  // }
  var testGcode = gcode.toUpperCase()
  if (testGcode.indexOf("$H") != -1) {
    status.machine.modals.homedRecently = true;
  }
  if (testGcode == "$CD") {
    fluidncConfig = ""; // empty string
  }
  if (!gcode.startsWith("$J=") && modalCommandsRegExp.test(testGcode)) {
    gcodeQueue.push("$G");
  }
  if (gcode.match(/T([\d.]+)/i)) {
    gcodeQueue.push("$G");
  }


}

function addQToStart(gcode) {
  gcodeQueue.unshift(gcode);
}

function addQRealtime(gcode) {
  // realtime command skip the send1Q as it doesnt respond with an ok
  machineSend(gcode, true);
}

function showJogWindow() {
  if (jogWindow === null) {
    createJogWindow();
  }
  jogWindow.show()
  jogWindow.setAlwaysOnTop(true);
  jogWindow.focus();
  jogWindow.setAlwaysOnTop(false);
}

// Electron
function isElectron() {
  if (typeof window !== 'undefined' && window.process && window.process.type === 'renderer') {
    return true;
  }
  if (typeof process !== 'undefined' && process.versions && !!process.versions.electron) {
    return true;
  }
  return false;
}

if (isElectron()) {
  const gotTheLock = electronApp.requestSingleInstanceLock()
  var lauchGUI = true;
  if (!gotTheLock) {
    debug_log("Already running! Check the System Tray")
    electronApp.exit(0);
    electronApp.quit();
  } else {
    electronApp.on('second-instance', (event, commandLine, workingDirectory) => {
      //Someone tried to run a second instance, we should focus our window.
      // debug_log('SingleInstance')

      function checkFileType(fileName) {
        var fileNameLC = fileName.toLowerCase();
        if (fileNameLC.endsWith('.obc') || fileName.endsWith('.gcode') || fileName.endsWith('.gc') || fileName.endsWith('.tap') || fileName.endsWith('.nc') || fileName.endsWith('.cnc')) {
          return fileName;
        }
      }

      debug_log(commandLine)
      lauchGUI = true;

      var openFilePath = commandLine.find(checkFileType);
      if (openFilePath !== "") {
        readFile(openFilePath);
        if (openFilePath !== undefined) {
          if (openFilePath.endsWith('.obc')) {
            lauchGUI = false;
          } else {
            lauchGUI = true;
          }
        }
      }

      if (lauchGUI) {
        showJogWindow()
      }
    })
    // Create myWindow, load the rest of the app, etc...
    electronApp.on('ready', () => {
      // SBL (index-v14): show the GUI on every platform at launch.
      // Upstream sat in the tray on Windows ("Don't show window - sit
      // in Tray"), which Dennis experienced as "starts minimized"; a
      // v10-era fix for this was clobbered by later version builds.
      showJogWindow()
    })
  }

  if (electronApp) {
    // Module to create native browser window.

    function createApp() {
      createTrayIcon();
      if (process.platform == 'darwin') {
        debug_log("Creating MacOS Menu");
        createMenu();
        status.driver.operatingsystem = 'macos';
      }
      if (process.platform == 'win32' && process.argv.length >= 2) {
        var openFilePath = process.argv[1];
        if (openFilePath !== "") {
          debug_log("path" + openFilePath);
          readFile(openFilePath);
        }
        status.driver.operatingsystem = 'windows';
      }

      if (process.platform == 'darwin' || uploadedgcode.length > 1) {
        showJogWindow()
      }

      // SBL In-Program Updater (index-v32, v3.2.0, Dec 13 2026):
      // one quiet check shortly after launch. If a newer release
      // is published, the updater window opens and the download
      // is watched there; if there is nothing new, nothing shows.
      if (sblUpdater) {
        setTimeout(function() {
          try {
            sblUpdater.autoCheck();
          } catch (sblUpdAutoErr) {
            debug_log('[Updater] auto-check failed to start: ' + sblUpdAutoErr.message);
          }
        }, 12000);
      }

    }

    function createMenu() {

      var template = [{
        label: "Application",
        submenu: [{
          label: "Quit",
          accelerator: "Command+Q",
          click: function() {
            if (appIcon) {
              appIcon.destroy();
            }
            electronApp.exit(0);
          }
        }]
      }, {
        label: "Edit",
        submenu: [{
            label: "Cut",
            accelerator: "CmdOrCtrl+X",
            selector: "cut:"
          },
          {
            label: "Copy",
            accelerator: "CmdOrCtrl+C",
            selector: "copy:"
          },
          {
            label: "Paste",
            accelerator: "CmdOrCtrl+V",
            selector: "paste:"
          },
          {
            label: "Select All",
            accelerator: "CmdOrCtrl+A",
            selector: "selectAll:"
          }
        ]
      }, {
        label: "View",
        submenu: [{
            label: "Reload",
            accelerator: "F5",
            click: (item, focusedWindow) => {
              if (focusedWindow) {
                // on reload, start fresh and close any old
                // open secondary windows
                if (focusedWindow.id === 1) {
                  BrowserWindow.getAllWindows().forEach(win => {
                    if (win.id > 1) win.close();
                  });
                }
                focusedWindow.reload();
              }
            }
          },
          {
            label: "Toggle Dev Tools",
            accelerator: "F12",
            click: () => {
              jogWindow.webContents.toggleDevTools();
            }
          }
        ]
      }];

      Menu.setApplicationMenu(Menu.buildFromTemplate(template));
    }

    function createTrayIcon() {
      if (process.platform !== 'darwin') {
        appIcon = new Tray(
          nativeImage.createFromPath(iconPath)
        )
        const contextMenu = Menu.buildFromTemplate([{
          label: 'Open User Interface (GUI)',
          click() {
            // debug_log("Clicked Systray")
            showJogWindow()
          }
        }, {
          label: 'Quit SBL Mission Control (Disables all integration until started again)',
          click() {
            if (appIcon) {
              appIcon.destroy();
            }
            electronApp.exit(0);
          }
        }])
        if (appIcon) {
          appIcon.on('click', function() {
            // debug_log("Clicked Systray")
            showJogWindow()
          })
        }

        if (appIcon) {
          appIcon.on('balloon-click', function() {
            // debug_log("Clicked Systray")
            showJogWindow()
          })
        }

        // Call this again for Linux because we modified the context menu
        if (appIcon) {
          appIcon.setContextMenu(contextMenu)
        }

        // SBL (index-v31, v3.1.18, Dec 13 2026): NO startup
        // balloon. The tray balloon this spot used to fire
        // ("SBL Control Started") is rendered by Windows as
        // its own little box in the bottom-right corner of
        // the screen, headed with the app name the OS has
        // registered for the "openbuilds.control"
        // AppUserModelId -- "OpenBuilds CONTROL". Dennis,
        // watching the program start (~12:33 EST): a little
        // box shows in the right hand corner headed
        // "OpenBuilds CONTROL", and it goes away when the
        // splash goes away. His order: that header is GONE.
        // A toast header cannot be blanked from the app --
        // the only way to remove it is not to show the box,
        // so the balloon is not fired. The tray icon, its
        // context menu and its click handlers are unchanged;
        // the balloon-click handler above simply never
        // fires now.
      } else {
        const dockMenu = Menu.buildFromTemplate([{
          label: 'Quit SBL Mission Control (Disables all integration until started again)',
          click() {
            // appIcon.destroy();
            electronApp.exit(0);
          }
        }])
        electronApp.dock.setMenu(dockMenu)
      };

    }

    function createJogWindow() {
      // Create the browser window.
      jogWindow = new BrowserWindow({
        // 1366 * 768 == minimum to cater for
        width: 1000,
        minWidth: 1000,
        height: 850,
        minHeight: 850,
        fullscreen: false,
        center: true,
        resizable: true,
        maximizable: true,
        title: "SBL Mission Control ",
        frame: false,
        autoHideMenuBar: true,
        //icon: '/app/favicon.png',
        // v3.1.1 (Dennis, Dec 12 2026): the window icon is the SBL
        // logo. app/favicon.png never existed in the deployed app,
        // so the image came back empty and the taskbar fell back to
        // the executable's OpenBuilds icon whenever the program was
        // minimized -- the exact complaint this fixes.
        icon: nativeImage.createFromPath(
          path.join(__dirname, "/app/img/sbl-logo.jpg")
        ),
        webgl: true,
        experimentalFeatures: true,
        experimentalCanvasFeatures: true,
        offscreen: true,
        backgroundColor: "#fff",
        webPreferences: {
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

      jogWindow.setOverlayIcon(nativeImage.createFromPath(iconPath), 'Icon');
      var ipaddr = ip.address();
      // jogWindow.loadURL(`//` + ipaddr + `:3000/`)
      jogWindow.loadURL(`http://localhost:${config.webPort}/`);
      //jogWindow.webContents.openDevTools()

      jogWindow.on('close', function(event) {
        // SBL (v3.1.12, Dec 12 2026): a window close QUITS
        // (Dennis, 20:50 EST -- see the minimisetotray note
        // above). Stock CONTROL intercepted the close and
        // hid the window to the system tray, so the program
        // looked closed while it kept running -- the
        // recurring "pretty sure I closed it" uncertainty
        // on deploy nights. Now the close is held
        // (preventDefault) and the ordinary quit runs
        // instead: before-quit sets forceQuit, this window
        // then closes for real, and will-quit destroys the
        // tray icon as the process exits. The tray itself
        // is unchanged while the app runs -- its Open GUI /
        // Quit menu work exactly as before.
        if (!forceQuit) {
          event.preventDefault();
          electronApp.quit();
        }
      });

      // Emitted when the window is closed.
      jogWindow.on('closed', function() {
        // Dereference the window object, usually you would store windows
        // in an array if your app supports multi windows, this is the time
        // when you should delete the corresponding element.
        jogWindow = null;
      });
      // SBL v3.1 (Dennis, Dec 12 2026): minimizing the main window
      // pops the Mini DRO up automatically, so position and job
      // progress stay visible in a corner while the big window is out
      // of the way. Restoring the main window leaves the Mini DRO
      // exactly as it is.
      jogWindow.on('minimize', function() {
        showMiniDroWindow();
      });

      jogWindow.once('ready-to-show', () => {
        showJogWindow()
        // SBL (index-v14): Dennis runs the app maximized.
        jogWindow.maximize()
      })
    }

    // This method will be called when Electron has finished
    // initialization and is ready to create browser windows.
    // Some APIs can only be used after this event occurs.
    electronApp.on('ready', createApp);

    electronApp.on('before-quit', function() {
      forceQuit = true;
    })

    electronApp.on('will-quit', function(event) {
      // On OS X it is common for applications and their menu bar
      // to stay active until the user quits explicitly with Cmd + Q
      // We don't take that route, we close it completely
      if (appIcon) {
        appIcon.destroy();
      }
      electronApp.exit(0);
    });

    // Quit when all windows are closed.
    electronApp.on('window-all-closed', function() {
      // On OS X it is common for applications and their menu bar
      // to stay active until the user quits explicitly with Cmd + Q
      if (appIcon) {
        appIcon.destroy();
      }
      electronApp.exit(0);
    });

    electronApp.on('activate', function() {
      // On OS X it's common to re-create a window in the app when the
      // dock icon is clicked and there are no other windows open.
      if (mainWindow === null) {
        createApp();
      }
    });

    // Autostart on Login
    if (process.platform == 'win32') {
      electronApp.setLoginItemSettings({
        openAtLogin: true,
        args: []
      })
    }
  }
} else { // if its not running under Electron, lets get Chrome up.
  var isPi = require('detect-rpi');
  if (isPi()) {
    DEBUG = true;
    debug_log('Running on Raspberry Pi!');
    status.driver.operatingsystem = 'rpi'
    startChrome();
  } else {
    debug_log("Running under NodeJS...");
  }
}


function stop(data) {
  //data = { stop: false, jog: false, abort: true}
  if (status.comms.connectionStatus > 0) {
    resumeCaptureFinal(); // E-Stop Job Resume: bank the executed line count before the queue is dumped
    status.comms.paused = true;
    debug_log('STOP');
    switch (status.machine.firmware.type) {
      case 'grbl':

        if (data.jog) {
          addQRealtime(String.fromCharCode(0x85)); // canceljog
          debug_log('Sent: 0x85 Jog Cancel');
          debug_log(queuePointer, gcodeQueue)
        }

        if (!data.abort && !data.jog) { // pause motion first.
          addQRealtime('!'); // hold
          debug_log('Sent: !');
        }

        if (status.machine.firmware.version === '1.1d') {
          addQRealtime(String.fromCharCode(0x9E)); // Stop Spindle/Laser
          debug_log('Sent: Code(0x9E)');
        }

        debug_log('Cleaning Queue');
        if (!data.jog) {
          setTimeout(function() {
            addQRealtime(String.fromCharCode(0x18)); // ctrl-x
            debug_log('Sent: Code(0x18)');
          }, 200);
        }
        status.comms.connectionStatus = 2;
        break;
    }
    clearInterval(queueCounter);
    if (jogWindow) {
      jogWindow.setProgressBar(0);
    }
    status.comms.queue = 0
    queuePointer = 0;
    gcodeQueue.length = 0; // Dump the queue
    sentBuffer.length = 0; // Dump the queue
    // sentBuffer.length = 0; // Dump bufferSizes
    laserTestOn = false;
    status.comms.blocked = false;
    status.comms.paused = false;
    sblPauseRetract.phase = ""; // SBL v3.6.0: a stopped job forgets its pause retract
    sblPauseRetract.z = null;
    status.comms.runStatus = 'Stopped';
    status.comms.alarm = "";
  } else {
    debug_log('ERROR: Machine connection not open!');
  }
}

function pause() {
  if (status.comms.connectionStatus == 3) {
    status.comms.paused = true;
    debug_log('PAUSE');
    switch (status.machine.firmware.type) {
      case 'grbl':
        addQRealtime('!'); // Send hold command
        debug_log('Sent: !');
        if (status.machine.firmware.version === '1.1d') {
          addQRealtime(String.fromCharCode(0x9E)); // Stop Spindle/Laser
          debug_log('Sent: Code(0x9E)');
        }
        break;
    }
    status.comms.runStatus = 'Paused';
    status.comms.connectionStatus = 4;
    // SBL (v3.6.0): arm the pause retract -- once the
    // hold settles, the tick lifts Z clear and records
    // the paused depth for the resume.
    if (status.machine.firmware.type === 'grbl') {
      sblPauseRetract.phase = "holding";
      sblPauseRetract.z = null;
      sblPauseRetract.since = Date.now();
      sblPauseRetract.failed = false;
    }
  } else {
    debug_log('ERROR: Machine connection not open!');
  }
}

function unpause() {
  // SBL (v3.6.0): with a pause retract outstanding, the
  // resume first returns Z to the exact paused depth --
  // the tick completes the resume through sblUnpauseGo
  // once the depth is confirmed, and refuses out loud
  // if it cannot be. A pause the retract never armed
  // resumes exactly as it always has.
  if (sblPauseRetract.phase === "retracted" && typeof sblPauseRetract.z === "number") {
    sblPauseRetract.phase = "returning";
    sblPauseRetract.since = Date.now();
    sblPauseRetractJog("$J=G90 G21 Z" + sblPauseRetract.z.toFixed(3) + " F" + SBL_PAUSE_RETRACT_FEED);
    debug_log("Pause retract: returning Z to the paused depth " + sblPauseRetract.z + " before resuming");
    return;
  }
  if (sblPauseRetract.phase === "returning" || sblPauseRetract.phase === "holding") { return; }
  sblUnpauseGo();
}

function sblUnpauseGo() {
  if (status.comms.connectionStatus > 0) {
    debug_log('UNPAUSE');
    switch (status.machine.firmware.type) {
      case 'grbl':
        addQRealtime('~'); // Send resume command
        debug_log('Sent: ~');
        break;
    }
    status.comms.paused = false;
    status.comms.blocked = false;
    setTimeout(function() {
      send1Q(); // restart queue
    }, 200);
    status.comms.runStatus = 'Resuming';
    status.comms.connectionStatus = 3;
  } else {
    debug_log('ERROR: Machine connection not open!');
  }
}

function isJson(item) {
  item = typeof item !== "string" ?
    JSON.stringify(item) :
    item;

  try {
    item = JSON.parse(item);
  } catch (e) {
    return false;
  }

  if (typeof item === "object" && item !== null) {
    return true;
  }

  return false;
}

function startChrome() {
  if (status.driver.operatingsystem == 'rpi') {
    const {
      spawn
    } = require('child_process');
    const chrome = spawn('chromium-browser', [`-app=http://127.0.0.1:${config.webPort}`]);
    chrome.on('close', (code) => {
      debug_log(`Chromium process exited with code ${code}`);
      process.exit(0);
    });
  } else {
    debug_log('Not a Raspberry Pi. Please use Electron Instead');
  }
}

// Interface Programming


// grab latest firmware.bin for Interface on startup

var file = fs.createWriteStream(path.join(uploadsDir, "firmware.bin"));
https.get("https://raw.githubusercontent.com/OpenBuilds/firmware/main/interface/firmware.bin", function(response) {
  response.pipe(file);
  file.on('finish', function() {
    file.close(function() {

      const options = {
        hostname: 'raw.githubusercontent.com',
        port: 443,
        path: '/OpenBuilds/firmware/main/interface/version.txt',
        method: 'GET'
      }

      const req = https.request(options, res => {
        console.log(`statusCode: ${res.statusCode}`)

        res.on('data', d => {
          status.interface.firmware.availVersion = parseFloat(d.toString())

          var output = {
            'command': 'interface firmware update tool',
            'response': "Downloaded firmware.bin v" + status.interface.firmware.availVersion,
            'type': 'info'
          }
          io.sockets.emit('data', output);
          debug_log(JSON.stringify(output));

        })
      })

      req.on('error', error => {
        var output = {
          'command': 'interface firmware update tool',
          'response': "Unable to download latest firmware.bin",
          'type': 'error'
        }
        io.sockets.emit('data', output);
      })

      req.end()


    });
  });
})



var firmwareImagePath = path.join(uploadsDir, './firmware.bin');
var spawn = require('child_process').spawn;
const multer = require('multer');
const storage = multer.diskStorage({
  destination: function(req, file, cb) {
    cb(null, uploadsDir);
  },
  // By default, multer removes file extensions so let's add them back
  filename: function(req, file, cb) {
    cb(null, file.fieldname + '-' + new Date().toJSON().replace(new RegExp(':', 'g'), '.') + path.extname(file.originalname));
  }
});

function flashBLOX(data) {
  status.comms.connectionStatus = 6;

  var port = data.port;
  var file = data.file;
  var customImg = data.customImg
  var erase = data.erase

  console.log(__dirname, file, data.file)

  if (customImg == true) {
    var firmwarePath = firmwareImagePath
  } else {
    var firmwarePath = path.join(__dirname, file)
  }



  console.log("Flashing BLOX on " + port + " with file: " + file)

  var data = {
    'port': port,
    'string': "[Starting...]"
  }
  io.sockets.emit("progStatus", data);

  //esptool.exe --chip esp32s3 --port "COM9" --baud 921600  --before default_reset --after hard_reset write_flash
  //-e -z --flash_mode dio --flash_freq 80m --flash_size 4MB
  //0x0 "C:\Users\user\AppData\Local\Temp\arduino\sketches\1D51207397083FCB1C259015BEFF27B0/external_leds.ino.bootloader.bin"
  //0x8000 "C:\Users\user\AppData\Local\Temp\arduino\sketches\1D51207397083FCB1C259015BEFF27B0/external_leds.ino.partitions.bin"
  //0xe000 "C:\Users\user\AppData\Local\Arduino15\packages\esp32\hardware\esp32\2.0.5/tools/partitions/boot_app0.bin"
  //0x10000 "C:\Users\user\AppData\Local\Temp\arduino\sketches\1D51207397083FCB1C259015BEFF27B0/external_leds.ino.bin"

  var esptool_opts = [
    '--chip', 'esp32s3',
    '--port', port,
    '--baud', '921600',
    '--before', 'default_reset',
    '--after', 'hard_reset',
    'write_flash',
    '-z',
    '--flash_mode', 'dio',
    '--flash_freq', 'keep',
    '--flash_size', 'keep',
    '0x0', path.join(__dirname, "./blox-bootloader.bin").replace('app.asar', 'app.asar.unpacked'),
    '0x8000', path.join(__dirname, "./blox-partition-table.bin").replace('app.asar', 'app.asar.unpacked'),
    '0x10000', path.resolve(firmwarePath).replace('app.asar', 'app.asar.unpacked')
  ];

  if (erase == true) {
    esptool_opts.push('--erase-all');
  }

  console.log(esptool_opts);

  if (process.platform == 'linux') {
    //path.join(__dirname, "..", "lib", "resources", "vad.onnx"),
    fs.chmodSync(path.join(__dirname, "./esptool-linux").replace('app.asar', 'app.asar.unpacked'), 0o755);
    var child = spawn(path.join(__dirname, "./esptool-linux").replace('app.asar', 'app.asar.unpacked'), esptool_opts);
  } else if (process.platform == 'win32') {
    var child = spawn(path.join(__dirname, "./esptool.exe").replace('app.asar', 'app.asar.unpacked'), esptool_opts);
  } else if (process.platform == 'darwin') {
    fs.chmodSync(path.join(__dirname, "./esptool-mac").replace('app.asar', 'app.asar.unpacked'), 0o755);
    var child = spawn(path.join(__dirname, "./esptool-mac").replace('app.asar', 'app.asar.unpacked'), esptool_opts);
  }




  child.stdout.on('data', function(data) {
    var debugString = data.toString();
    console.log(debugString)
    var data = {
      'port': port,
      'string': debugString
    }
    io.sockets.emit("progStatus", data);
    status.comms.connectionStatus = 6;

  });

  child.stderr.on('data', function(data) {
    var debugString = data.toString();
    console.log(debugString)
    var data = {
      'port': port,
      'string': debugString
    }
    io.sockets.emit("progStatus", data);
    status.comms.connectionStatus = 6;

  });

  child.on('close', (code) => {
    var data = {
      'port': port,
      'string': `[exit:` + code + `]`,
      'code': code
    }
    io.sockets.emit("progStatus", data);
    status.comms.connectionStatus = 0;

  });
}
// end BLOX Programming

function flashInterface(data) {
  status.comms.connectionStatus = 6;

  var port = data.port;
  var file = data.file;
  var erase = data.erase

  console.log("Flashing Interface on " + port + " with file: " + file)
  // var data = {
  //   'port': port,
  //   'string': debugString
  // }
  // io.sockets.emit("progStatus", data);
  //

  //for (let i = 0; i < ports.length; i++) {

  var data = {
    'port': port,
    'string': "[Starting...]"
  }
  io.sockets.emit("progStatus", data);

  var esptool_opts = [
    '--chip', 'esp32',
    '--port', port,
    '--baud', '921600',
    '--before', 'default_reset',
    '--after', 'hard_reset',
    'write_flash',
    '-z',
    '--flash_mode', 'dio',
    '--flash_freq', '80m',
    '--flash_size', 'detect',
    '0xe000', path.join(__dirname, "./boot_app0.bin").replace('app.asar', 'app.asar.unpacked'),
    '0x1000', path.join(__dirname, "./bootloader_qio_80m.bin").replace('app.asar', 'app.asar.unpacked'),
    '0x10000', path.resolve(firmwareImagePath).replace('app.asar', 'app.asar.unpacked'),
    '0x8000', path.join(__dirname, "./firmware.partitions.bin").replace('app.asar', 'app.asar.unpacked')
  ];

  if (erase == true) {
    esptool_opts.push('--erase-all');
  }

  if (process.platform == 'linux') {
    //path.join(__dirname, "..", "lib", "resources", "vad.onnx"),
    fs.chmodSync(path.join(__dirname, "./esptool-linux").replace('app.asar', 'app.asar.unpacked'), 0o755);
    var child = spawn(path.join(__dirname, "./esptool-linux").replace('app.asar', 'app.asar.unpacked'), esptool_opts);
  } else if (process.platform == 'win32') {
    var child = spawn(path.join(__dirname, "./esptool.exe").replace('app.asar', 'app.asar.unpacked'), esptool_opts);
  } else if (process.platform == 'darwin') {
    fs.chmodSync(path.join(__dirname, "./esptool-mac").replace('app.asar', 'app.asar.unpacked'), 0o755);
    var child = spawn(path.join(__dirname, "./esptool-mac").replace('app.asar', 'app.asar.unpacked'), esptool_opts);
  }




  child.stdout.on('data', function(data) {
    var debugString = data.toString();
    console.log(debugString)
    var data = {
      'port': port,
      'string': debugString
    }
    io.sockets.emit("progStatus", data);
    status.comms.connectionStatus = 6;

  });

  child.stderr.on('data', function(data) {
    var debugString = data.toString();
    console.log(debugString)
    var data = {
      'port': port,
      'string': debugString
    }
    io.sockets.emit("progStatus", data);
    status.comms.connectionStatus = 6;

  });

  child.on('close', (code) => {
    var data = {
      'port': port,
      'string': `[exit:` + code + `]`,
      'code': code
    }
    io.sockets.emit("progStatus", data);
    status.comms.connectionStatus = 0;

  });
}
// end Interface Programming

function flashGrblHal(data) {

  console.log(JSON.stringify(data))

  status.comms.connectionStatus = 6;

  var port = data.port;
  var file = data.file;
  var customImg = data.customImg
  var erase = data.erase

  if (customImg == true) {
    var firmwarePath = firmwareImagePath
  } else {
    var firmwarePath = path.join(__dirname, file)
  }

  console.log("Flashing BlackBoxX32 on " + port + " with file: " + path.resolve(firmwarePath).replace('app.asar', 'app.asar.unpacked'))
  var data = {
    'port': port,
    'string': "[Starting...]"
  }
  io.sockets.emit("progStatus", data);

  var esptool_opts = [
    '--port', port,
    '--baud', '460800',
    '--before', 'default_reset',
    '--after', 'hard_reset',
    '--chip', 'esp32',
    'write_flash',
    '--flash_mode', 'dio',
    '--flash_size', 'detect',
    '--flash_freq', '40m',
    '0x1000', path.join(__dirname, "./grblhal-bootloader.bin").replace('app.asar', 'app.asar.unpacked'),
    '0x8000', path.join(__dirname, "./grblhal-partition-table.bin").replace('app.asar', 'app.asar.unpacked'),
    '0x10000', path.resolve(firmwarePath).replace('app.asar', 'app.asar.unpacked')
  ];

  if (erase == true) {
    esptool_opts.push('--erase-all');
  }

  if (process.platform == 'linux') {
    fs.chmodSync(path.join(__dirname, "./esptool-linux").replace('app.asar', 'app.asar.unpacked'), 0o755);
    var child = spawn(path.join(__dirname, "./esptool-linux").replace('app.asar', 'app.asar.unpacked'), esptool_opts);
  } else if (process.platform == 'win32') {
    var child = spawn(path.join(__dirname, "./esptool.exe").replace('app.asar', 'app.asar.unpacked'), esptool_opts);
  } else if (process.platform == 'darwin') {
    console.log("Running on MacOS")
    fs.chmodSync(path.join(__dirname, "./esptool-mac").replace('app.asar', 'app.asar.unpacked'), 0o755);
    var child = spawn(path.join(__dirname, "./esptool-mac").replace('app.asar', 'app.asar.unpacked'), esptool_opts);
  }


  child.stdout.on('data', function(data) {
    var debugString = data.toString();
    console.log(debugString)
    var data = {
      'port': port,
      'string': debugString
    }
    io.sockets.emit("progStatus", data);
    status.comms.connectionStatus = 6;

  });

  child.stderr.on('data', function(data) {
    var debugString = data.toString();
    console.log(debugString)
    var data = {
      'port': port,
      'string': debugString
    }
    io.sockets.emit("progStatus", data);
    status.comms.connectionStatus = 6;

  });

  child.on('close', (code) => {
    var data = {
      'port': port,
      'string': `[exit:` + code + `]`,
      'code': code
    }
    io.sockets.emit("progStatus", data);
    status.comms.connectionStatus = 0;

  });
}
// end BlackBoxX32 Programming


// LAN Scanner for BlackBox X32, Interface, SwitchBlox etc //
function scanForTelnetDevices(range) {
  //var localNetwork = ip.address().split('.');
  //var network = localNetwork[0] + '.' + localNetwork[1] + '.' + localNetwork[2];
  //var range = network + ".1-" + network + ".254"

  var networkDevices = []
  oldiplist = status.comms.interfaces.networkDevices;
  const telnetScanOptions = {
    target: range,
    port: '23',
    status: 'TROU', // Timeout, Refused, Open, Unreachable
    banner: true
  };

  var output = {
    'command': 'network',
    'response': "Starting network scan for: " + telnetScanOptions.target,
    'type': 'success'
  }
  io.sockets.emit('data', output);

  new Evilscan(telnetScanOptions, (err, scan) => {

    if (err) {
      var output = {
        'command': 'network',
        'response': "Network Scan error: " + err,
        'type': 'success'
      }
      io.sockets.emit('data', output);
      //console.log(err);
      return;
    }

    scan.on('result', data => {
      // fired when item is matching options
      //console.log(data);
      if (data.status == "open") {
        var type = false;
        if (data.banner.indexOf("GrblHAL") != -1) {
          type = "grblHAL"
        } else if (data.banner.indexOf("Grbl") != -1) {
          type = "grbl"
        }
        networkDevices.push({
          ip: data.ip,
          type: type,
          banner: data.banner
        })
      }

    });

    scan.on('error', err => {
      //throw new Error(data.toString());
    });

    scan.on('done', () => {
      // finished !
      networkDevices.sort((a, b) => {
        return a.ip.split('.')[3] - b.ip.split('.')[3];
      });
      status.comms.interfaces.networkDevices = networkDevices;
      if (!_.isEqual(status.comms.interfaces.networkDevices, oldiplist)) {
        var newTelnetPorts = _.differenceWith(status.comms.interfaces.networkDevices, oldiplist, _.isEqual)
        if (newTelnetPorts.length > 0) {
          debug_log("Detected new device: " + newTelnetPorts[0].ip);
        }
        var removedTelnetPorts = _.differenceWith(oldiplist, status.comms.interfaces.networkDevices, _.isEqual)
        if (removedTelnetPorts.length > 0) {
          debug_log("No longer detecting device: " + removedTelnetPorts[0].ip);
        }
      }
      oldiplist = status.comms.interfaces.networkDevices;
      if (status.comms.interfaces.networkDevices.length > 0) {
        var output = {
          'command': 'network',
          'response': "Network Scan completed. Found " + status.comms.interfaces.networkDevices.length + " devices.  Network addresses added to the Port selection dropdown.",
          'type': 'success'
        }
      } else {
        var output = {
          'command': 'network',
          'response': "Network Scan completed. Found " + status.comms.interfaces.networkDevices.length + " devices",
          'type': 'error'
        }
      }

      io.sockets.emit('data', output);
    });

    scan.run();
  });
}
// end LAN Scanner

// USB port details

function friendlyPort(port) {
  // var likely = false;
  var img = 'usb.png';
  var note = '';
  var manufacturer = port.manufacturer
  if (manufacturer == `(Standard port types)`) {
    img = 'serial.png'
    note = 'Motherboard Serial Port';
  } else if (port.productId && port.vendorId) {
    if (port.productId == '6015' && port.vendorId == '1D50') {
      // found Smoothieboard
      img = 'smoothieboard.png';
      note = 'Smoothieware USB Port (Not Supported)';
    }
    if (port.productId == '6001' && port.vendorId == '0403') {
      // found FTDI FT232
      img = 'usb.png';
      note = 'FTDI USB to Serial';
    }
    if (port.productId == '6015' && port.vendorId == '0403') {
      // found FTDI FT230x
      img = 'usb.png';
      note = 'FTDI USD to Serial';
    }
    if (port.productId == '606D' && port.vendorId == '1D50') {
      // found TinyG G2
      img = 'usb.png';
      note = 'Tiny G2';
    }
    if (port.productId == '003D' && port.vendorId == '2341') {
      // found Arduino Due Prog Port
      img = 'due.png';
      note = 'Arduino Due Prog';
    }
    if (port.productId == '0043' && port.vendorId == '2341' || port.productId == '0001' && port.vendorId == '2341' || port.productId == '0043' && port.vendorId == '2A03') {
      // found Arduino Uno
      img = 'uno.png';
      note = 'Arduino Uno';
    }
    if (port.productId == '2341' && port.vendorId == '0042') {
      // found Arduino Mega
      img = 'mega.png';
      note = 'Arduino Mega';
    }
    if (port.productId == '7523' && port.vendorId == '1A86') {
      // found CH340
      img = 'uno.png';
      note = 'WCH.cn CH340 USB to UART';
    }
    if (port.productId == 'EA60' && port.vendorId == '10C4') {
      // found CP2102
      img = 'silabs.png';
      note = 'Silicon Labs USB to UART';
    }
    if (port.productId == '000A' && port.vendorId == '2E8A') {
      // found CP2102
      img = 'pipico.png';
      note = 'Raspberry Pi Pico CDC UART';
    }
    if (port.productId == '4001' && port.vendorId == '303A') {
      // found CP2102
      img = 'blox.png';
      note = 'OpenBuilds BLOX (with grblHAL)';
    }
    if (port.productId == '1001' && port.vendorId == '303A') {
      // found CP2102
      img = 'blox.png';
      note = 'OpenBuilds BLOX (Alternate Firmware)';
    }
    if (port.productId == '2303' && port.vendorId == '067B') {
      // found CP2102
      // img = 'nodemcu.png';
      note = 'Prolific USB to Serial';
    }
  } else {
    img = "usb.png";
  }

  return {
    img: img,
    note: note
  };
}

// End USB Port details

// System Info on startup

const os = require('os');
const si = require('systeminformation');

var systemInformation;

async function getSystemInfo() {
  // Basic OS and hardware details
  const osType = os.type(); // 'Linux', 'Darwin' (Mac), 'Windows_NT'
  const osPlatform = os.platform(); // 'win32', 'linux', 'darwin', etc.
  const osRelease = os.release(); // OS version
  const arch = os.arch(); // 'x64', 'arm', 'arm64', etc.
  const totalMemory = os.totalmem();
  const networkInterfaces = os.networkInterfaces();
  const cpu = os.cpus();

  // Additional system information using systeminformation
  const [baseboard, graphics, osInfo] = await Promise.all([
    si.baseboard(),
    si.graphics(),
    si.osInfo()
  ]);

  // Prepare systemInformation JSON object
  systemInformation = {
    operatingSystem: {
      type: osType,
      platform: osPlatform,
      release: osRelease,
      arch: arch,
      distro: osInfo.distro || "N/A",
      version: osInfo.release || "N/A",
      codename: osInfo.codename || "N/A",
    },
    hardware: {
      cpu: cpu.map(core => ({
        model: core.model,
        speed: core.speed, // in MHz
        times: core.times
      })),
      motherboard: {
        manufacturer: baseboard.manufacturer,
        model: baseboard.model,
        version: baseboard.version,
        serialNumber: baseboard.serial,
      },
      gpu: graphics.controllers.map(gpu => ({
        model: gpu.model,
        vendor: gpu.vendor,
        vram: gpu.vram, // in MB
        bus: gpu.bus
      })),
      memory: {
        total: (totalMemory / 1024 / 1024 / 1024).toFixed(2) + " GB",
        free: (os.freemem() / 1024 / 1024 / 1024).toFixed(2) + " GB",
      },
    },
    network: Object.keys(networkInterfaces).map(iface => ({
      interface: iface,
      addresses: networkInterfaces[iface].map(addr => ({
        address: addr.address,
        family: addr.family,
        internal: addr.internal,
      })),
    })),
  };

  // Timer to update free memory every minute
  setInterval(() => {
    systemInformation.hardware.memory.free = (os.freemem() / 1024 / 1024 / 1024).toFixed(2) + " GB";
  }, 60000); // 60,000 ms = 1 minute

  // Log the initial systemInformation object
  debug_log(JSON.stringify(systemInformation, null, 2));

  // Return the systemInformation object (if needed for further use)
  io.sockets.emit("sysinfo", systemInformation);

  return systemInformation;
}

// Call the function
getSystemInfo().catch(err => console.error("Error retrieving system information:", err));


// End system info on startup

process.on('exit', () => debug_log('exit'))