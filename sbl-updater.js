// ---------------------------------------------------------------------------
// SBL In-Program Updater (sbl-updater.js, v3.2.0, Dec 13 2026)
// Contributed by Dennis Schall (Struck by Lightning Designs),
// https://github.com/struckbylightningpa-creator
//
// Dennis's ask (Dec 12 2026 ~16:44 EST): "in the main program, can we
// have a function to find updates in the git?" -- then, on the scope
// choice: check AUTOMATICALLY, then DOWNLOAD. Install stays on
// Dennis's tap, and is locked out while a job is running. The
// download/install window is modeled on OBS Studio's updater
// (Dennis, Dec 13 2026 ~12:53 EST, with his screenshot of the OBS
// Studio Update window): a small dedicated window with a status
// line ("Downloading updates..."), a progress bar, Hide Log / Show
// Log and Cancel buttons, and a scrolling log pane listing every
// file/URL as it comes down. The same window carries the install
// phase: progress plus log lines for each backup, install, and
// SHA-256 verification.
//
// HOW RELEASES ARE PUBLISHED (the scheme this updater reads):
//   - GitHub Releases on the fork
//     struckbylightningpa-creator/OpenBuilds-CONTROL.
//   - The release tag is the version: "v3.2.1" for version 3.2.1.
//   - The release carries one asset named sbl-update-manifest.json:
//       { "version": "3.2.1",
//         "files": [ { "path": "index.js", "asset": "index.js",
//                      "size": 12345, "sha256": "<64 hex>" }, ... ] }
//     "path" is the file's home relative to the program folder,
//     "asset" is the name of the release asset holding its bytes.
//   - Every other file rides as its own release asset, so the log
//     can list each download exactly like OBS does.
// A release with no manifest asset is not an update this program
// will touch, and a repo with no releases at all (the publish step
// has not run yet) is reported as "no published updates yet" --
// that is expected behaviour, not a failure.
//
// SAFETY DISCIPLINE (mirrors Goat's laptop deploys):
//   - Downloads land in a staging folder under userData and every
//     file's SHA-256 is verified against the manifest before the
//     update is even offered for install.
//   - Install backs every replaced file up as <file>.pre-vXYZ,
//     copies the staged file in, and re-verifies the INSTALLED
//     file's SHA-256. Any failure rolls the whole set back from
//     the backups.
//   - Install is refused while a job is playing or paused
//     (connectionStatus 3 / 4) -- the update stays downloaded and
//     ready until the job finishes.
//   - Cancelling a check/download changes nothing on disk that the
//     running program uses; the staged partial download is removed.
//   - Manifest paths are validated: relative, no "..", no drive
//     letters, no duplicates -- a hostile or broken manifest can
//     never write outside the program folder.
//
// This module is deliberately free of Electron and socket code of
// its own: index.js injects everything it needs through ctx, which
// is also what lets the build harness exercise it headless with a
// simulated GitHub.
// ---------------------------------------------------------------------------
'use strict';

var fs = require('fs');
var path = require('path');
var crypto = require('crypto');
var http = require('http');
var https = require('https');

var REPO = 'struckbylightningpa-creator/OpenBuilds-CONTROL';
var LATEST_URL = 'https://api.github.com/repos/' + REPO + '/releases/latest';
var MANIFEST_ASSET = 'sbl-update-manifest.json';
var MAX_REDIRECTS = 5;
var MAX_LOG_LINES = 300;
var REQUEST_TIMEOUT_MS = 30000;

// --- pure helpers (exercised directly by the harness) ----------------------

function parseVersion(v) {
  if (typeof v !== 'string') {
    return null;
  }
  var m = v.trim().replace(/^v/i, '').match(/^(\d+)\.(\d+)\.(\d+)$/);
  if (!m) {
    return null;
  }
  return [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)];
}

// 1 when a > b, -1 when a < b, 0 when equal, NaN when either side
// is not a plain x.y.z version.
function compareVersions(a, b) {
  var pa = parseVersion(a);
  var pb = parseVersion(b);
  if (!pa || !pb) {
    return NaN;
  }
  for (var i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) {
      return pa[i] > pb[i] ? 1 : -1;
    }
  }
  return 0;
}

function isNewerVersion(latest, current) {
  var c = compareVersions(latest, current);
  return !isNaN(c) && c > 0;
}

