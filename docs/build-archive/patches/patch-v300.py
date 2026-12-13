import pathlib, shutil, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
src = root / 'src'

def copy(a, b):
    shutil.copyfile(a, b)
    print('copied', a, '->', b)

# v3.0 bases its frontend on the staged v2.0.6 set so the macro
# confirm gate (macros-v2 / keyboard-v2, already built) folds in.
copy(src/'index-v22.js', src/'index-v23.js')
copy(src/'websocket-v19.js', src/'websocket-v20.js')
copy(src/'main-v13.js', src/'main-v14.js')
copy(src/'viewer-v6.js', src/'viewer-v7.js')
copy(src/'package-v2.6.json', src/'package-v3.0.json')
copy(root/'app-index-v28.html', root/'app-index-v29.html')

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
# index-v23.js — server: Projects wiring, Mini DRO, defect fixes 1-3
# =====================================================================

projects_wiring = r'''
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
// position and a feed-override slider — Dennis's ruling: NO hold /
// resume buttons (the PC sits beside the machine; the physical
// e-stop is the hold that matters). It loads app/minidro.html from
// this same web server; position arrives on the normal status
// stream. Bounds persist across launches in minidro-bounds.json.
var miniDroWindow = null;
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

function showMiniDroWindow() {
  if (!isElectron()) {
    return;
  }
  if (miniDroWindow && !miniDroWindow.isDestroyed()) {
    miniDroWindow.show();
    miniDroWindow.focus();
    return;
  }
  var savedBounds = miniDroLoadBounds();
  var miniDroOptions = {
    width: 288,
    height: 288,
    minWidth: 220,
    minHeight: 220,
    alwaysOnTop: true,
    resizable: true,
    title: 'SBL Mini DRO',
    backgroundColor: '#1e1e1e',
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  };
  if (savedBounds) {
    miniDroOptions.width = savedBounds.width;
    miniDroOptions.height = savedBounds.height;
    if (typeof savedBounds.x === 'number' && typeof savedBounds.y === 'number') {
      miniDroOptions.x = savedBounds.x;
      miniDroOptions.y = savedBounds.y;
    }
  }
  miniDroWindow = new BrowserWindow(miniDroOptions);
  miniDroWindow.loadURL('http://localhost:' + config.webPort + '/minidro.html');
  miniDroWindow.on('moved', miniDroSaveBounds);
  miniDroWindow.on('resized', miniDroSaveBounds);
  miniDroWindow.on('closed', function() {
    miniDroWindow = null;
  });
}

function closeMiniDroWindow() {
  if (miniDroWindow && !miniDroWindow.isDestroyed()) {
    miniDroSaveBounds();
    miniDroWindow.close();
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
'''

loader_block = r'''// --- Resume Queue Loader (index-v23, v3.0, Dec 11 2026) BEGIN -------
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
// --- Resume Queue Loader (index-v23, v3.0, Dec 11 2026) END ---------'''

domain_block = r'''// --- Line-Number Domains + Job-End Decision (index-v23, v3.0, Dec 11 2026) BEGIN ---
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

'''

projects_handlers = r'''  // --- Projects + Carve Database (index-v23, v3.0, Dec 11 2026) BEGIN ---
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
  // --- Projects + Carve Database (index-v23, v3.0, Dec 11 2026) END ---

'''

