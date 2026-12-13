import pathlib, re, shutil, sys

root = pathlib.Path('/home/hatch/workspace/openbuilds')
src = root / 'src'

def copy(a, b):
    shutil.copyfile(a, b)
    print('copied', a, '->', b)

copy(src/'index-v20.js', src/'index-v21.js')
copy(src/'websocket-v18.js', src/'websocket-v19.js')
copy(src/'main-v10.js', src/'main-v11.js')
copy(root/'app-index-v25.html', root/'app-index-v26.html')
copy(src/'package-v2.3.json', src/'package-v2.4.json')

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

# ---------------- package + labels ----------------
patch(src/'package-v2.4.json', [('"version": "2.0.3"', '"version": "2.0.4"', 1)])
patch(src/'main-v11.js', [('var SBL_BUILD_LABEL = "Struck By Lightning v2.0.2";',
                            'var SBL_BUILD_LABEL = "Struck By Lightning v2.0.4";', 1)])
patch(root/'app-index-v26.html', [
    ('title="Struck By Lightning build v2.0.2 - based on OpenBuilds CONTROL v1.0.390"',
     'title="Struck By Lightning build v2.0.4 - based on OpenBuilds CONTROL v1.0.390"', 1),
    ('>Struck By Lightning v2.0.2</span>', '>Struck By Lightning v2.0.4</span>', 1),
])

# ---------------- backend: index-v21.js ----------------
manual_block = r'''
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
    elapsedBaseMs: 0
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

'''

patch(src/'index-v21.js', [
    # manual block inserted before resumeCaptureClear (right after the v2.0.2 block END marker)
    ("// --- Stopping Point + Writer Watchdog (index-v20, Dec 11 2026) END ---\n",
     "// --- Stopping Point + Writer Watchdog (index-v20, Dec 11 2026) END ---\n" + manual_block, 1),
    # prepare endpoint, right after the /runjob endpoint
    ("// File Post\napp.post('/upload', function(req, res) {",
     """// Manual-resume prepare (index-v21): the frontend uploads the exact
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
app.post('/upload', function(req, res) {""", 1),
    # point-at-line handler honours the manual source
    ("""        result = resumePointAtLine(resumeLoadQueueLinesCached(), data && data.line);""",
     """        var pointLines = (data && data.source === 'manual') ? manualResumeLines() : resumeLoadQueueLinesCached();
        if (!pointLines) {
          result = { error: 'manual resume file not prepared' };
        } else {
          result = resumePointAtLine(pointLines, data && data.line);
        }""", 1),
    # find-line handler honours the manual source
    ("""        result = resumeFindLines(resumeLoadQueueLinesCached(), data);""",
     """        var findLines = (data && data.source === 'manual') ? manualResumeLines() : resumeLoadQueueLinesCached();
        if (!findLines) {
          result = { candidates: [], total: 0, error: 'manual resume file not prepared' };
        } else {
          result = resumeFindLines(findLines, data);
        }""", 1),
    # manual resume socket event, after the resumeLastJob handler's close
    ("""    resumeLastJob(requestedLine, adoptIdentity, override);
  });""",
     """    resumeLastJob(requestedLine, adoptIdentity, override);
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
  });""", 1),
])

# ---------------- frontend: websocket-v19.js ----------------
patch(src/'websocket-v19.js', [
    # dialog source tracking in the stopping-point vars
    ("""var resumeDialogExecuted = 0;
var resumePointLast = null;""",
     """var resumeDialogExecuted = 0;
var resumeDialogSource = 'bank'; // 'bank' = recorded queue; 'manual' = loaded file prepared for a no-record resume (v2.0.4)
var resumeManualMeta = null;
var resumeManualPreparing = false;
var resumePointLast = null;""", 1),
    # guided dialog marks itself as the bank source
    ("""function resumeInterruptedJob() {
  // Opening this dialog by hand means the operator is handling the
  // recovery themselves — suppress the startup prompt for this session.
  resumePromptDismissed = true;""",
     """function resumeInterruptedJob() {
  // Opening this dialog by hand means the operator is handling the
  // recovery themselves — suppress the startup prompt for this session.
  resumePromptDismissed = true;
  resumeDialogSource = 'bank';""", 1),
    # point lookup carries the source
    ("""    socket.emit('resumePointAtLine', {
      line: typed
    });""",
     """    socket.emit('resumePointAtLine', {
      line: typed,
      source: resumeDialogSource
    });""", 1),
    # find-line lookup carries the source
    ("""  socket.emit('resumeFindLine', {
    x: pos.x,
    y: pos.y,
    z: pos.z
  });""",
     """  socket.emit('resumeFindLine', {
    x: pos.x,
    y: pos.y,
    z: pos.z,
    source: resumeDialogSource
  });""", 1),
])