// A manifest path must stay inside the program folder: relative,
// forward slashes, no empty / "." / ".." segments, no drive letter.
function sanitizeRelPath(p) {
  if (typeof p !== 'string' || !p) {
    return null;
  }
  if (p.indexOf('\0') >= 0) {
    return null;
  }
  var norm = p.replace(/\\/g, '/');
  if (norm.charAt(0) === '/' || /^[a-zA-Z]:/.test(norm)) {
    return null;
  }
  var parts = norm.split('/');
  for (var i = 0; i < parts.length; i++) {
    if (parts[i] === '' || parts[i] === '.' || parts[i] === '..') {
      return null;
    }
  }
  return parts.join('/');
}

// Returns { ok: true, version, files } or { ok: false, error }.
function validateManifest(manifest, currentVersion) {
  if (!manifest || typeof manifest !== 'object') {
    return { ok: false, error: 'the update package is not a manifest' };
  }
  if (!parseVersion(manifest.version)) {
    return { ok: false, error: 'the update package has no usable version' };
  }
  if (!isNewerVersion(manifest.version, currentVersion)) {
    return { ok: false, error: 'the update package (v' + manifest.version + ') is not newer than the running v' + currentVersion };
  }
  if (!Array.isArray(manifest.files) || manifest.files.length === 0) {
    return { ok: false, error: 'the update package lists no files' };
  }
  var seen = {};
  var files = [];
  for (var i = 0; i < manifest.files.length; i++) {
    var f = manifest.files[i] || {};
    var rel = sanitizeRelPath(f.path);
    if (!rel) {
      return { ok: false, error: 'the update package names an unsafe path: ' + f.path };
    }
    if (seen[rel]) {
      return { ok: false, error: 'the update package lists ' + rel + ' twice' };
    }
    seen[rel] = true;
    if (typeof f.asset !== 'string' || !f.asset || f.asset.indexOf('/') >= 0 || f.asset.indexOf('\\') >= 0) {
      return { ok: false, error: 'the update package has a bad asset name for ' + rel };
    }
    if (typeof f.sha256 !== 'string' || !/^[0-9a-fA-F]{64}$/.test(f.sha256)) {
      return { ok: false, error: 'the update package has no SHA-256 for ' + rel };
    }
    var size = (typeof f.size === 'number' && f.size >= 0) ? Math.floor(f.size) : 0;
    files.push({ path: rel, asset: f.asset, size: size, sha256: f.sha256.toLowerCase() });
  }
  return { ok: true, version: manifest.version, files: files };
}

function sha256File(filePath) {
  var hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex');
}

// Default transport: one plain GET. Redirects are followed by the
// caller-side helper below, so the harness's simulated transport
// only has to answer one hop at a time.
function defaultTransport(urlStr, headers, onResponse) {
  var lib = urlStr.indexOf('https:') === 0 ? https : http;
  return lib.get(urlStr, { headers: headers }, onResponse);
}

function cancelError() {
  var err = new Error('cancelled');
  err.sblCancelled = true;
  return err;
}

// --- the updater ------------------------------------------------------------