patch(src/'index-v23.js', [
    # 1. Projects engine wiring + Mini DRO window functions
    ("var resumeJobLogFile = path.join(resumeStateDir, 'job-log.json');",
     "var resumeJobLogFile = path.join(resumeStateDir, 'job-log.json');" + projects_wiring, 1),
    # 2. Defect 2a: resumeFileLooksValid descriptor leak — finally-close
    ("""    var fd = fs.openSync(file, 'r');
    var probeLen = Math.min(size, 8192);
    var probe = Buffer.alloc(probeLen);
    fs.readSync(fd, probe, 0, probeLen, 0);
    fs.closeSync(fd);""",
     """    var fd = fs.openSync(file, 'r');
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
    }""", 1),
    # 3. Defect 2b: single-read loader with retry + cache fallback + friendly errors
    ("""function resumeLoadQueueLinesCached() {
  var st = fs.statSync(resumeQueueFile);
  var key = st.mtimeMs + ':' + st.size;
  if (resumePointCacheLines && resumePointCacheKey === key) {
    return resumePointCacheLines;
  }
  var lines = fs.readFileSync(resumeQueueFile, 'utf8').split('\\n');
  resumePointCacheKey = key;
  resumePointCacheLines = lines;
  return lines;
}""",
     loader_block, 1),
    # 4. Defect 3: fresh captures are file-domain; a new job clears any stale alarm flag
    ("""  resumeJobMeta = {
    fileName: newFileName,
    fileKey: newKey,
    fileSize: newFileSize,
    total: gcodeQueue.length,
    startedAt: new Date().getTime(),
    elapsedBaseMs: 0,
    maxExecuted: 0
  };""",
     """  resumeJobMeta = {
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
  resumeAlarmStopPending = false;""", 1),
    # 5. Defect 3: banked state carries the line domain
    ("""    startedAt: resumeJobMeta.startedAt,
    elapsedMs: resumeElapsedTotalMs(resumeJobMeta, new Date().getTime()),
    updatedAt: new Date().getTime(),
    finished: false
  };""",
     """    startedAt: resumeJobMeta.startedAt,
    elapsedMs: resumeElapsedTotalMs(resumeJobMeta, new Date().getTime()),
    updatedAt: new Date().getTime(),
    lineDomain: resumeJobMeta.lineDomain || 'file',
    originFileName: resumeJobMeta.originFileName || null,
    originLineOffset: (typeof resumeJobMeta.originLineOffset === 'number') ? resumeJobMeta.originLineOffset : null,
    finished: false
  };""", 1),
    # 6. Defect 3: publish the domain in the broadcast status
    ("""  status.comms.resumeExecuted = state.executedPointer;
  status.comms.resumeTotal = state.total;""",
     """  status.comms.resumeExecuted = state.executedPointer;
  status.comms.resumeTotal = state.total;
  status.comms.resumeLineDomain = state.lineDomain;
  status.comms.resumeOriginFileName = state.originFileName;
  status.comms.resumeOriginLineOffset = state.originLineOffset;""", 1),
    # 7. v3.0: stop path (stop button / Clear Alarm) records the step outcome
    ("""      elapsedMs: resumeElapsedTotalMs(resumeJobMeta, new Date().getTime())
    });
  }
}

// --- Stopping Point + Writer Watchdog (index-v20, Dec 11 2026) BEGIN -""",
     """      elapsedMs: resumeElapsedTotalMs(resumeJobMeta, new Date().getTime())
    });
  }
  // SBL v3.0: a stopped project step is recorded as stopped (the
  // finish path in send1Q records its own outcome; this covers the
  // stop button and Clear Alarm, which both bank through here).
  projectsNoteStepOutcome('stopped', resumeJobMeta ? resumeElapsedTotalMs(resumeJobMeta, new Date().getTime()) : null);
}

// --- Stopping Point + Writer Watchdog (index-v20, Dec 11 2026) BEGIN -""", 1),
    # 8. Defect 3: shelved banks keep the domain
    ("""      executedPointer: state.executedPointer,
      startedAt: state.startedAt,""",
     """      executedPointer: state.executedPointer,
      lineDomain: state.lineDomain || 'file',
      originFileName: state.originFileName || null,
      originLineOffset: (typeof state.originLineOffset === 'number') ? state.originLineOffset : null,
      startedAt: state.startedAt,""", 1),
    # 9. Defect 3: promoted banks keep the domain (state file)
    ("""      executedPointer: entry.executedPointer,
      startedAt: entry.startedAt,
      updatedAt: entry.updatedAt,
      finished: false
    };""",
     """      executedPointer: entry.executedPointer,
      lineDomain: entry.lineDomain || 'file',
      originFileName: entry.originFileName || null,
      originLineOffset: (typeof entry.originLineOffset === 'number') ? entry.originLineOffset : null,
      startedAt: entry.startedAt,
      updatedAt: entry.updatedAt,
      finished: false
    };""", 1),
    # 10. Defect 3: promoted banks keep the domain (broadcast status)
    ("""    status.comms.resumeExecuted = entry.executedPointer;
    status.comms.resumeTotal = entry.total;""",
     """    status.comms.resumeExecuted = entry.executedPointer;
    status.comms.resumeTotal = entry.total;
    status.comms.resumeLineDomain = entry.lineDomain || 'file';
    status.comms.resumeOriginFileName = entry.originFileName || null;
    status.comms.resumeOriginLineOffset = (typeof entry.originLineOffset === 'number') ? entry.originLineOffset : null;""", 1),
    # 11. Defect 3: restored bank publishes the domain
    ("""        status.comms.resumeExecuted = savedResume.executedPointer;
        status.comms.resumeTotal = savedResume.total;""",
     """        status.comms.resumeExecuted = savedResume.executedPointer;
        status.comms.resumeTotal = savedResume.total;
        status.comms.resumeLineDomain = savedResume.lineDomain || 'file';
        status.comms.resumeOriginFileName = savedResume.originFileName || null;
        status.comms.resumeOriginLineOffset = (typeof savedResume.originLineOffset === 'number') ? savedResume.originLineOffset : null;""", 1),
    # 12. Defect 3: recovery candidates carry the domain
    ("""  function makeCandidate(source, fileName, fileKey, fileSize, executed, total, updatedAt) {
    return {
      source: source,
      fileName: fileName,
      fileKey: fileKey,
      fileSize: (typeof fileSize === 'number') ? fileSize : null,
      executed: executed,
      total: total,
      pct: (typeof total === 'number' && total > 0) ? Math.floor(100 * executed / total) : 0,
      updatedAt: (typeof updatedAt === 'number') ? updatedAt : 0
    };
  }""",
     """  function makeCandidate(source, fileName, fileKey, fileSize, executed, total, updatedAt, lineDomain, originFileName) {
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
  }""", 1),
    ("""    list.push(makeCandidate('active', String(state.fileName || 'job'), state.fileKey || null, state.fileSize, state.executedPointer, state.total, state.updatedAt));""",
     """    list.push(makeCandidate('active', String(state.fileName || 'job'), state.fileKey || null, state.fileSize, state.executedPointer, state.total, state.updatedAt, state.lineDomain || 'file', state.originFileName || null));""", 1),
    ("""          shelved.push(makeCandidate('shelved', String(entry.fileName || 'job'), entry.fileKey || key, entry.fileSize, entry.executedPointer, entry.total, entry.updatedAt));""",
     """          shelved.push(makeCandidate('shelved', String(entry.fileName || 'job'), entry.fileKey || key, entry.fileSize, entry.executedPointer, entry.total, entry.updatedAt, entry.lineDomain || 'file', entry.originFileName || null));""", 1),
    # 13. Defect 3: a guided resume re-captures in the queue domain
    ("""    total: gcodeQueue.length,
    startedAt: jobStartTime,
    elapsedBaseMs: (typeof savedResume.elapsedMs === 'number') ? savedResume.elapsedMs : 0
  };""",
     """    total: gcodeQueue.length,
    startedAt: jobStartTime,
    elapsedBaseMs: (typeof savedResume.elapsedMs === 'number') ? savedResume.elapsedMs : 0,
    lineDomain: 'queue',
    originFileName: savedResume.originFileName || savedResume.fileName,
    originLineOffset: plan.restartIndex - plan.preamble.length
  };""", 1),
    # 14. Defect 3: a manual resume re-captures in the queue domain
    ("""    total: gcodeQueue.length,
    startedAt: jobStartTime,
    elapsedBaseMs: 0
  };""",
     """    total: gcodeQueue.length,
    startedAt: jobStartTime,
    elapsedBaseMs: 0,
    lineDomain: 'queue',
    originFileName: manualResumeState.fileName,
    originLineOffset: plan.restartIndex - plan.preamble.length
  };""", 1),
    # 15. Defect 1: an ALARM during a job marks the job alarm-stopped
    ("""                status.comms.alarm = alarmCode + ' - ' + grblStrings.alarms(alarmCode)""",
     """                status.comms.alarm = alarmCode + ' - ' + grblStrings.alarms(alarmCode)
                if (resumeJobMeta) {
                  // SBL v3.0 defect fix (Dec 11 2026): an alarm during a
                  // job means the job STOPPED, not finished. Remember
                  // it here; when the queue drains after the unlock,
                  // send1Q's end-of-job decision (resumeJobEndDecision)
                  // banks the job as interrupted instead of completed.
                  resumeAlarmStopPending = true;
                }""", 1),
    # 16. Defect 1 + line-domain block before send1Q
    ("function send1Q() {",
     domain_block + "function send1Q() {", 1),
    # 17. Defect 1: send1Q end-of-job classification
    ("""    if (queuePointer >= gcodeQueue.length) {
      if (gcodeQueue.length > 1) {
        var totalElapsedMs = resumeJobMeta ? resumeElapsedTotalMs(resumeJobMeta, new Date().getTime()) : null;
        var data = {
          completed: true,
          failed: false,
          jobCompletedMsg: jobCompletedMsg,
          jobStartTime: jobStartTime,
          jobEndTime: new Date().getTime(),
          totalElapsedMs: totalElapsedMs
        }
        io.sockets.emit('jobComplete', data);
        if (resumeJobMeta) {
          resumeJobLog('finished', {
            fileName: resumeJobMeta.fileName,
            fileKey: resumeJobMeta.fileKey,
            fileSize: resumeJobMeta.fileSize,
            total: resumeJobMeta.total,
            executed: resumeJobMeta.total,
            elapsedMs: totalElapsedMs
          });
        }
        resumeCaptureClear(); // E-Stop Job Resume: job finished — nothing left to resume
        jobGuardNoteEnd(); // Duplicate-Job Guard (index-v19): job done - the same file may be run again as a fresh job
      } else {""",
     """    if (queuePointer >= gcodeQueue.length) {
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
        var data = {
          completed: true,
          failed: false,
          jobCompletedMsg: jobCompletedMsg,
          jobStartTime: jobStartTime,
          jobEndTime: new Date().getTime(),
          totalElapsedMs: totalElapsedMs
        }
        io.sockets.emit('jobComplete', data);
        if (resumeJobMeta) {
          resumeJobLog('finished', {
            fileName: resumeJobMeta.fileName,
            fileKey: resumeJobMeta.fileKey,
            fileSize: resumeJobMeta.fileSize,
            total: resumeJobMeta.total,
            executed: resumeJobMeta.total,
            elapsedMs: totalElapsedMs
          });
        }
        projectsNoteStepOutcome('finished', totalElapsedMs);
        resumeCaptureClear(); // E-Stop Job Resume: job finished — nothing left to resume
        jobGuardNoteEnd(); // Duplicate-Job Guard (index-v19): job done - the same file may be run again as a fresh job
      } else {""", 1),
    # 18. Defect 2c: walk-through handlers never surface raw OS errors
    ("""      result = { error: pointErr.message };""",
     """      result = { error: resumeFriendlyReadError(pointErr) };""", 1),
    ("""      result = { candidates: [], total: 0, error: findErr.message };""",
     """      result = { candidates: [], total: 0, error: resumeFriendlyReadError(findErr) };""", 1),
    # 19. Projects + Mini DRO socket handlers
    ("""  socket.on("scannetwork", function(data) {""",
     projects_handlers + """  socket.on("scannetwork", function(data) {""", 1),
])