# no-record warning: add the Yes path + manual dialog (bigger surgery, separate patch call)
ws = src/'websocket-v19.js'
text = ws.read_text(encoding='utf-8')
old_warn = """function showNoRecordedStopWarning(loadedNow, comms) {
  var fileBit = loadedNow ? " for <b>" + loadedNow + "</b>" : "";
  var hasList = comms && comms.resumeRecoveryList && comms.resumeRecoveryList.length > 0;
  var actions = [];
  if (hasList) {
    actions.push({
      caption: "Choose a recorded job",
      cls: "alert",
      onclick: function() {
        resumePromptShown = true;
        showResumeRecoveryPrompt(comms.resumeRecoveryList, comms.resumeRecovered);
      }
    });
  }
  actions.push({
    caption: "Close",
    cls: "js-dialog-close",
    onclick: function() {}
  });
  Metro.dialog.create({
    clsDialog: 'dark',
    title: "<i class='fas fa-exclamation-triangle'></i> No recorded stop",
    content: "<p style='font-size: 1.1em;'>We didn't record a stop" + fileBit + ".</p>" +
      "<p>Resume picks up from a position the program recorded when a job stopped. This file has no recorded position, so there is nothing to resume from — running it means starting it from the beginning with <b>Run Job</b>.</p>" +
      "<p><b>Are you sure this is the file you meant?</b></p>",
    actions: actions
  });
}"""
new_warn = """function showNoRecordedStopWarning(loadedNow, comms) {
  var fileBit = loadedNow ? " for <b>" + loadedNow + "</b>" : "";
  var hasList = comms && comms.resumeRecoveryList && comms.resumeRecoveryList.length > 0;
  var actions = [];
  if (loadedNow) {
    actions.push({
      caption: "Yes \\u2014 use this file",
      cls: "alert",
      onclick: function() {
        Metro.dialog.close(warnDialog);
        prepareManualResume(loadedNow);
      }
    });
  }
  if (hasList) {
    actions.push({
      caption: "Choose a recorded job",
      cls: "",
      onclick: function() {
        Metro.dialog.close(warnDialog);
        resumePromptShown = true;
        showResumeRecoveryPrompt(comms.resumeRecoveryList, comms.resumeRecovered);
      }
    });
  }
  actions.push({
    caption: "Close",
    cls: "js-dialog-close",
    onclick: function() {}
  });
  var warnDialog = Metro.dialog.create({
    clsDialog: 'dark',
    title: "<i class='fas fa-exclamation-triangle'></i> No recorded stop",
    content: "<p style='font-size: 1.1em;'>We didn't record a stop" + fileBit + ".</p>" +
      "<p>Resume normally picks up from a position the program recorded when a job stopped. This file has no recorded position on this computer, and <b>Run Job</b> would start it from the beginning.</p>" +
      "<p><b>Are you sure this is the file you meant?</b> If it is, choose <b>Yes \\u2014 use this file</b>: the program prepares the loaded copy and walks you through a manual pickup \\u2014 home the machine, keep your work zeros, then choose the pickup line or find it from where the cut stopped. Nothing runs until you confirm the pickup.</p>",
    actions: actions
  });
}

// --- Manual resume for a file with no recorded stop (websocket-v19,
// v2.0.4) ------------------------------------------------------------
// The operator confirmed the loaded file in the warning above. Upload
// that exact loaded copy to the backend so its stopping-point readout,
// reverse lookup, and resume plan all work on the same lines the
// editor holds. Large files live in the page-global `gcode` (main.js);
// smaller ones are read back out of the editor.
function resumeLoadedFileText() {
  try {
    if (typeof gcode !== 'undefined' && typeof gcode === 'string' && gcode.length) {
      return gcode;
    }
    if (typeof editor !== 'undefined' && editor) {
      return editor.getValue();
    }
  } catch (resumeTextErr) {}
  return '';
}

function prepareManualResume(loadedNow) {
  if (resumeManualPreparing) {
    return;
  }
  var text = resumeLoadedFileText();
  if (!text) {
    Metro.dialog.create({
      clsDialog: 'dark',
      title: "<i class='fas fa-exclamation-triangle'></i> No file loaded",
      content: "<p>The program could not read a loaded G-code file to prepare. Load the file first, then open <b>Resume Job</b> again.</p>",
      actions: [{ caption: "Close", cls: "js-dialog-close", onclick: function() {} }]
    });
    return;
  }
  resumeManualPreparing = true;
  var formData = new FormData();
  var blob = new Blob([text], { type: 'text/plain' });
  formData.append('file', new File([blob], 'upload.gcode'));
  formData.append('fileName', loadedNow || ((typeof loadedFileName !== 'undefined') ? loadedFileName : ''));
  formData.append('fileSize', String(blob.size || ((typeof loadedFileSize !== 'undefined') ? loadedFileSize : 0)));
  var xhr = new XMLHttpRequest();
  xhr.onload = function() {
    resumeManualPreparing = false;
    var resp = null;
    try {
      resp = JSON.parse(xhr.responseText || '{}');
    } catch (parseErr) {}
    if (xhr.status === 200 && resp && resp.ok) {
      resumeManualMeta = resp;
      showManualResumeDialog();
    } else {
      Metro.dialog.create({
        clsDialog: 'dark',
        title: "<i class='fas fa-exclamation-triangle'></i> Could not prepare the file",
        content: "<p>The manual resume could not be prepared" + ((resp && resp.error) ? ": <b>" + resp.error + "</b>" : "") + ". Nothing was run.</p>",
        actions: [{ caption: "Close", cls: "js-dialog-close", onclick: function() {} }]
      });
    }
  };
  xhr.onerror = function() {
    resumeManualPreparing = false;
    Metro.dialog.create({
      clsDialog: 'dark',
      title: "<i class='fas fa-exclamation-triangle'></i> Could not prepare the file",
      content: "<p>The program could not reach its own backend to prepare the manual resume. Nothing was run.</p>",
      actions: [{ caption: "Close", cls: "js-dialog-close", onclick: function() {} }]
    });
  };
  xhr.open('POST', '/manualresume/prepare', true);
  xhr.send(formData);
  printLog("<span class='fg-orange'>[ Manual Resume ]</span><span class='fg-darkGray'> Preparing the loaded file for a manual pickup\\u2026</span>");
}

function showManualResumeDialog() {
  resumeDialogSource = 'manual';
  var meta = resumeManualMeta || {};
  var fileName = meta.fileName || 'the loaded file';
  var total = meta.total || 0;
  resumeDialogExecuted = total; // no recorded stop: any line up to the end of the file may be chosen
  var manualDialog = Metro.dialog.create({
    clsDialog: 'dark',
    title: "<i class='fas fa-history'></i> Manual resume \\u2014 no recorded stop",
    content: "<p><b>" + fileName + "</b> has no recorded stop on this computer. You confirmed this is the file. The program prepared <b>" + total + "</b> executable lines from the loaded copy \\u2014 <b>nothing has run yet</b>.</p>" +
      "<div style='border: 2px solid #c0392b; padding: 8px; margin-bottom: 8px;'><b>Step 1 \\u2014 Re-home the machine.</b> After a stop, reset or power loss the controller has lost its position. <button type='button' onclick='resumeGuidedHome()'>Home the machine now</button><br/>" +
      "<input type='checkbox' id='resumeStepHome' /> <label for='resumeStepHome'>The machine has been homed since the stop</label></div>" +
      "<div style='border: 2px solid #2980b9; padding: 8px; margin-bottom: 8px;'><b>Step 2 \\u2014 Work zeros.</b> Your work zeros are saved in the controller \\u2014 <b>do NOT re-zero</b>. Re-zero Z only if you changed the tool, and leave XY exactly as it was.<br/>" +
      "<input type='checkbox' id='resumeStepZeros' /> <label for='resumeStepZeros'>Understood \\u2014 zeros untouched (Z re-zeroed only if I changed the tool)</label></div>" +
      "<div style='border: 2px solid #27ae60; padding: 8px;'><b>Step 3 \\u2014 Pickup line.</b> Type the line where the cut stopped, or find it from the tool position below.<br/>" +
      "<label for='resumeLineInput'>Pick up from line:</label> " +
      "<input type='number' id='resumeLineInput' min='1' step='1' style='width: 110px;' oninput='resumeManualLineChanged()' /> " +
      "<small>(the job restarts <b>10 lines earlier</b> than the number entered, so the tool re-cuts a short overlap instead of leaving a gap at the seam)</small></div>" +
      "<div style='border: 2px solid #8e44ad; padding: 8px; margin-top: 8px;'><b>Stopping point \\u2014 check the pickup against the piece.</b><br/>" +
      "Approx. tool position at the line above: <b id='resumePointText'>choose a line first</b><br/>" +
      "<button type='button' id='resumePointMoveBtn' onclick='resumeMoveToPoint()'>Lift Z, move X/Y to this point</button> " +
      "<small>Lifts Z to the file's safe height first, then moves <b>X, then Y</b> \\u2014 axis by axis. Z is never lowered, so you can see whether this line matches where the cut stopped.</small></div>" +
      "<div style='border: 2px solid #16a085; padding: 8px; margin-top: 8px;'><b>Find the line from the piece:</b> move the carriage by hand (or jog) until the tool sits where the cut visibly stopped, then let the program find the line for that spot:<br/>" +
      "<button type='button' onclick='resumeFindLineFromPosition()'>Find line from current position</button>" +
      "<div id='resumeFindResults' style='margin-top: 6px;'></div></div>" +
      "<p>On resume, the tool re-enters at the <b>last safe retract</b> at or before the pickup line: spindle and feed are restored, Z lifts to the file's safe height, then it moves <b>X, then Y, then Z down</b> \\u2014 axis by axis \\u2014 and the program continues from there. If the pass ran a long way without lifting the tool, it re-enters <b>the groove it already cut</b> at the pickup line instead.</p>" +
      "<p id='resumeGuidedError' style='color: #e74c3c; font-weight: bold;'></p>",
    actions: [{
        caption: "Resume Job",
        cls: "alert",
        onclick: function() {
          var err = '';
          var homeBox = document.getElementById('resumeStepHome');
          var zeroBox = document.getElementById('resumeStepZeros');
          if (!homeBox || !homeBox.checked) {
            err = 'Step 1 first: home the machine, then tick its confirmation.';
          } else if (!zeroBox || !zeroBox.checked) {
            err = 'Step 2: confirm the work-zero note before resuming.';
          }
          var typed = parseInt($('#resumeLineInput').val(), 10);
          if (!err && (isNaN(typed) || typed < 1)) {
            err = 'Step 3: enter the pickup line, or use "Find line from current position" and click a match.';
          }
          if (!err && total && typed > total) {
            err = 'That line is past the end of the file (' + total + ' lines).';
          }
          if (err) {
            $('#resumeGuidedError').text(err);
            return;
          }
          var pickup = Math.max(1, typed - 10);
          lastJobStartTime = new Date().getTime();
          socket.emit('resumeManualJob', {
            lineNumber: pickup,
            fileName: fileName,
            fileSize: meta.fileSize || 0
          });
          Metro.dialog.close(manualDialog);
        }
      },
      {
        caption: "Cancel",
        cls: "js-dialog-close",
        onclick: function() {}
      }
    ]
  });
}

function resumeManualLineChanged() {
  resumePointLineChanged();
}"""
if text.count(old_warn) != 1:
    print('FAIL websocket-v19: no-record warning block not found exactly once')
    sys.exit(1)
text = text.replace(old_warn, new_warn)
ws.write_text(text, encoding='utf-8')
print('patched websocket-v19.js (warning + manual dialog)')
print('ALL PATCHES APPLIED')