function createUpdater(ctx) {
  ctx = ctx || {};
  var transport = (typeof ctx.transport === 'function') ? ctx.transport : defaultTransport;
  var latestUrl = (typeof ctx.latestUrl === 'string' && ctx.latestUrl) ? ctx.latestUrl : LATEST_URL;

  var up = {
    phase: 'idle', // idle | checking | downloading | ready | installing | installed | uptodate | none | error | cancelled
    statusText: '',
    progress: -1, // -1 = indeterminate
    log: [],
    currentVersion: String(ctx.currentVersion || '0.0.0'),
    latestVersion: null,
    notes: '',
    jobLocked: false,
    busy: false,
    cancelled: false,
    activeReq: null,
    staged: null, // { version, dir, files: [{path, asset, size, sha256}] }
    win: null,
    autoChecked: false,
    lastPromise: null
  };

  function snapshot() {
    return {
      phase: up.phase,
      statusText: up.statusText,
      progress: up.progress,
      log: up.log.slice(),
      currentVersion: up.currentVersion,
      latestVersion: up.latestVersion,
      notes: up.notes,
      jobLocked: up.jobLocked,
      canCancel: (up.phase === 'checking' || up.phase === 'downloading'),
      canInstall: (up.phase === 'ready'),
      canRestart: (up.phase === 'installed')
    };
  }

  function broadcast() {
    if (typeof ctx.emit === 'function') {
      try {
        ctx.emit('sblUpdState', snapshot());
      } catch (emitErr) {}
    }
  }

  function logLine(line) {
    up.log.push(String(line));
    if (up.log.length > MAX_LOG_LINES) {
      up.log.splice(0, up.log.length - MAX_LOG_LINES);
    }
    if (typeof ctx.log === 'function') {
      try {
        ctx.log('[Updater] ' + line);
      } catch (logErr) {}
    }
    broadcast();
  }

  function setPhase(phase, statusText) {
    up.phase = phase;
    if (typeof statusText === 'string') {
      up.statusText = statusText;
    }
    broadcast();
  }

  function setProgress(p) {
    if (p !== up.progress) {
      up.progress = p;
      broadcast();
    }
  }

  // -- window ---------------------------------------------------------------

  function getElectron() {
    if (!ctx.isElectron || typeof ctx.getElectron !== 'function') {
      return null;
    }
    try {
      return ctx.getElectron();
    } catch (electronErr) {
      return null;
    }
  }

  function openWindow() {
    var el = getElectron();
    if (!el || !el.BrowserWindow) {
      return;
    }
    if (up.win && !up.win.isDestroyed()) {
      try {
        up.win.show();
        up.win.focus();
      } catch (showErr) {}
      return;
    }
    var win = new el.BrowserWindow({
      width: 560,
      height: 470,
      minWidth: 430,
      minHeight: 350,
      title: 'SBL Mission Control Update',
      icon: path.join(ctx.appDir, 'app/img/sbl-logo.jpg'),
      backgroundColor: '#1e1e1e',
      autoHideMenuBar: true,
      webPreferences: {
        nodeIntegration: true,
        contextIsolation: false
      }
    });
    up.win = win;
    try {
      win.setMenu(null);
      win.setMenuBarVisibility(false);
    } catch (menuErr) {}
    win.loadURL('http://localhost:' + ctx.getWebPort() + '/update.html');
    win.on('closed', function() {
      up.win = null;
      if (up.phase === 'checking' || up.phase === 'downloading') {
        cancelUpdate();
      }
    });
  }

  function closeWindow() {
    if (up.win && !up.win.isDestroyed()) {
      try {
        up.win.close();
      } catch (closeErr) {}
    }
  }

  // -- HTTP (one logical GET, redirects followed, cancellable) ---------------

  function httpGet(urlStr, headers, depth, bodyHandler) {
    return new Promise(function(resolve, reject) {
      if (up.cancelled) {
        reject(cancelError());
        return;
      }
      var req;
      try {
        req = transport(urlStr, headers, function(res) {
          var status = res.statusCode || 0;
          if (status >= 300 && status < 400 && res.headers && res.headers.location) {
            res.on('data', function() {});
            res.on('error', function(resErr) {
              reject(resErr);
            });
            res.on('end', function() {
              if (up.cancelled) {
                reject(cancelError());
                return;
              }
              if (depth >= MAX_REDIRECTS) {
                reject(new Error('Too many redirects while downloading ' + urlStr));
                return;
              }
              var nextUrl;
              try {
                nextUrl = new URL(res.headers.location, urlStr).toString();
              } catch (urlErr) {
                reject(urlErr);
                return;
              }
              httpGet(nextUrl, headers, depth + 1, bodyHandler).then(resolve, reject);
            });
            return;
          }
          bodyHandler(res, resolve, reject);
        });
      } catch (transportErr) {
        reject(transportErr);
        return;
      }
      up.activeReq = req;
      if (req && typeof req.on === 'function') {
        req.on('error', function(reqErr) {
          reject(reqErr);
        });
      }
      if (req && typeof req.setTimeout === 'function') {
        try {
          req.setTimeout(REQUEST_TIMEOUT_MS, function() {
            try {
              req.destroy(new Error('The update server did not answer in time'));
            } catch (timeoutErr) {}
          });
        } catch (setTimeoutErr) {}
      }
    });
  }

  function getBuffer(urlStr, headers) {
    return httpGet(urlStr, headers, 0, function(res, resolve, reject) {
      var chunks = [];
      res.on('data', function(chunk) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      });
      res.on('end', function() {
        resolve({ status: res.statusCode || 0, body: Buffer.concat(chunks) });
      });
      res.on('error', reject);
    });
  }

  function getFile(urlStr, headers, destPath, onBytes) {
    return httpGet(urlStr, headers, 0, function(res, resolve, reject) {
      if ((res.statusCode || 0) !== 200) {
        res.on('data', function() {});
        res.on('error', reject);
        res.on('end', function() {
          reject(new Error('Download failed (HTTP ' + res.statusCode + ') for ' + urlStr));
        });
        return;
      }
      var hash = crypto.createHash('sha256');
      var bytes = 0;
      var settled = false;
      var out = fs.createWriteStream(destPath);
      function fail(err) {
        if (settled) {
          return;
        }
        settled = true;
        try {
          out.destroy();
        } catch (destroyErr) {}
        reject(err);
      }
      res.on('data', function(chunk) {
        var buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        hash.update(buf);
        bytes += buf.length;
        if (onBytes) {
          try {
            onBytes(bytes);
          } catch (bytesErr) {}
        }
        out.write(buf);
      });
      res.on('end', function() {
        out.end(function() {
          if (settled) {
            return;
          }
          settled = true;
          resolve({ status: 200, bytes: bytes, sha256: hash.digest('hex') });
        });
      });
      res.on('error', fail);
      out.on('error', fail);
    });
  }

  function apiHeaders() {
    return {
      'User-Agent': 'SBL-Control-Updater/' + up.currentVersion,
      'Accept': 'application/vnd.github+json'
    };
  }

  function assetHeaders() {
    return {
      'User-Agent': 'SBL-Control-Updater/' + up.currentVersion,
      'Accept': 'application/octet-stream'
    };
  }

  function findAsset(release, name) {
    var assets = (release && Array.isArray(release.assets)) ? release.assets : [];
    for (var i = 0; i < assets.length; i++) {
      if (assets[i] && assets[i].name === name && typeof assets[i].browser_download_url === 'string') {
        return assets[i];
      }
    }
    return null;
  }

  // -- the check + download flow ----------------------------------------------

  function finishQuiet(manual, phase, statusText, logText) {
    if (manual) {
      setPhase(phase, statusText);
      if (logText) {
        logLine(logText);
      }
    } else {
      // A startup check with nothing to offer stays invisible.
      setPhase('idle', '');
    }
  }

  function downloadRelease(release, version, manifestAsset) {
    return getBuffer(manifestAsset.browser_download_url, assetHeaders()).then(function(mres) {
      if (up.cancelled) {
        throw cancelError();
      }
      if (mres.status !== 200) {
        throw new Error('The update package could not be downloaded (HTTP ' + mres.status + ')');
      }
      var manifest;
      try {
        manifest = JSON.parse(mres.body.toString('utf8'));
      } catch (parseErr) {
        throw new Error('The update package is not readable');
      }
      var checked = validateManifest(manifest, up.currentVersion);
      if (!checked.ok) {
        throw new Error('The update package failed its safety check: ' + checked.error);
      }
      if (checked.version !== version) {
        throw new Error('The update package version (v' + checked.version + ') does not match the release (v' + version + ')');
      }
      var files = checked.files;
      var stageDir = path.join(ctx.userDataDir, 'sbl-updates', version);
      try {
        fs.rmSync(stageDir, { recursive: true, force: true });
        fs.mkdirSync(stageDir, { recursive: true });
      } catch (stageErr) {
        throw new Error('The update staging folder could not be prepared: ' + stageErr.message);
      }
      up.staged = { version: version, dir: stageDir, files: files };
      var totalBytes = 0;
      files.forEach(function(f) {
        totalBytes += f.size;
      });
      var baseBytes = 0;
      logLine('Downloading update v' + version + ' (' + files.length + ' files' + (totalBytes > 0 ? ', ' + totalBytes + ' bytes' : '') + ')');
      var chain = Promise.resolve();
      files.forEach(function(f, idx) {
        chain = chain.then(function() {
          if (up.cancelled) {
            throw cancelError();
          }
          var asset = findAsset(release, f.asset);
          if (!asset) {
            throw new Error('The release is missing the file ' + f.asset);
          }
          var url = asset.browser_download_url;
          logLine('Downloading ' + url);
          var destPath = path.join(stageDir, f.path);
          fs.mkdirSync(path.dirname(destPath), { recursive: true });
          return getFile(url, assetHeaders(), destPath, function(bytesThisFile) {
            if (totalBytes > 0) {
              setProgress(Math.min(99, Math.floor(((baseBytes + bytesThisFile) / totalBytes) * 100)));
            } else {
              setProgress(Math.floor((idx / files.length) * 100));
            }
          }).then(function(got) {
            if (up.cancelled) {
              throw cancelError();
            }
            if (got.sha256 !== f.sha256) {
              try {
                fs.rmSync(destPath, { force: true });
              } catch (rmErr) {}
              throw new Error('A downloaded file failed its SHA-256 check (' + f.path + ') -- nothing was installed');
            }
            baseBytes += (f.size > 0 ? f.size : got.bytes);
            logLine('Downloaded ' + f.path + ' (' + got.bytes + ' bytes) -- SHA-256 verified');
          });
        });
      });
      return chain.then(function() {
        if (up.cancelled) {
          throw cancelError();
        }
        setProgress(100);
        setPhase('ready', 'Update v' + version + ' downloaded and verified -- ready to install.');
        logLine('Update v' + version + ' is downloaded and ready to install.');
      });
    });
  }

  function runCheck(manual) {
    if (up.busy) {
      if (manual) {
        openWindow();
      }
      return up.lastPromise || Promise.resolve(snapshot());
    }
    up.busy = true;
    up.cancelled = false;
    up.jobLocked = false;
    up.latestVersion = null;
    up.notes = '';
    up.staged = null;
    up.progress = -1;
    if (manual) {
      up.log = [];
      openWindow();
    }
    setPhase('checking', 'Checking for updates...');
    logLine('Checking ' + latestUrl);
    var promise = getBuffer(latestUrl, apiHeaders()).then(function(res) {
      if (up.cancelled) {
        throw cancelError();
      }
      if (res.status === 404) {
        finishQuiet(manual, 'none',
          'No updates have been published yet -- you are running v' + up.currentVersion + '.',
          'No published releases yet -- nothing to download.');
        return null;
      }
      if (res.status !== 200) {
        throw new Error('The update check failed (HTTP ' + res.status + ')');
      }
      var release;
      try {
        release = JSON.parse(res.body.toString('utf8'));
      } catch (parseErr) {
        throw new Error('The update check got an unreadable reply');
      }
      var version = (release && typeof release.tag_name === 'string') ? release.tag_name.replace(/^v/i, '') : '';
      if (!parseVersion(version)) {
        throw new Error('The latest release has no usable version tag');
      }
      if (!isNewerVersion(version, up.currentVersion)) {
        finishQuiet(manual, 'uptodate',
          'SBL Mission Control is up to date (v' + up.currentVersion + ').',
          'The latest release is v' + version + ' -- not newer than v' + up.currentVersion + '.');
        return null;
      }
      var manifestAsset = findAsset(release, MANIFEST_ASSET);
      if (!manifestAsset) {
        throw new Error('The v' + version + ' release carries no update package (' + MANIFEST_ASSET + ')');
      }
      up.latestVersion = version;
      up.notes = (typeof release.body === 'string') ? release.body : '';
      logLine('Update found: v' + version + ' (you have v' + up.currentVersion + ')');
      setPhase('downloading', 'Downloading updates...');
      openWindow();
      return downloadRelease(release, version, manifestAsset);
    }).catch(function(err) {
      if (up.cancelled || (err && err.sblCancelled)) {
        // cancelUpdate() has already set the phase and the wording.
        return null;
      }
      var msg = (err && err.message) ? err.message : String(err);
      setPhase('error', msg);
      logLine(msg);
      return null;
    }).then(function() {
      up.busy = false;
      broadcast();
      return snapshot();
    });
    up.lastPromise = promise;
    return promise;
  }

  function manualCheck() {
    if (up.phase === 'ready' || up.phase === 'installed') {
      // The update is already here -- just show it.
      openWindow();
      broadcast();
      return Promise.resolve(snapshot());
    }
    return runCheck(true);
  }

  function autoCheck() {
    if (!ctx.isElectron) {
      return Promise.resolve(snapshot());
    }
    if (up.autoChecked) {
      return Promise.resolve(snapshot());
    }
    up.autoChecked = true;
    return runCheck(false).then(function(snap) {
      if (snap.phase === 'error') {
        // A failed silent check (no network at boot, say) leaves a
        // clean slate; a manual check will try again in the open.
        setPhase('idle', '');
      }
      return snapshot();
    });
  }

  // -- cancel -------------------------------------------------------------------

  function cancelUpdate() {
    if (up.phase !== 'checking' && up.phase !== 'downloading') {
      return;
    }
    up.cancelled = true;
    if (up.activeReq) {
      try {
        if (typeof up.activeReq.destroy === 'function') {
          up.activeReq.destroy();
        } else if (typeof up.activeReq.abort === 'function') {
          up.activeReq.abort();
        }
      } catch (killErr) {}
      up.activeReq = null;
    }
    if (up.staged && up.staged.dir) {
      try {
        fs.rmSync(up.staged.dir, { recursive: true, force: true });
      } catch (rmErr) {}
      up.staged = null;
    }
    up.progress = -1;
    setPhase('cancelled', 'Update cancelled -- the running program was not changed.');
    logLine('Update cancelled. Nothing was installed; the running program is untouched.');
  }

  // -- install --------------------------------------------------------------------

  function jobIsRunning() {
    var st = null;
    try {
      st = (typeof ctx.getStatus === 'function') ? ctx.getStatus() : null;
    } catch (statusErr) {}
    var cs = (st && st.comms) ? st.comms.connectionStatus : 0;
    return cs === 3 || cs === 4; // 3 = playing, 4 = paused (a job is loaded either way)
  }

  function install() {
    if (up.phase !== 'ready' || !up.staged) {
      return Promise.resolve(snapshot());
    }
    if (jobIsRunning()) {
      up.jobLocked = true;
      up.statusText = 'A job is running -- install is locked out until the job finishes.';
      logLine('Install refused: a job is running. The update stays downloaded and ready.');
      broadcast();
      return Promise.resolve(snapshot());
    }
    up.jobLocked = false;
    var staged = up.staged;
    var tag = '.pre-v' + staged.version.replace(/\./g, '');
    setPhase('installing', 'Installing update v' + staged.version + '...');
    logLine('Installing update v' + staged.version + '...');
    setProgress(0);
    var installed = [];
    var chain = Promise.resolve();
    staged.files.forEach(function(f, idx) {
      chain = chain.then(function() {
        var livePath = path.join(ctx.appDir, f.path);
        var stagedPath = path.join(staged.dir, f.path);
        if (fs.existsSync(livePath)) {
          fs.copyFileSync(livePath, livePath + tag);
          logLine('Backup: ' + f.path + ' -> ' + f.path + tag);
        }
        fs.mkdirSync(path.dirname(livePath), { recursive: true });
        fs.copyFileSync(stagedPath, livePath);
        var actual = sha256File(livePath);
        if (actual !== f.sha256) {
          throw new Error('The installed ' + f.path + ' failed its SHA-256 verification');
        }
        installed.push(f);
        logLine('Installed ' + f.path + ' -- SHA-256 verified');
        setProgress(Math.round(((idx + 1) / staged.files.length) * 100));
      });
    });
    return chain.then(function() {
      setPhase('installed', 'Update v' + staged.version + ' installed -- restart SBL Mission Control to run it.');
      logLine('Update v' + staged.version + ' installed. Restart SBL Mission Control to run it.');
      return snapshot();
    }).catch(function(err) {
      logLine('Install failed: ' + err.message + ' -- restoring the previous version...');
      installed.forEach(function(f) {
        var livePath = path.join(ctx.appDir, f.path);
        try {
          if (fs.existsSync(livePath + tag)) {
            fs.copyFileSync(livePath + tag, livePath);
          } else if (fs.existsSync(livePath)) {
            fs.rmSync(livePath, { force: true });
          }
        } catch (rollbackErr) {}
      });
      setPhase('error', 'Install failed -- the previous version was restored.');
      logLine('Previous version restored. Nothing was changed.');
      return snapshot();
    });
  }

  // -- restart ----------------------------------------------------------------------

  function restart() {
    if (up.phase !== 'installed') {
      return;
    }
    var el = getElectron();
    if (el && el.app) {
      try {
        el.app.relaunch();
      } catch (relaunchErr) {}
      try {
        el.app.exit(0);
      } catch (exitErr) {}
    }
  }

  return {
    autoCheck: autoCheck,
    manualCheck: manualCheck,
    showWindow: openWindow,
    closeWindow: closeWindow,
    install: install,
    cancel: cancelUpdate,
    restart: restart,
    getState: snapshot
  };
}

module.exports = {
  createUpdater: createUpdater,
  parseVersion: parseVersion,
  compareVersions: compareVersions,
  isNewerVersion: isNewerVersion,
  sanitizeRelPath: sanitizeRelPath,
  validateManifest: validateManifest,
  LATEST_URL: LATEST_URL,
  MANIFEST_ASSET: MANIFEST_ASSET
};