# =====================================================================
# websocket-v20.js — frontend: interrupted jobs, domain labels, §6.1
# =====================================================================

jobcomplete_head = '''  socket.on("jobComplete", function(data) {

    // SBL v3.0 (design section 6.1): the rendering auto-suspend lifts
    // on EVERY job end — finish, stop or alarm alike.
    if (typeof sblViewerJobEnded === 'function') {
      sblViewerJobEnded();
    }
    // SBL v3.0 defect fix (Dec 11 2026): an alarm/lockout stop is an
    // INTERRUPTED job, never a completed one. The server flags it
    // (data.interrupted); none of the completion treatment below —
    // job stats recorded as complete, the "Job complete — save for
    // reference?" dialog, the [JOB COMPLETE] log line — may run.
    if (data && data.interrupted) {
      printLogModern('', "JOB INTERRUPTED", "Job stopped by an alarm/lockout — NOT finished. Its position is banked: use Resume Job to pick it up.", "fg-darkRed")
      $('#timeRemaining').html("STOPPED (alarm)");
      lastJobStartTime = false;
      return;
    }

    // Jobstats.js'''

domain_block_fe = '''  // SBL v3.0 defect fix (Dec 11 2026): label WHICH line numbers
  // these are. A bank captured from a fresh run counts the original
  // file's lines ('file'); a bank captured from a resumed run counts
  // the restart queue's lines ('queue') — on Dec 11 the two were
  // shown side by side (71,481 of 387,003 vs the file's 174,045)
  // with nothing saying which was which, and the file line was typed
  // in as a pickup for the queue. When the bank is queue-domain,
  // steer to the position lookup below instead of typed file lines.
  var domainBlock = '';
  if (comms.resumeLineDomain === 'queue') {
    domainBlock = "<p style='border: 2px solid #e67e22; padding: 8px;'><b>Line numbers:</b> the counts above count lines of the <b>resumed run's queue</b>, not lines of the original file" +
      (comms.resumeOriginFileName ? " (<b>" + comms.resumeOriginFileName + "</b>)" : "") +
      ". If you are working from the original file's line numbers, do NOT type them above \\u2014 jog the tool to where the cut visibly stopped and use <b>Find line from current position</b> below.</p>";
  } else if (comms.resumeLineDomain === 'file') {
    domainBlock = "<p><small>Line numbers above are lines of the original file.</small></p>";
  }
  var guidedDialog = Metro.dialog.create({'''

