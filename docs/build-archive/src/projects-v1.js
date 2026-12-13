// --- Projects + Carve Database (projects-v1, v3.0, Dec 11 2026) BEGIN ---
//
// SBL Control v3.0 — Projects + Carve Database UI (main window).
// Deployed as app/js/projects.js.
//
// A Project is one proven job: every step file kept in one folder, the
// program remembers each step's status and times, and Carve Again runs a
// repeat without reopening the CAM program. "The program asks; the
// program remembers."
//
// Server contract (socket events, fixed — do not invent others):
//   projectsGetConfig / projectsConfig, projectsPickRoot, projectsSetRoot,
//   projectsList / projectsListResult, projectsPhoto / projectsPhotoResult,
//   projectsPickStepFiles / projectsStepFilesPicked,
//   projectsPickPhoto / projectsPhotoPicked,
//   projectsCreate / projectsCreateResult,
//   projectsOpen / projectsOpenResult, projectsAcceptStep,
//   projectsDeclineStep, projectsSetZZero,
//   projectsStartRun / projectsStartRunResult,
//   projectsLoadStep -> (server emits 'gcodeupload') -> projectsStepLoaded,
//   projectsStepStarted, projectsArmWizardCapture / projectsWizardStepSaved.

// Local HTML escaper: reuse the websocket.js global when it is present.
function prjEsc(s) {
  if (typeof escapeHTML === 'function') {
    return escapeHTML(s === null || s === undefined ? '' : String(s));
  }
  return String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function prjLog(html) {
  if (typeof printLog === 'function') {
    printLog(html);
  }
}

function prjEmit(eventName, payload) {
  if (typeof socket === 'undefined' || !socket) {
    prjLog('<span class="fg-red">Projects: not connected to the server.</span>');
    return false;
  }
  if (payload === undefined) {
    socket.emit(eventName);
  } else {
    socket.emit(eventName, payload);
  }
  return true;
}

// --- Projects state ---
var prjConfig = null; // {projectsRoot, dbReady}
var prjView = ''; // '', 'loading', 'setup', 'browser', 'new', 'project', 'carve', 'message'
var prjDialog = null; // current Metro dialog element
var prjFilters = { query: '', kind: '', species: '' };
var prjListData = [];
var prjCurrent = null; // full manifest object from projectsOpenResult
var prjMismatches = [];
var prjNewSteps = []; // [{name, path, toolNote}]
var prjNewPhotoPath = null;
var prjCarve = null; // {id, name, requiredBlank, zZeroReference, provenSpecies, units, flattened, flattenedAnswered, runNumber}
var prjPendingStep = null; // {id, order} waiting on projectsStepLoaded

function prjCloseDialog() {
  if (prjDialog) {
    try {
      Metro.dialog.close(prjDialog);
    } catch (e) {
      // dialog already gone
    }
    prjDialog = null;
  }
}

function prjShowDialog(title, content, actions) {
  prjCloseDialog();
  if (!actions || !actions.length) {
    actions = [{
      caption: 'Close',
      cls: 'js-dialog-close',
      onclick: function() {}
    }];
  }
  prjDialog = Metro.dialog.create({
    clsDialog: 'dark',
    title: title,
    content: content,
    width: 720,
    actions: actions
  });
  return prjDialog;
}

function prjUnitsOf(p) {
  if (p && p.requiredBlank && p.requiredBlank.units) {
    return p.requiredBlank.units;
  }
  if (p && p.finishedSize && p.finishedSize.units) {
    return p.finishedSize.units;
  }
  return 'in';
}

function prjFmtBlank(rb, units) {
  if (!rb) {
    return '';
  }
  var u = rb.units || units || 'in';
  return rb.l + ' \u00D7 ' + rb.w + ' ' + u + ', thicker than ' + rb.tMin + ' ' + u;
}

function prjFmtFinished(fs) {
  if (!fs) {
    return '';
  }
  var u = fs.units || 'in';
  return fs.l + ' \u00D7 ' + fs.w + ' \u00D7 ' + fs.t + ' ' + u;
}

function prjZZeroText(z) {
  if (z === 'wasteboard') {
    return 'Z was zeroed off the wasteboard';
  }
  if (z === 'material-top') {
    return 'Z was zeroed off the top of the material';
  }
  return '';
}

function prjFmtDate(d) {
  if (!d) {
    return 'never';
  }
  var dt = new Date(d);
  if (isNaN(dt.getTime())) {
    return String(d);
  }
  return dt.toLocaleDateString() + ' ' + dt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function prjFmtSeconds(s) {
  if (s === null || s === undefined || s === '' || isNaN(s)) {
    return '\u2014';
  }
  s = Math.round(parseFloat(s));
  var h = Math.floor(s / 3600);
  var m = Math.floor((s % 3600) / 60);
  var sec = s % 60;
  if (h > 0) {
    return h + 'h ' + m + 'm';
  }
  if (m > 0) {
    return m + 'm ' + sec + 's';
  }
  return sec + 's';
}

function prjStepFinished(step) {
  var st = String(step.status || '').toLowerCase().replace(/\s+/g, '-');
  return st === 'done' || st === 'completed' || st === 'complete' || st === 'finished';
}

function prjStepPending(step) {
  var st = String(step.status || '').toLowerCase().replace(/\s+/g, '-');
  return st === 'not-started' || st === 'stopped' || st === 'notstarted' || st === '';
}

function prjFindInList(id) {
  for (var i = 0; i < prjListData.length; i++) {
    if (String(prjListData[i].id) === String(id)) {
      return prjListData[i];
    }
  }
  return null;
}

// --- Entry point (ribbon button) ---
function openProjectsDialog() {
  prjRegisterHandlers();
  prjView = 'loading';
  prjShowDialog("<i class='fas fa-folder-open'></i> Projects",
    "<p>Loading the Projects library\u2026</p>");
  prjEmit('projectsGetConfig');
}

// --- Setup view (no library root chosen yet) ---
function prjRenderSetup() {
  prjView = 'setup';
  var html = '';
  html += "<p>The Projects library lives in a plain folder <b>you</b> pick \u2014 a folder of proven jobs, each one kept whole: every step file, its times, and its record in the Carve Database.</p>";
  html += "<p>Pick a folder somewhere of your own (for example on your data drive) \u2014 <b>not</b> inside the program's own folders, so program updates never touch your jobs.</p>";
  html += "<p><button class='button primary' onclick='prjPickRoot()'><i class='fas fa-folder-open'></i> Choose folder\u2026</button></p>";
  html += "<hr class='thin'/>";
  html += "<p>Or type the full path of a folder:</p>";
  html += "<div class='row'><div class='cell-md-9'><input type='text' id='prjRootPath' placeholder='e.g. F:\\SBL Projects' style='width:100%'/></div>";
  html += "<div class='cell-md-3'><button class='button' onclick='prjSetRootTyped()' style='width:100%'>Set folder</button></div></div>";
  prjShowDialog("<i class='fas fa-folder-open'></i> Projects \u2014 Set up the library", html);
}

function prjPickRoot() {
  prjEmit('projectsPickRoot');
}

function prjSetRootTyped() {
  var p = $('#prjRootPath').val();
  if (p) {
    p = $.trim(p);
  }
  if (!p) {
    prjLog('<span class="fg-red">Projects: type a folder path first, or use Choose folder.</span>');
    return;
  }
  prjEmit('projectsSetRoot', { path: p });
}

// --- Browser view ---
function prjRenderBrowser() {
  prjView = 'browser';
  var html = '';
  html += "<div class='row' style='margin-bottom:6px'>";
  html += "<div class='cell-md-4'><input type='text' id='prjSearchQuery' placeholder='Search name / description' value='" + prjEsc(prjFilters.query) + "' style='width:100%'/></div>";
  html += "<div class='cell-md-2'><select id='prjSearchKind' style='width:100%'>";
  html += "<option value=''" + (prjFilters.kind === '' ? ' selected' : '') + ">All kinds</option>";
  html += "<option value='board'" + (prjFilters.kind === 'board' ? ' selected' : '') + ">Board</option>";
  html += "<option value='sign'" + (prjFilters.kind === 'sign' ? ' selected' : '') + ">Sign</option>";
  html += "<option value='plaque'" + (prjFilters.kind === 'plaque' ? ' selected' : '') + ">Plaque</option>";
  html += "</select></div>";
  html += "<div class='cell-md-3'><input type='text' id='prjSearchSpecies' placeholder='Species filter' value='" + prjEsc(prjFilters.species) + "' style='width:100%'/></div>";
  html += "<div class='cell-md-3'><button class='button primary' onclick='prjDoSearch()' style='width:100%'><i class='fas fa-search'></i> Search</button></div>";
  html += "</div>";
  html += "<div class='row' style='margin-bottom:6px'><div class='cell-md-6'>";
  html += "<button class='button success' onclick='prjNewProject()'><i class='fas fa-plus'></i> New Project</button> ";
  html += "<button class='button' onclick='prjDoSearch()'><i class='fas fa-sync'></i> Refresh</button>";
  html += "</div><div class='cell-md-6' style='text-align:right'><small>Library: " + prjEsc(prjConfig && prjConfig.projectsRoot ? prjConfig.projectsRoot : '') + "</small></div></div>";
  html += "<div id='prjListBody'><p>Loading projects\u2026</p></div>";
  prjShowDialog("<i class='fas fa-folder-open'></i> Projects + Carve Database", html);
  prjRequestList();
}

function prjRequestList() {
  prjEmit('projectsList', {
    query: prjFilters.query,
    kind: prjFilters.kind,
    species: prjFilters.species
  });
}

function prjDoSearch() {
  var q = $('#prjSearchQuery').val();
  var k = $('#prjSearchKind').val();
  var sp = $('#prjSearchSpecies').val();
  prjFilters.query = q ? $.trim(q) : '';
  prjFilters.kind = k || '';
  prjFilters.species = sp ? $.trim(sp) : '';
  var body = $('#prjListBody');
  if (body.length) {
    body.html('<p>Loading projects\u2026</p>');
  }
  prjRequestList();
}

function prjRenderListRows() {
  var body = $('#prjListBody');
  if (!body.length) {
    return;
  }
  if (!prjListData.length) {
    body.html("<p>No projects found. Click <b>New Project</b> to record a proven job.</p>");
    return;
  }
  var html = '';
  for (var i = 0; i < prjListData.length; i++) {
    var p = prjListData[i];
    html += "<div style='border-bottom:1px solid #555; padding:8px 2px'>";
    html += "<div class='row'><div class='cell-md-2' style='text-align:center'>";
    if (p.photoFile) {
      html += "<img id='prjThumb_" + prjEsc(p.id) + "' alt='' style='max-width:64px; max-height:64px'/>";
    } else {
      html += "<i class='fas fa-image' style='font-size:28px; opacity:0.35'></i>";
    }
    html += "</div><div class='cell-md-7'>";
    html += "<b>" + (p.starred ? "<i class='fas fa-star fg-yellow'></i> " : '') + prjEsc(p.name) + "</b> ";
    html += "<small>(" + prjEsc(p.id) + ")</small><br/>";
    html += "<small>" + prjEsc(p.kind || '') + (p.species ? ' \u00B7 ' + prjEsc(p.species) : '') + (p.finishedSize ? ' \u00B7 Finished: ' + prjEsc(prjFmtFinished(p.finishedSize)) : '') + "</small><br/>";
    html += "<small>Runs: " + prjEsc(p.runCount || 0) + " \u00B7 Last run: " + prjEsc(prjFmtDate(p.lastRunDate)) + "</small>";
    html += "</div><div class='cell-md-3' style='text-align:right'>";
    html += "<button class='button primary' onclick='prjOpenByIndex(" + i + ")' style='margin-bottom:4px'>Open</button><br/>";
    html += "<button class='button success' onclick='prjCarveByIndex(" + i + ")'>Carve Again</button>";
    html += "</div></div></div>";
  }
  body.html(html);
  // Lazily fetch a thumbnail for each row that has a photo.
  for (var j = 0; j < prjListData.length; j++) {
    if (prjListData[j].photoFile) {
      prjEmit('projectsPhoto', { id: prjListData[j].id });
    }
  }
}

// --- Open / project view ---
function prjOpenByIndex(i) {
  if (prjListData[i]) {
    prjOpenProject(prjListData[i].id);
  }
}

function prjCarveByIndex(i) {
  if (prjListData[i]) {
    prjCarveAgain(prjListData[i].id);
  }
}

function prjOpenProject(id) {
  prjEmit('projectsOpen', { id: id });
}

function prjMismatchFor(order) {
  for (var i = 0; i < prjMismatches.length; i++) {
    if (prjMismatches[i].order === order) {
      return prjMismatches[i];
    }
  }
  return null;
}

function prjRenderProject() {
  var p = prjCurrent;
  if (!p) {
    return;
  }
  prjView = 'project';
  var units = prjUnitsOf(p);
  var html = '';
  html += "<h4 style='margin-top:0'>" + (p.starred ? "<i class='fas fa-star fg-yellow'></i> " : '') + prjEsc(p.name) + " <small>(" + prjEsc(p.id) + ")</small></h4>";
  if (p.description) {
    html += "<p>" + prjEsc(p.description) + "</p>";
  }
  html += "<p><small>" + prjEsc(p.kind || '') + (p.species ? ' \u00B7 Proven in: ' + prjEsc(p.species) : '') + (p.finishedSize ? ' \u00B7 Finished: ' + prjEsc(prjFmtFinished(p.finishedSize)) : '') + "</small></p>";
  if (p.photo) {
    html += "<p><img id='prjThumb_" + prjEsc(p.id) + "' alt='' style='max-width:128px; max-height:128px'/></p>";
  }
  // Required blank — prominent.
  html += "<div style='border:1px solid #888; padding:8px; margin-bottom:8px'><b>Requires a blank of " + prjEsc(prjFmtBlank(p.requiredBlank, units)) + "</b></div>";
  // Z-zero reference — prominent, or forced choice when missing.
  if (p.zZeroReference) {
    html += "<div style='border:1px solid #888; padding:8px; margin-bottom:8px'><b>" + prjEsc(prjZZeroText(p.zZeroReference)) + "</b></div>";
  } else {
    html += "<div style='border:1px solid #c00; padding:8px; margin-bottom:8px'>";
    html += "<b class='fg-red'>No Z-zero reference is recorded for this project.</b><br/>";
    html += "Where was Z zeroed when this job was proven? This must be set before anything runs.<br/><br/>";
    html += "<button class='button primary' onclick='prjSetZZero(\"wasteboard\")'>Z was zeroed off the wasteboard</button> ";
    html += "<button class='button primary' onclick='prjSetZZero(\"material-top\")'>Z was zeroed off the top of the material</button>";
    html += "</div>";
  }
  // Changed-file warnings.
  if (prjMismatches && prjMismatches.length) {
    html += "<div style='border:1px solid #c00; padding:8px; margin-bottom:8px'>";
    html += "<b class='fg-red'><i class='fas fa-exclamation-triangle'></i> Files changed since this project was saved:</b>";
    for (var i = 0; i < prjMismatches.length; i++) {
      var mm = prjMismatches[i];
      html += "<div style='margin-top:6px'>Step " + prjEsc(mm.order) + " (" + prjEsc(mm.name) + ") has changed since this project was saved. ";
      html += "<button class='button warning' onclick='prjAcceptStep(" + prjEsc(mm.order) + ")'>Accept the changed file</button> ";
      html += "<button class='button' onclick='prjDeclineStep(" + prjEsc(mm.order) + ")'>Keep it blocked</button></div>";
    }
    html += "</div>";
  }
  // Steps table.
  html += "<table class='table dark' style='width:100%'><thead><tr><th>#</th><th>Step</th><th>Bit</th><th>Status</th><th>Last run</th><th>Total</th></tr></thead><tbody>";
  var steps = p.steps || [];
  for (var s = 0; s < steps.length; s++) {
    var st = steps[s];
    html += "<tr><td>" + prjEsc(st.order) + "</td>";
    html += "<td>" + prjEsc(st.name) + "</td>";
    html += "<td>" + prjEsc(st.toolNote || '\u2014') + "</td>";
    if (st.hashBlocked) {
      html += "<td><b class='fg-red'>BLOCKED</b></td>";
    } else {
      html += "<td>" + prjEsc(st.status || 'not-started') + "</td>";
    }
    html += "<td>" + prjEsc(prjFmtSeconds(st.lastRunSeconds)) + "</td>";
    html += "<td>" + prjEsc(prjFmtSeconds(st.totalSeconds)) + "</td></tr>";
  }
  html += "</tbody></table>";
  if (p.runs && p.runs.length) {
    var last = p.runs[p.runs.length - 1];
    html += "<p><small>Runs on record: " + p.runs.length + " \u00B7 Last: run " + prjEsc(last.run) + " on " + prjEsc(prjFmtDate(last.date)) + ", " + prjEsc(prjFmtSeconds(last.totalSeconds)) + (last.completed ? ", completed" : ", not completed") + "</small></p>";
  }
  if (p.zZeroReference) {
    html += "<p>";
    html += "<button class='button primary' onclick='prjRunNextStep()'><i class='fas fa-play'></i> Run Next Step</button> ";
    html += "<button class='button success' onclick='prjCarveAgainCurrent()'>Carve Again</button> ";
    html += "<button class='button' onclick='prjRenderBrowser()'>Back to list</button>";
    html += "</p>";
  } else {
    html += "<p><button class='button' onclick='prjRenderBrowser()'>Back to list</button></p>";
  }
  prjShowDialog("<i class='fas fa-folder-open'></i> Project", html);
  if (p.photo) {
    prjEmit('projectsPhoto', { id: p.id });
  }
}

function prjSetZZero(ref) {
  if (!prjCurrent) {
    return;
  }
  prjEmit('projectsSetZZero', { id: prjCurrent.id, zZeroReference: ref });
}

function prjAcceptStep(order) {
  if (!prjCurrent) {
    return;
  }
  var ok = window.confirm('Accept the changed file for step ' + order + '?\n\nAccepting clears that step\'s resume point \u2014 the saved stop position for the old file no longer applies.');
  if (!ok) {
    return;
  }
  prjEmit('projectsAcceptStep', { id: prjCurrent.id, order: order });
}

function prjDeclineStep(order) {
  if (!prjCurrent) {
    return;
  }
  prjEmit('projectsDeclineStep', { id: prjCurrent.id, order: order });
}

// --- Running steps ---
function prjLoadStep(id, order) {
  prjPendingStep = { id: id, order: order };
  prjEmit('projectsLoadStep', { id: id, order: order });
}

function prjConfirmAndLoadStep(id, step) {
  prjView = 'message';
  var html = "<p>Next step: <b>" + prjEsc(step.name) + "</b>. Bit for this step: <b>" + prjEsc(step.toolNote ? step.toolNote : 'not recorded') + "</b>. Run it?</p>";
  prjShowDialog("<i class='fas fa-wrench'></i> Tool change", html, [{
    caption: 'Run it',
    cls: 'success',
    onclick: function() {
      prjLoadStep(id, step.order);
    }
  }, {
    caption: 'Not yet',
    cls: 'js-dialog-close',
    onclick: function() {
      if (prjCurrent) {
        prjRenderProject();
      }
    }
  }]);
}

function prjRunNextStep() {
  var p = prjCurrent;
  if (!p || !p.steps) {
    return;
  }
  var steps = p.steps.slice(0);
  steps.sort(function(a, b) { return a.order - b.order; });
  var alreadyFlattened = !!(prjCarve && String(prjCarve.id) === String(p.id) && prjCarve.flattened);
  var candidate = null;
  var anyCompletedBefore = false;
  var blockedNote = null;
  for (var i = 0; i < steps.length; i++) {
    var st = steps[i];
    if (prjStepFinished(st)) {
      anyCompletedBefore = true;
      continue;
    }
    if (!prjStepPending(st)) {
      continue;
    }
    if (st.hashBlocked) {
      blockedNote = st;
      continue;
    }
    if (alreadyFlattened && /flatten|surface/i.test(st.name || '')) {
      continue; // this run already flattened the blank
    }
    candidate = st;
    break;
  }
  if (!candidate) {
    if (blockedNote) {
      prjLog('<span class="fg-red">Projects: step ' + prjEsc(blockedNote.order) + ' (' + prjEsc(blockedNote.name) + ') is BLOCKED \u2014 its file changed. Accept or replace it before running.</span>');
    } else {
      prjLog('Projects: no step left to run in "' + prjEsc(p.name) + '".');
    }
    return;
  }
  if (anyCompletedBefore) {
    prjConfirmAndLoadStep(p.id, candidate);
  } else {
    prjLoadStep(p.id, candidate.order);
  }
}

// --- New Project intake ---
function prjNewProject() {
  prjView = 'new';
  prjNewSteps = [];
  prjNewPhotoPath = null;
  var html = '';
  html += "<div id='prjNewError' class='fg-red' style='margin-bottom:6px'></div>";
  html += "<div class='row'><div class='cell-md-8'><label>Project name *</label><input type='text' id='prjNewName' style='width:100%'/></div>";
  html += "<div class='cell-md-4'><label>Kind *</label><select id='prjNewKind' style='width:100%'>";
  html += "<option value='' selected>Choose\u2026</option><option value='board'>Board</option><option value='sign'>Sign</option><option value='plaque'>Plaque</option></select></div></div>";
  html += "<label>Description</label><input type='text' id='prjNewDesc' style='width:100%'/>";
  html += "<div class='row'><div class='cell-md-6'><label>Species (as proven) *</label><input type='text' id='prjNewSpecies' style='width:100%'/></div>";
  html += "<div class='cell-md-6'><label>&nbsp;</label><div><input type='checkbox' id='prjNewStarred'/> <label for='prjNewStarred' style='display:inline'>Starred (favourite)</label></div></div></div>";
  html += "<label>Finished size (inches) *</label><div class='row'>";
  html += "<div class='cell-md-4'><input type='number' step='any' min='0' id='prjNewFL' placeholder='Length' style='width:100%'/></div>";
  html += "<div class='cell-md-4'><input type='number' step='any' min='0' id='prjNewFW' placeholder='Width' style='width:100%'/></div>";
  html += "<div class='cell-md-4'><input type='number' step='any' min='0' id='prjNewFT' placeholder='Thickness' style='width:100%'/></div></div>";
  html += "<label>Blank override (optional)</label><div class='row'>";
  html += "<div class='cell-md-4'><input type='number' step='any' min='0' id='prjNewBL' placeholder='Blank length' style='width:100%'/></div>";
  html += "<div class='cell-md-4'><input type='number' step='any' min='0' id='prjNewBW' placeholder='Blank width' style='width:100%'/></div>";
  html += "<div class='cell-md-4'><input type='number' step='any' min='0' id='prjNewBT' placeholder='Blank min thickness' style='width:100%'/></div></div>";
  html += "<small>Leave blank to use the default: finished size + 1 in each way, and thicker than the finished thickness.</small>";
  html += "<div class='row'><div class='cell-md-6'><label>Z-zero reference *</label><select id='prjNewZZero' style='width:100%'>";
  html += "<option value='' selected>Choose where Z was zeroed\u2026</option>";
  html += "<option value='wasteboard'>Off the wasteboard</option>";
  html += "<option value='material-top'>Off the top of the material</option></select></div>";
  html += "<div class='cell-md-6'><label>Photo (optional)</label><br/><button class='button' onclick='prjPickPhoto()'>Choose photo\u2026</button> <span id='prjNewPhotoLabel'><small>none</small></span></div></div>";
  html += "<hr class='thin'/><label>Steps (in run order) *</label>";
  html += "<div id='prjNewStepsList'><p><small>No steps yet.</small></p></div>";
  html += "<button class='button' onclick='prjPickStepFiles()'><i class='fas fa-plus'></i> Add step files\u2026</button>";
  html += "<hr class='thin'/><p><button class='button success' onclick='prjSubmitNewProject()'><i class='fas fa-save'></i> Create Project</button> ";
  html += "<button class='button' onclick='prjRenderBrowser()'>Cancel</button></p>";
  prjShowDialog("<i class='fas fa-plus'></i> New Project", html);
}

function prjNewError(msg) {
  var el = $('#prjNewError');
  if (el.length) {
    el.html(prjEsc(msg));
  } else {
    prjLog('<span class="fg-red">Projects: ' + prjEsc(msg) + '</span>');
  }
}

function prjStepNameFromPath(path) {
  var base = String(path).split(/[\\\/]/).pop() || '';
  base = base.replace(/\.[^.]*$/, '');
  base = base.replace(/^\d+\s*-\s*/, '');
  return base;
}

function prjSyncNewStepsFromDom() {
  for (var i = 0; i < prjNewSteps.length; i++) {
    var n = $('#prjStepName_' + i);
    var t = $('#prjStepTool_' + i);
    if (n.length) {
      prjNewSteps[i].name = n.val();
    }
    if (t.length) {
      prjNewSteps[i].toolNote = t.val();
    }
  }
}

function prjRenderNewSteps() {
  var box = $('#prjNewStepsList');
  if (!box.length) {
    return;
  }
  if (!prjNewSteps.length) {
    box.html('<p><small>No steps yet.</small></p>');
    return;
  }
  var html = '';
  for (var i = 0; i < prjNewSteps.length; i++) {
    var st = prjNewSteps[i];
    html += "<div style='border-bottom:1px solid #555; padding:6px 2px'>";
    html += "<div class='row'><div class='cell-md-1'><b>" + (i + 1) + "</b></div>";
    html += "<div class='cell-md-4'><input type='text' id='prjStepName_" + i + "' value='" + prjEsc(st.name) + "' placeholder='Step name' style='width:100%'/></div>";
    html += "<div class='cell-md-4'><input type='text' id='prjStepTool_" + i + "' value='" + prjEsc(st.toolNote || '') + "' placeholder='Bit for this step' style='width:100%'/></div>";
    html += "<div class='cell-md-3'><button class='button alert' onclick='prjRemoveNewStep(" + i + ")'>Remove</button></div></div>";
    html += "<small>" + prjEsc(st.path) + "</small></div>";
  }
  box.html(html);
}

function prjRemoveNewStep(idx) {
  prjSyncNewStepsFromDom();
  prjNewSteps.splice(idx, 1);
  prjRenderNewSteps();
}

function prjPickStepFiles() {
  prjSyncNewStepsFromDom();
  prjEmit('projectsPickStepFiles');
}

function prjPickPhoto() {
  prjEmit('projectsPickPhoto');
}

function prjNum(id) {
  var v = parseFloat($(id).val());
  return isNaN(v) ? null : v;
}

function prjSubmitNewProject() {
  prjSyncNewStepsFromDom();
  var name = $.trim($('#prjNewName').val() || '');
  var desc = $.trim($('#prjNewDesc').val() || '');
  var kind = $('#prjNewKind').val() || '';
  var species = $.trim($('#prjNewSpecies').val() || '');
  var fl = prjNum('#prjNewFL');
  var fw = prjNum('#prjNewFW');
  var ft = prjNum('#prjNewFT');
  var bl = prjNum('#prjNewBL');
  var bw = prjNum('#prjNewBW');
  var bt = prjNum('#prjNewBT');
  var zz = $('#prjNewZZero').val() || '';
  var starred = $('#prjNewStarred').is(':checked');
  if (!name) {
    prjNewError('Give the project a name.');
    return;
  }
  if (!kind) {
    prjNewError('Choose a kind (board, sign or plaque).');
    return;
  }
  if (!species) {
    prjNewError('Record the species this job was proven in.');
    return;
  }
  if (!fl || fl <= 0 || !fw || fw <= 0 || !ft || ft <= 0) {
    prjNewError('Finished length, width and thickness must all be greater than 0.');
    return;
  }
  var blankOverride = null;
  if (bl !== null || bw !== null || bt !== null) {
    if (!bl || bl <= 0 || !bw || bw <= 0 || !bt || bt <= 0) {
      prjNewError('Blank override needs all three: length, width and minimum thickness, each greater than 0 \u2014 or leave all three blank.');
      return;
    }
    blankOverride = { l: bl, w: bw, tMin: bt };
  }
  if (!zz) {
    prjNewError('Choose the Z-zero reference \u2014 where Z was zeroed for this job.');
    return;
  }
  if (!prjNewSteps.length) {
    prjNewError('Add at least one step file.');
    return;
  }
  var steps = [];
  for (var i = 0; i < prjNewSteps.length; i++) {
    var nm = $.trim(prjNewSteps[i].name || '');
    if (!nm) {
      prjNewError('Step ' + (i + 1) + ' needs a name.');
      return;
    }
    steps.push({
      name: nm,
      path: prjNewSteps[i].path,
      toolNote: $.trim(prjNewSteps[i].toolNote || '')
    });
  }
  prjNewError('');
  prjEmit('projectsCreate', {
    name: name,
    description: desc,
    kind: kind,
    species: species,
    finished: { l: fl, w: fw, t: ft },
    blankOverride: blankOverride,
    zZeroReference: zz,
    starred: starred,
    steps: steps,
    photoPath: prjNewPhotoPath
  });
}

// --- Carve Again conversation ---
function prjCarveAgainCurrent() {
  if (prjCurrent) {
    prjCarveAgain(prjCurrent.id);
  }
}

function prjCarveAgain(id) {
  var src = null;
  if (prjCurrent && String(prjCurrent.id) === String(id)) {
    src = prjCurrent;
  } else {
    src = prjFindInList(id);
  }
  if (!src) {
    // Not loaded yet: open it first, then the record is on screen.
    prjOpenProject(id);
    prjLog('Projects: open the project, then use Carve Again.');
    return;
  }
  prjCarve = {
    id: src.id,
    name: src.name,
    requiredBlank: src.requiredBlank,
    zZeroReference: src.zZeroReference,
    provenSpecies: src.species || '',
    units: prjUnitsOf(src),
    flattened: false,
    flattenedAnswered: false,
    runNumber: null
  };
  prjRenderCarveAgain();
}

function prjRenderCarveAgain() {
  var c = prjCarve;
  if (!c) {
    return;
  }
  prjView = 'carve';
  var u = c.units || 'in';
  var tMin = c.requiredBlank ? c.requiredBlank.tMin : null;
  var html = '';
  html += "<div id='prjCarveError' class='fg-red' style='margin-bottom:6px'></div>";
  html += "<p><b>1.</b> This project requires a blank of <b>" + prjEsc(prjFmtBlank(c.requiredBlank, u)) + "</b>.</p>";
  html += "<label>How thick is the blank you have loaded? (" + prjEsc(u) + ")</label>";
  html += "<input type='number' step='any' min='0' id='prjCarveThickness' style='width:160px' oninput='prjCarveThicknessCheck()'/>";
  html += " <span id='prjCarveThicknessWarn' class='fg-red'></span>";
  html += "<p style='margin-top:10px'><b>2.</b> ";
  if (c.zZeroReference) {
    html += "<b>" + prjEsc(prjZZeroText(c.zZeroReference)) + "</b> \u2014 zero Z the same way before you run.";
  } else {
    html += "<span class='fg-red'><b>No Z-zero reference is recorded for this project.</b> Open the project and set it before carving again.</span>";
  }
  html += "</p>";
  html += "<p><b>3.</b> <label>Species you are using this time</label><br/>";
  html += "<input type='text' id='prjCarveSpecies' value='" + prjEsc(c.provenSpecies) + "' style='width:100%'/><br/>";
  html += "<small>The record keeps the proven species \u2014 a different wood is noted in this run's history only.</small></p>";
  html += "<p><b>4.</b> Have you already flattened your piece?<br/>";
  html += "<button class='button' id='prjFlatYes' onclick='prjCarveSetFlattened(true)'>Yes</button> ";
  html += "<button class='button' id='prjFlatNo' onclick='prjCarveSetFlattened(false)'>No</button></p>";
  html += "<hr class='thin'/><p><button class='button success' onclick='prjSubmitCarveAgain()'><i class='fas fa-play'></i> Start this run</button> ";
  html += "<button class='button' onclick='prjCancelCarveAgain()'>Cancel</button></p>";
  html += "<input type='hidden' id='prjCarveTMin' value='" + prjEsc(tMin === null || tMin === undefined ? '' : tMin) + "'/>";
  prjShowDialog("<i class='fas fa-redo'></i> Carve Again \u2014 " + prjEsc(c.name), html);
  prjCarveHighlightFlattened();
}

function prjCarveSetFlattened(v) {
  if (!prjCarve) {
    return;
  }
  prjCarve.flattened = !!v;
  prjCarve.flattenedAnswered = true;
  prjCarveHighlightFlattened();
}

function prjCarveHighlightFlattened() {
  if (!prjCarve || !prjCarve.flattenedAnswered) {
    return;
  }
  var y = $('#prjFlatYes');
  var n = $('#prjFlatNo');
  if (y.length) {
    y.toggleClass('primary', !!prjCarve.flattened);
  }
  if (n.length) {
    n.toggleClass('primary', !prjCarve.flattened);
  }
}

function prjCarveThicknessCheck() {
  var warn = $('#prjCarveThicknessWarn');
  if (!warn.length) {
    return;
  }
  var tMin = parseFloat($('#prjCarveTMin').val());
  var v = parseFloat($('#prjCarveThickness').val());
  if (!isNaN(tMin) && !isNaN(v) && v > 0 && v < tMin) {
    warn.text('That is below the required minimum \u2014 the piece will come out thinner than the proven job.');
  } else {
    warn.text('');
  }
}

function prjCancelCarveAgain() {
  if (prjCurrent && prjCarve && String(prjCurrent.id) === String(prjCarve.id)) {
    prjRenderProject();
  } else {
    prjRenderBrowser();
  }
}

function prjSubmitCarveAgain() {
  var c = prjCarve;
  if (!c) {
    return;
  }
  var err = $('#prjCarveError');
  function fail(msg) {
    if (err.length) {
      err.html(prjEsc(msg));
    } else {
      prjLog('<span class="fg-red">Projects: ' + prjEsc(msg) + '</span>');
    }
  }
  if (!c.zZeroReference) {
    fail('No Z-zero reference is recorded for this project \u2014 set it in the project view first.');
    return;
  }
  var thickness = parseFloat($('#prjCarveThickness').val());
  if (isNaN(thickness) || thickness <= 0) {
    fail('Enter the thickness of the blank you have loaded.');
    return;
  }
  var speciesUsed = $.trim($('#prjCarveSpecies').val() || '');
  if (!speciesUsed) {
    fail('Enter the species you are using this time.');
    return;
  }
  if (!c.flattenedAnswered) {
    fail('Answer question 4: have you already flattened your piece?');
    return;
  }
  if (err.length) {
    err.html('');
  }
  prjEmit('projectsStartRun', {
    id: c.id,
    blankThickness: thickness,
    speciesUsed: speciesUsed,
    flattened: c.flattened
  });
}

function prjOnStartRunResult(data) {
  var c = prjCarve;
  if (!data || !data.ok) {
    var msg = (data && data.error) ? data.error : 'the run could not be started';
    var err = $('#prjCarveError');
    if (prjView === 'carve' && err.length) {
      err.html(prjEsc(msg));
    }
    prjLog('<span class="fg-red">Projects: ' + prjEsc(msg) + '</span>');
    return;
  }
  if (c) {
    c.runNumber = data.runNumber;
  }
  if (data.belowMin) {
    prjLog('<span class="fg-yellow">Projects: this blank is below the required minimum thickness \u2014 the piece will come out thinner than the proven job.</span>');
  }
  prjLog('Projects: run ' + prjEsc(data.runNumber) + ' started' + (c ? ' for "' + prjEsc(c.name) + '"' : '') + '.');
  if (data.needsWizard) {
    prjView = 'message';
    var html = "<p>This project has no flatten step of its own. The surfacing wizard will flatten the blank now.</p>";
    html += "<p>Save that wizard pass as the project's flatten step (step 01) for future repeats?</p>";
    prjShowDialog("<i class='fas fa-layer-group'></i> Flatten with the surfacing wizard", html, [{
      caption: 'Save it',
      cls: 'success',
      onclick: function() {
        if (c) {
          prjEmit('projectsArmWizardCapture', { id: c.id });
          c.flattened = true;
          c.flattenedAnswered = true;
        }
        prjCloseDialog();
        if (typeof populateSurfaceToolForm === 'function') {
          populateSurfaceToolForm();
        }
      }
    }, {
      caption: 'Just flatten',
      cls: 'js-dialog-close',
      onclick: function() {
        if (c) {
          c.flattened = true;
          c.flattenedAnswered = true;
        }
        prjCloseDialog();
        if (typeof populateSurfaceToolForm === 'function') {
          populateSurfaceToolForm();
        }
      }
    }]);
    return;
  }
  if (data.firstOrder !== null && data.firstOrder !== undefined && c) {
    prjView = 'message';
    var html2 = "<p>Run " + prjEsc(data.runNumber) + " is open. Run step <b>" + prjEsc(data.firstOrder) + "</b> now?</p>";
    prjShowDialog("<i class='fas fa-play'></i> Start carving", html2, [{
      caption: 'Run step ' + data.firstOrder + ' now',
      cls: 'success',
      onclick: function() {
        prjLoadStep(c.id, data.firstOrder);
      }
    }, {
      caption: 'Not now',
      cls: 'js-dialog-close',
      onclick: function() {
        if (prjCurrent && String(prjCurrent.id) === String(c.id)) {
          prjRenderProject();
        } else {
          prjRenderBrowser();
        }
      }
    }]);
    return;
  }
  // Run started, nothing to launch right away.
  if (prjCurrent && c && String(prjCurrent.id) === String(c.id)) {
    prjOpenProject(c.id);
  } else {
    prjRenderBrowser();
  }
}

// --- Socket handlers (registered once) ---
function prjRegisterHandlers() {
  if (window.__sblProjectsHandlersRegistered) {
    return;
  }
  if (typeof socket === 'undefined' || !socket) {
    return; // openProjectsDialog will report the missing connection; retry next open
  }
  window.__sblProjectsHandlersRegistered = true;

  socket.on('projectsConfig', function(data) {
    prjConfig = data || {};
    if (prjView === 'loading' || prjView === 'setup' || prjView === 'browser') {
      if (prjConfig.projectsRoot) {
        prjRenderBrowser();
      } else {
        prjRenderSetup();
      }
    }
  });

  socket.on('projectsListResult', function(data) {
    if (!data || !data.ok) {
      var body = $('#prjListBody');
      if (body.length) {
        body.html("<p class='fg-red'>" + prjEsc((data && data.error) || 'Could not load the project list.') + "</p>");
      }
      return;
    }
    prjListData = data.projects || [];
    prjRenderListRows();
  });

  socket.on('projectsPhotoResult', function(data) {
    if (!data || !data.dataUrl) {
      return;
    }
    var img = document.getElementById('prjThumb_' + data.id);
    if (img) {
      img.src = data.dataUrl;
    }
  });

  socket.on('projectsStepFilesPicked', function(data) {
    if (prjView !== 'new') {
      return;
    }
    var paths = (data && data.paths) || [];
    if (!paths.length) {
      return; // cancelled
    }
    prjSyncNewStepsFromDom();
    for (var i = 0; i < paths.length; i++) {
      prjNewSteps.push({
        name: prjStepNameFromPath(paths[i]),
        path: paths[i],
        toolNote: ''
      });
    }
    prjRenderNewSteps();
  });

  socket.on('projectsPhotoPicked', function(data) {
    if (!data || !data.path) {
      return; // cancelled
    }
    prjNewPhotoPath = data.path;
    var label = $('#prjNewPhotoLabel');
    if (label.length) {
      label.html('<small>' + prjEsc(data.path) + '</small>');
    }
  });

  socket.on('projectsCreateResult', function(data) {
    if (!data || !data.ok) {
      prjNewError((data && data.error) || 'The project could not be created.');
      return;
    }
    prjLog('Projects: "' + prjEsc(data.project ? data.project.name : '') + '" saved to the Carve Database.');
    if (data.project && data.project.id !== undefined) {
      prjOpenProject(data.project.id);
    } else {
      prjRenderBrowser();
    }
  });

  socket.on('projectsOpenResult', function(data) {
    if (!data || !data.ok) {
      prjLog('<span class="fg-red">Projects: ' + prjEsc((data && data.error) || 'could not open that project') + '</span>');
      return;
    }
    prjCurrent = data.project;
    prjMismatches = data.mismatches || [];
    prjRenderProject();
  });

  socket.on('projectsStartRunResult', function(data) {
    prjOnStartRunResult(data);
  });

  socket.on('projectsStepLoaded', function(data) {
    if (!data) {
      return;
    }
    if (data.ok === false) {
      // The server refused the load (changed/blocked/missing step
      // file): do NOT fall through to runJobFile() — that would run
      // whatever file happens to be loaded in the editor instead.
      prjPendingStep = null;
      prjLog('<span class="fg-red">Projects: step not loaded \u2014 ' + prjEsc(data.error || 'unknown error') + '</span>');
      return;
    }
    var pending = prjPendingStep || data;
    prjPendingStep = null;
    prjLog('Projects: step ' + prjEsc(data.order) + ' loaded (' + prjEsc(data.fileName || '') + ') \u2014 starting.');
    prjCloseDialog();
    setTimeout(function() {
      if (typeof runJobFile === 'function') {
        runJobFile();
      }
      prjEmit('projectsStepStarted', { id: pending.id, order: pending.order });
    }, 400);
  });

  socket.on('projectsWizardStepSaved', function(data) {
    if (!data) {
      return;
    }
    if (data.ok) {
      prjLog('Projects: surfacing wizard pass saved as the flatten step (' + prjEsc(data.fileName || '') + ').');
    } else {
      prjLog('<span class="fg-red">Projects: the surfacing wizard pass could not be saved as a step.</span>');
    }
  });
}

// Register as soon as this file loads too, so server pushes (e.g. the
// wizard-capture confirmation) are heard even before the first open.
if (typeof socket !== 'undefined' && socket) {
  prjRegisterHandlers();
}

// --- Projects + Carve Database (projects-v1, v3.0, Dec 11 2026) END ---