recovery_helpers = '''// SBL v3.0: say which line numbers a recovery candidate carries,
// and whether the banked job belongs to a Project step.
function resumeRecoveryDomainNote(cand) {
  if (cand && cand.lineDomain === 'queue') {
    return "<br/><small>Line numbers count the resumed run's queue" + (cand.originFileName ? " (original file: " + cand.originFileName + ")" : "") + " \\u2014 not the original file's lines.</small>";
  }
  return "";
}

function resumeRecoveryProjectNote() {
  try {
    var pa = (typeof laststatus !== 'undefined' && laststatus && laststatus.comms) ? laststatus.comms.projectsActive : null;
    if (pa && pa.projectName) {
      return "<p><i class='fas fa-folder-open'></i> This job is <b>step " + pa.stepOrder + " of " + pa.stepsTotal + "</b> of the project <b>" + pa.projectName + "</b>" + (pa.stepName ? " (" + pa.stepName + ")" : "") + ".</p>";
    }
  } catch (projectsNoteErr) {}
  return "";
}

function showResumeRecoveryPrompt(cands, recoveredNote) {'''

patch(src/'websocket-v20.js', [
    # 1. jobComplete: interrupted short-circuit + rendering restore
    ('''  socket.on("jobComplete", function(data) {

    // Jobstats.js''',
     jobcomplete_head, 1),
    # 2. Defect 2: the walk-through readout no longer appends raw error text
    ("""        text.innerHTML = 'unavailable' + (data && data.error ? ' (' + data.error + ')' : '');""",
     """        text.innerHTML = 'unavailable' + (data && data.error ? ' \\u2014 ' + data.error : '');""", 1),
    # 3. §6.1 start hooks on both resume paths
    ("""          socket.emit('resumeLastJob', {""",
     """          if (typeof sblViewerJobStarted === 'function') { sblViewerJobStarted(); }
          socket.emit('resumeLastJob', {""", 1),
    ("""          socket.emit('resumeManualJob', {""",
     """          if (typeof sblViewerJobStarted === 'function') { sblViewerJobStarted(); }
          socket.emit('resumeManualJob', {""", 1),
    # 4. Defect 3: guided dialog labels the line-number domain
    ("""  var guidedDialog = Metro.dialog.create({
    clsDialog: 'dark',
    title: "<i class='fas fa-history'></i> Resume interrupted job",""",
     domain_block_fe + """
    clsDialog: 'dark',
    title: "<i class='fas fa-history'></i> Resume interrupted job",""", 1),
    ("""</b>. Three short steps, then one button:</p>" +
      assignBlock +""",
     """</b>. Three short steps, then one button:</p>" +
      domainBlock +
      assignBlock +""", 1),
    # 5. §6.1 status-mirror restore safety net
    ("""    laststatus = status;
    waitingForStatus = false;""",
     """    laststatus = status;
    waitingForStatus = false;
    // SBL v3.0 (design section 6.1 safety net): if the machine is no
    // longer running or paused, the rendering auto-suspend lifts even
    // if a jobComplete event was somehow missed. This never STARTS a
    // suspend — it only restores.
    if (status.comms && status.comms.connectionStatus != 3 && status.comms.connectionStatus != 4 && typeof sblViewerJobEnded === 'function') {
      sblViewerJobEnded();
    }""", 1),
    # 6. Defect 3 + Projects: recovery prompt domain note + project note
    ("""function showResumeRecoveryPrompt(cands, recoveredNote) {""",
     recovery_helpers, 1),
    ("""      "<p id='resumeRecoveryDetail'>It stopped at line <b>" + first.executed + "</b> of <b>" + first.total + "</b> (" + (first.pct || 0) + "% done).</p>" +""",
     """      "<p id='resumeRecoveryDetail'>It stopped at line <b>" + first.executed + "</b> of <b>" + first.total + "</b> (" + (first.pct || 0) + "% done).</p>" +
      resumeRecoveryDomainNote(first) +
      resumeRecoveryProjectNote() +""", 1),
    ("""        detail.innerHTML = "It stopped at line <b>" + cand.executed + "</b> of <b>" + cand.total + "</b> (" + (cand.pct || 0) + "% done).";""",
     """        detail.innerHTML = "It stopped at line <b>" + cand.executed + "</b> of <b>" + cand.total + "</b> (" + (cand.pct || 0) + "% done)." + resumeRecoveryDomainNote(cand);""", 1),
])

# =====================================================================
# main-v14.js — label, §6.1 start hook, Mini DRO toggle
# =====================================================================

patch(src/'main-v14.js', [
    ('var SBL_BUILD_LABEL = "Struck By Lightning v2.0.6";',
     'var SBL_BUILD_LABEL = "Struck By Lightning v3.0.0";', 1),
    ("""function runJobFile() {
  if (gcode) {""",
     """function runJobFile() {
  // SBL v3.0 (design section 6.1): streaming suspends 3D rendering
  // until the job ends (websocket.js restores it on jobComplete).
  // This also covers the surfacing wizard's generated run, which
  // enters through here; probing/jog/wizard setup moves never do.
  if (typeof sblViewerJobStarted === 'function') {
    sblViewerJobStarted();
  }
  if (gcode) {""", 1),
])

main14_text = (src/'main-v14.js').read_text(encoding='utf-8')
minidro_toggle = '''
// --- SBL Mini DRO toggle (main-v14, v3.0, Dec 11 2026) BEGIN -------
// The Mini DRO is a separate small always-on-top window owned by the
// Electron main process (index.js); this button just asks for it.
// Design section 6.2: X/Y/Z position + feed slider, nothing else.
function toggleMiniDro() {
  if (typeof socket !== 'undefined' && socket) {
    socket.emit('toggleMiniDro');
  }
}
// --- SBL Mini DRO toggle (main-v14, v3.0, Dec 11 2026) END ---------
'''
if 'function toggleMiniDro()' in main14_text:
    print('FAIL main-v14.js: toggleMiniDro already present')
    sys.exit(1)
(src/'main-v14.js').write_text(main14_text.rstrip('\n') + '\n' + minidro_toggle, encoding='utf-8')
print('appended toggleMiniDro to main-v14.js')

# =====================================================================
# viewer-v7.js — §6.1 auto-suspend
# =====================================================================

autosuspend_block = '''
// --- SBL 3D Rendering Auto-Suspend (viewer-v7, v3.0, Dec 11 2026) BEGIN ---
// Design section 6.1 (ruled Dec 11 2026): while a job is STREAMING,
// the 3D render loop suspends itself — the same GPU/CPU relief as
// the manual switch, but automatic, and it restores itself when the
// job ends (any end: finish, stop, alarm). The manual switch stays
// the operator's own choice and is never overridden: effective
// rendering = manual ON && not auto-suspended. websocket.js and
// main.js call sblViewerJobStarted() when a job starts streaming
// (fresh run, guided resume, manual resume — the surfacing wizard's
// generated run enters through runJobFile too) and
// sblViewerJobEnded() on every jobComplete, plus a status-mirror
// safety net. Short moves — jogging, probing, wizard setup — never
// pass through those hooks, so they never suspend.
var viewerAutoSuspended = false;

function viewerRenderingEffective() {
  return viewerRenderingEnabled && !viewerAutoSuspended;
}

function viewerAutoSuspendApplyUI() {
  var msg = document.getElementById('sblRenderingPausedMsg');
  if (msg) {
    msg.style.display = (viewerAutoSuspended && viewerRenderingEnabled) ? '' : 'none';
  }
}

function sblViewerJobStarted() {
  if (viewerAutoSuspended) {
    return;
  }
  viewerAutoSuspended = true;
  viewerAutoSuspendApplyUI();
  if (viewerRenderingEnabled) {
    printLog("<span class='fg-darkCobalt'>[ 3D Viewer ] </span><span class='fg-darkOrange'>Rendering paused while the job runs \\u2014 it restores itself when the job ends.</span>")
  }
}

function sblViewerJobEnded() {
  if (!viewerAutoSuspended) {
    return;
  }
  viewerAutoSuspended = false;
  viewerAutoSuspendApplyUI();
  if (viewerRenderingEnabled) {
    fixRenderSize();
    if (!viewerAnimLoopAlive && typeof renderer !== 'undefined' && renderer && !pauseAnimation) {
      animate();
    }
    printLog("<span class='fg-darkCobalt'>[ 3D Viewer ] </span><span class='fg-green'>Rendering restored \\u2014 the job has ended.</span>")
  }
}
// --- SBL 3D Rendering Auto-Suspend (viewer-v7, v3.0, Dec 11 2026) END ---
'''

patch(src/'viewer-v7.js', [
    # 1. auto-suspend block after the v2.0.5 toggle block
    ('// --- SBL 3D Rendering Toggle (viewer-v6, v2.0.5, Dec 11 2026) END ---',
     '// --- SBL 3D Rendering Toggle (viewer-v6, v2.0.5, Dec 11 2026) END ---\n' + autosuspend_block, 1),
    # 2. animate() gates on the EFFECTIVE state (manual && !auto)
    ("""  if (!viewerRenderingEnabled) {
    viewerAnimLoopAlive = false;
    return;
  }""",
     """  if (!viewerRenderingEffective()) {
    viewerAnimLoopAlive = false;
    return;
  }""", 1),
    # 3. manual re-enable must not restart the loop mid-job
    ("""    if (!viewerAnimLoopAlive && typeof renderer !== 'undefined' && renderer && !pauseAnimation) {
      animate();
    }
    printLog("<span class='fg-darkCobalt'>[ 3D Viewer ] </span><span class='fg-green'>Rendering ON</span>")""",
     """    if (!viewerAnimLoopAlive && !viewerAutoSuspended && typeof renderer !== 'undefined' && renderer && !pauseAnimation) {
      animate();
    }
    printLog("<span class='fg-darkCobalt'>[ 3D Viewer ] </span><span class='fg-green'>Rendering ON</span>")""", 1),
    # 4. manual toggle also refreshes the auto-suspend message
    ("""  var msg = document.getElementById('sblRenderingOffMsg');
  if (msg) {
    msg.style.display = viewerRenderingEnabled ? 'none' : '';
  }
}""",
     """  var msg = document.getElementById('sblRenderingOffMsg');
  if (msg) {
    msg.style.display = viewerRenderingEnabled ? 'none' : '';
  }
  viewerAutoSuspendApplyUI();
}""", 1),
])

# =====================================================================
# app-index-v29.html — stamps, Projects ribbon group, paused message
# =====================================================================

projects_group = '''                <span class="title">Control</span>
              </div>

              <div class="group">

                <button class="ribbon-button" onclick="openProjectsDialog()">
                  <span class="icon">
                    <i class="fas fa-folder-open"></i>
                  </span>
                  <span class="caption">Projects</span>
                </button>

                <button class="ribbon-button" onclick="toggleMiniDro()">
                  <span class="icon">
                    <i class="fas fa-crosshairs"></i>
                  </span>
                  <span class="caption">Mini<br>DRO</span>
                </button>

                <span class="title">Projects</span>
              </div>

              <div class="group">'''

patch(root/'app-index-v29.html', [
    ('title="Struck By Lightning build v2.0.6 - based on OpenBuilds CONTROL v1.0.390"',
     'title="Struck By Lightning build v3.0.0 - based on OpenBuilds CONTROL v1.0.390"', 1),
    ('>Struck By Lightning v2.0.6</span>', '>Struck By Lightning v3.0.0</span>', 1),
    ('''                <span class="title">Control</span>
              </div>

              <div class="group">''',
     projects_group, 1),
    ('''<div id="sblRenderingOffMsg" style="display: none; padding: 20px;" class="fg-darkCobalt">3D Rendering is OFF - the view is paused to keep the computer responsive during a carve. Machine control and job streaming are unaffected. Turn it back on with the <b>3D Rendering</b> switch below.</div>''',
     '''<div id="sblRenderingOffMsg" style="display: none; padding: 20px;" class="fg-darkCobalt">3D Rendering is OFF - the view is paused to keep the computer responsive during a carve. Machine control and job streaming are unaffected. Turn it back on with the <b>3D Rendering</b> switch below.</div>
                    <div id="sblRenderingPausedMsg" style="display: none; padding: 20px;" class="fg-darkCobalt">3D Rendering is paused while a job is running \\u2014 it restores itself when the job ends.</div>''', 1),
    ('  <script type="text/javascript" src="js/websocket.js"></script>',
     '  <script type="text/javascript" src="js/websocket.js"></script>\n  <script type="text/javascript" src="js/projects.js"></script>', 1),
])

# =====================================================================
# package-v3.0.json — version stamp
# =====================================================================

patch(src/'package-v3.0.json', [('"version": "2.0.6"', '"version": "3.0.0"', 1)])

print('ALL V3.0 PATCHES APPLIED')
