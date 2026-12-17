// --- Projects + Carve Database engine (projects-engine-v1, v3.0, Dec 11 2026) BEGIN ---
// SBL Control v3.0 — Projects + Carve Database, designed and ruled by
// Dennis Schall, Dec 9-11 2026 (design: v21-projects-design-draft.md).
// "The program asks; the program remembers": stop deleting proven
// G-code. A Project is one folder per job — ordered step files plus a
// program-maintained project.json manifest — and the Carve Database
// makes every project findable, so a repeat order runs without ever
// reopening Aspire.
//
// Storage rules (ruled Dec 11 2026):
//   * The manifest in each project folder is the SOURCE OF TRUTH.
//   * The Carve Database is ONE SQLite file (carve-database.sqlite)
//     in the app's userData state dir — an index over the folders,
//     fully rebuildable from the manifests at any time. No project
//     data exists only in the database (Dec 9 lesson: a crash zeroed
//     a state file and the record was gone).
//   * The Projects root is a plain folder Dennis picks, outside the
//     program's own folders, so the library outlives reinstalls.
//   * Project IDs are PRJ-0001, PRJ-0002, ... — permanent, never
//     reused (an on-disk ledger remembers every ID ever assigned,
//     so even a deleted project's number stays retired).
//   * Blank rule (one universal rule): required blank = finished
//     size +1 inch each way, and thicker than the finished thickness.
//     Stored per project at intake; editable per project. The
//     program states requirements and records the actual blank
//     thickness Dennis enters at each carve-again (warn if below
//     the minimum) — it NEVER adjusts or rewrites proven G-code.
//   * Species: the project record keeps the AS-PROVEN species
//     forever; a repeat in different wood is noted in that run's
//     history only (speciesUsed).
//   * Source file (amend 18, Dec 15 2026): a project may carry
//     ONE source file -- the design or CAM file the job came
//     from, ANY type (.crv3d, .crv, .stl, an Easel or Fusion
//     export -- "not everyone uses Aspire"; "could even be
//     cam file"). The file is copied into the project folder
//     under its own name and the manifest's `source` field
//     records that name -- null when none is set. Manifests
//     written before amend 18 have no `source` field at all
//     and read as null. This field is the contract the bulk
//     project generation writes when it builds shells.
//   * Changed step file (hash mismatch at open): warn, Dennis
//     decides. Accept updates the manifest and the caller clears
//     that step's resume bank; decline blocks the step from running.
//
// SQLite driver: the app's Electron 23 shell bundles Node 18 — no
// node:sqlite (Node 22.5+) and no native better-sqlite3 build for
// its ABI. The database is therefore served by sql.js (SQLite
// compiled to WebAssembly, vendored in ./sbl-sqljs/) — a genuine
// SQLite file on disk ("SQLite format 3"), real SQL, no native
// module to build per machine. The file is held in memory and
// persisted on every mutation through the same durable-write
// discipline as the resume banks (temp file -> fsync -> rename ->
// directory fsync, 3 rotating backups), and a lost/corrupt database
// is rebuilt from the manifests.
'use strict';

var fs = require('fs');
var path = require('path');
var crypto = require('crypto');

var SCHEMA = [
  "CREATE TABLE IF NOT EXISTS projects (" +
  "  id TEXT PRIMARY KEY," +
  "  name TEXT NOT NULL," +
  "  description TEXT," +
  "  kind TEXT," +
  "  species TEXT," +
  "  finished_l REAL, finished_w REAL, finished_t REAL," +
  "  blank_l REAL, blank_w REAL, blank_t_min REAL," +
  "  units TEXT DEFAULT 'in'," +
  "  z_zero_reference TEXT NOT NULL," +
  "  folder_path TEXT NOT NULL," +
  "  photo_file TEXT," +
  "  source_file TEXT," +
  "  starred INTEGER DEFAULT 0," +
  "  created TEXT" +
  ")",
  "CREATE TABLE IF NOT EXISTS steps (" +
  "  id INTEGER PRIMARY KEY AUTOINCREMENT," +
  "  project_id TEXT NOT NULL REFERENCES projects(id)," +
  "  step_order INTEGER NOT NULL," +
  "  name TEXT," +
  "  file_name TEXT," +
  "  file_size INTEGER," +
  "  file_sha256 TEXT," +
  "  tool_note TEXT," +
  "  status TEXT DEFAULT 'not-started'," +
  "  total_seconds INTEGER DEFAULT 0," +
  "  last_run_seconds INTEGER" +
  ")",
  "CREATE TABLE IF NOT EXISTS runs (" +
  "  id INTEGER PRIMARY KEY AUTOINCREMENT," +
  "  project_id TEXT NOT NULL REFERENCES projects(id)," +
  "  run_number INTEGER NOT NULL," +
  "  date TEXT," +
  "  total_seconds INTEGER," +
  "  completed INTEGER DEFAULT 0," +
  "  species_used TEXT," +
  "  blank_t REAL" +
  ")"
];

// ---------------------------------------------------------------------
// Pure helpers (exercised directly by harness-v3.0.js)
// ---------------------------------------------------------------------

function formatProjectId(n) {
  var s = String(Math.floor(Math.abs(n)));
  while (s.length < 4) {
    s = '0' + s;
  }
  return 'PRJ-' + s;
}

function parseProjectIdNum(id) {
  var m = /^PRJ-(\d+)$/.exec(String(id || ''));
  return m ? parseInt(m[1], 10) : 0;
}

// The one universal blank rule (Q2, decided Dec 11 2026): finished
// +1 inch each way, thicker than the finished thickness. An explicit
// per-project override wins when one was entered at intake.
function computeRequiredBlank(finished, override) {
  if (override && typeof override.l === 'number' && typeof override.w === 'number') {
    return {
      l: override.l,
      w: override.w,
      tMin: (typeof override.tMin === 'number') ? override.tMin : finished.t,
      units: finished.units || 'in'
    };
  }
  return {
    l: finished.l + 1,
    w: finished.w + 1,
    tMin: finished.t,
    units: finished.units || 'in'
  };
}

function sanitizeFolderName(name) {
  var s = String(name || 'Project').replace(/[<>:"/\\|?*\x00-\x1f]/g, ' ').replace(/\s+/g, ' ').trim();
  s = s.replace(/[. ]+$/, '');
  return s.length ? s.substring(0, 80) : 'Project';
}

function sanitizeStepName(name, fallback) {
  var s = String(name || '').replace(/[<>:"/\\|?*\x00-\x1f]/g, ' ').replace(/\s+/g, ' ').trim();
  return s.length ? s.substring(0, 60) : (fallback || 'Step');
}

function isFlattenStepName(name) {
  return /flatten|surface|surfacing/i.test(String(name || ''));
}

function stepFileName(order, name, ext) {
  var nn = (order < 10 ? '0' : '') + order;
  return nn + ' - ' + name + (ext || '.gcode');
}

// ---------------------------------------------------------------------
// Engine
// ---------------------------------------------------------------------

function createEngine() {
  var stateDir = null;
  var log = function() {};
  var SQL = null;
  var db = null;
  var dbFile = null;
  var configFile = null;
  var ledgerFile = null;
  var config = { projectsRoot: null };
  var ledger = { assignedIds: [] };
  var currentRun = null; // {projectId, runNumber, flattened, flattenOrder, stepTimes:{order:seconds}}
  var stepBinding = null; // {projectId, order}
  var wizardCaptureFor = null; // projectId armed to capture the next finished job as its flatten step

  function dbPath() {
    return dbFile;
  }

  // --- durable writes: temp -> fsync -> rename -> dir fsync, with a
  // 3-deep rotating backup chain, mirroring the resume-bank writer.
  function backupPaths(file) {
    return [file + '.rbak1', file + '.rbak2', file + '.rbak3'];
  }

  function fileLooksValid(file, isSqlite) {
    try {
      if (!fs.existsSync(file)) {
        return false;
      }
      var size = fs.statSync(file).size;
      if (size === 0) {
        return false;
      }
      var fd = fs.openSync(file, 'r');
      try {
        var probeLen = Math.min(size, 8192);
        var probe = Buffer.alloc(probeLen);
        fs.readSync(fd, probe, 0, probeLen, 0);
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
        if (isSqlite) {
          return probe.slice(0, 15).toString('latin1') === 'SQLite format 3';
        }
        return true;
      } finally {
        fs.closeSync(fd);
      }
    } catch (e) {
      return false;
    }
  }

  function fsyncFile(file) {
    try {
      var fd = fs.openSync(file, 'r');
      try {
        fs.fsyncSync(fd);
      } finally {
        fs.closeSync(fd);
      }
    } catch (e) {}
  }

  function fsyncDirOf(file) {
    try {
      var fd = fs.openSync(path.dirname(file), 'r');
      try {
        fs.fsyncSync(fd);
      } finally {
        fs.closeSync(fd);
      }
    } catch (e) {}
  }

  function rotateBackups(file, isSqlite) {
    try {
      var chain = backupPaths(file);
      if (fs.existsSync(chain[2])) {
        fs.unlinkSync(chain[2]);
      }
      if (fs.existsSync(chain[1])) {
        fs.renameSync(chain[1], chain[2]);
      }
      if (fs.existsSync(chain[0])) {
        fs.renameSync(chain[0], chain[1]);
      }
      if (fileLooksValid(file, isSqlite)) {
        fs.copyFileSync(file, chain[0]);
        fsyncFile(chain[0]);
      }
    } catch (e) {
      log('[Projects] backup rotation failed for ' + file + ': ' + e.message);
    }
  }

  function durableWrite(file, data, isSqlite) {
    rotateBackups(file, isSqlite);
    var tmpFile = file + '.stmp';
    var fd = fs.openSync(tmpFile, 'w');
    try {
      fs.writeSync(fd, data);
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
    fs.renameSync(tmpFile, file);
    fsyncDirOf(file);
  }

  function sha256File(file) {
    var hash = crypto.createHash('sha256');
    var fd = fs.openSync(file, 'r');
    try {
      var buf = Buffer.alloc(1024 * 1024);
      var n;
      while ((n = fs.readSync(fd, buf, 0, buf.length, null)) > 0) {
        hash.update(buf.slice(0, n));
      }
    } finally {
      fs.closeSync(fd);
    }
    return hash.digest('hex');
  }

  function sha256Text(text) {
    return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
  }

  // --- config + ledger -------------------------------------------------

  function loadJsonFile(file, fallback) {
    try {
      if (fs.existsSync(file)) {
        return JSON.parse(fs.readFileSync(file, 'utf8'));
      }
    } catch (e) {
      log('[Projects] could not read ' + path.basename(file) + ': ' + e.message);
    }
    return fallback;
  }

  function saveConfig() {
    durableWrite(configFile, JSON.stringify(config, null, 2), false);
  }

  function saveLedger() {
    durableWrite(ledgerFile, JSON.stringify(ledger, null, 2), false);
  }

  // --- manifests -------------------------------------------------------

  function manifestFileFor(folder) {
    return path.join(folder, 'project.json');
  }

  function readManifest(folder) {
    var file = manifestFileFor(folder);
    if (!fs.existsSync(file)) {
      return null;
    }
    var m = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!m || typeof m !== 'object' || !m.id) {
      return null;
    }
    return m;
  }

  function writeManifest(folder, manifest) {
    durableWrite(manifestFileFor(folder), JSON.stringify(manifest, null, 2), false);
  }

  // Amend 18 (v3.6.0): bring a source file into a project
  // folder. The copy keeps the file's own name -- that name
  // is what the manifest's `source` field records and what
  // the operator reads in the folder. A same-named file
  // already in the folder that is NOT the current source is
  // never overwritten: the copy takes a " (n)" suffix, the
  // shape createProject uses for folder names. Picking the
  // file that already sits in the folder under the current
  // name copies nothing -- it is already home.
  function placeSourceFile(folder, sourcePath, currentName) {
    var base = path.basename(sourcePath);
    if (base === 'project.json') {
      throw new Error('That file is named project.json -- the project record\'s own name. Rename the file first, then pick it.');
    }
    var ext = path.extname(base);
    var stem = ext ? base.substring(0, base.length - ext.length) : base;
    var destName = base;
    var dest = path.join(folder, destName);
    var suffix = 2;
    while (fs.existsSync(dest) && destName !== currentName && path.resolve(dest) !== path.resolve(sourcePath)) {
      destName = stem + ' (' + suffix + ')' + ext;
      dest = path.join(folder, destName);
      suffix++;
    }
    if (path.resolve(dest) !== path.resolve(sourcePath)) {
      fs.copyFileSync(sourcePath, dest);
      fsyncFile(dest);
    }
    return destName;
  }

  function scanProjectFolders() {
    var out = [];
    if (!config.projectsRoot || !fs.existsSync(config.projectsRoot)) {
      return out;
    }
    var names = fs.readdirSync(config.projectsRoot);
    for (var i = 0; i < names.length; i++) {
      var folder = path.join(config.projectsRoot, names[i]);
      try {
        if (!fs.statSync(folder).isDirectory()) {
          continue;
        }
        var m = readManifest(folder);
        if (m) {
          out.push({ folder: folder, manifest: m });
        }
      } catch (e) {
        log('[Projects] skipping unreadable project folder ' + folder + ': ' + e.message);
      }
    }
    out.sort(function(a, b) {
      return parseProjectIdNum(a.manifest.id) - parseProjectIdNum(b.manifest.id);
    });
    return out;
  }

  function findProject(id) {
    var scanned = scanProjectFolders();
    for (var i = 0; i < scanned.length; i++) {
      if (scanned[i].manifest.id === id) {
        return scanned[i];
      }
    }
    return null;
  }

  // --- database --------------------------------------------------------

  function persistDb() {
    if (!db) {
      return;
    }
    var bytes = db.export();
    durableWrite(dbFile, Buffer.from(bytes), true);
  }

  function createTables() {
    for (var i = 0; i < SCHEMA.length; i++) {
      db.run(SCHEMA[i]);
    }
    // Amend 18 (v3.6.0): a database created before the
    // source-file pointer has no source_file column --
    // CREATE TABLE IF NOT EXISTS leaves an existing table
    // exactly as it is -- so add the column when missing.
    // The manifest stays the source of truth either way;
    // the next sync fills the column in.
    try {
      var colInfo = db.exec('PRAGMA table_info(projects)');
      var hasSourceCol = false;
      if (colInfo.length && colInfo[0].values) {
        for (var ci = 0; ci < colInfo[0].values.length; ci++) {
          if (colInfo[0].values[ci][1] === 'source_file') {
            hasSourceCol = true;
          }
        }
      }
      if (!hasSourceCol) {
        db.run('ALTER TABLE projects ADD COLUMN source_file TEXT');
      }
    } catch (colErr) {
      log('[Projects] source_file column check failed: ' + colErr.message);
    }
  }

  function syncProjectToDb(manifest, folder) {
    if (!db) {
      return;
    }
    var f = manifest.finishedSize || {};
    var b = manifest.requiredBlank || {};
    db.run('DELETE FROM steps WHERE project_id = ?', [manifest.id]);
    db.run('DELETE FROM runs WHERE project_id = ?', [manifest.id]);
    db.run('DELETE FROM projects WHERE id = ?', [manifest.id]);
    db.run('INSERT INTO projects (id, name, description, kind, species, finished_l, finished_w, finished_t, blank_l, blank_w, blank_t_min, units, z_zero_reference, folder_path, photo_file, source_file, starred, created) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', [
      manifest.id, manifest.name || '', manifest.description || '', manifest.kind || '', manifest.species || '',
      (typeof f.l === 'number' ? f.l : null), (typeof f.w === 'number' ? f.w : null), (typeof f.t === 'number' ? f.t : null),
      (typeof b.l === 'number' ? b.l : null), (typeof b.w === 'number' ? b.w : null), (typeof b.tMin === 'number' ? b.tMin : null),
      f.units || b.units || 'in', manifest.zZeroReference || '', folder, manifest.photo || null, manifest.source || null,
      manifest.starred ? 1 : 0, manifest.created || ''
    ]);
    var steps = manifest.steps || [];
    for (var i = 0; i < steps.length; i++) {
      var s = steps[i];
      db.run('INSERT INTO steps (project_id, step_order, name, file_name, file_size, file_sha256, tool_note, status, total_seconds, last_run_seconds) VALUES (?,?,?,?,?,?,?,?,?,?)', [
        manifest.id, s.order, s.name || '', s.file || '', (typeof s.fileSize === 'number' ? s.fileSize : null),
        s.fileSha256 || '', s.toolNote || '', s.status || 'not-started',
        s.totalSeconds || 0, (typeof s.lastRunSeconds === 'number' ? s.lastRunSeconds : null)
      ]);
    }
    var runs = manifest.runs || [];
    for (var r = 0; r < runs.length; r++) {
      var run = runs[r];
      db.run('INSERT INTO runs (project_id, run_number, date, total_seconds, completed, species_used, blank_t) VALUES (?,?,?,?,?,?,?)', [
        manifest.id, run.run, run.date || '', (typeof run.totalSeconds === 'number' ? run.totalSeconds : null),
        run.completed ? 1 : 0, run.speciesUsed || '', (typeof run.blankThickness === 'number' ? run.blankThickness : null)
      ]);
    }
  }

  function rebuildDatabase() {
    if (!db) {
      return 0;
    }
    db.run('DELETE FROM steps');
    db.run('DELETE FROM runs');
    db.run('DELETE FROM projects');
    var scanned = scanProjectFolders();
    for (var i = 0; i < scanned.length; i++) {
      syncProjectToDb(scanned[i].manifest, scanned[i].folder);
    }
    persistDb();
    log('[Projects] carve database rebuilt from ' + scanned.length + ' project folder(s)');
    return scanned.length;
  }

  function nextProjectId() {
    var max = 0;
    var i;
    for (i = 0; i < ledger.assignedIds.length; i++) {
      max = Math.max(max, parseProjectIdNum(ledger.assignedIds[i]));
    }
    var scanned = scanProjectFolders();
    for (i = 0; i < scanned.length; i++) {
      max = Math.max(max, parseProjectIdNum(scanned[i].manifest.id));
    }
    if (db) {
      try {
        var res = db.exec('SELECT id FROM projects');
        if (res.length && res[0].values) {
          for (i = 0; i < res[0].values.length; i++) {
            max = Math.max(max, parseProjectIdNum(res[0].values[i][0]));
          }
        }
      } catch (e) {}
    }
    return formatProjectId(max + 1);
  }

  // --- public API ------------------------------------------------------

  var engine = {
    // init({stateDir, log}) -> Promise<engine>
    init: function(opts) {
      stateDir = opts.stateDir;
      log = (typeof opts.log === 'function') ? opts.log : function() {};
      dbFile = path.join(stateDir, 'carve-database.sqlite');
      configFile = path.join(stateDir, 'projects-config.json');
      ledgerFile = path.join(stateDir, 'projects-id-ledger.json');
      config = loadJsonFile(configFile, { projectsRoot: null });
      if (!config || typeof config !== 'object') {
        config = { projectsRoot: null };
      }
      ledger = loadJsonFile(ledgerFile, { assignedIds: [] });
      if (!ledger || !Array.isArray(ledger.assignedIds)) {
        ledger = { assignedIds: [] };
      }
      var sqlJsPath = path.join(__dirname, 'sbl-sqljs', 'sql-wasm.js');
      var initSqlJs = require(sqlJsPath);
      return initSqlJs({
        locateFile: function(f) {
          return path.join(__dirname, 'sbl-sqljs', f);
        }
      }).then(function(sql) {
        SQL = sql;
        var loaded = false;
        if (fileLooksValid(dbFile, true)) {
          try {
            db = new SQL.Database(fs.readFileSync(dbFile));
            loaded = true;
          } catch (e) {
            log('[Projects] carve database unreadable (' + e.message + ') — rebuilding from project folders');
            db = null;
          }
        }
        if (!db) {
          // Try the newest valid backup before falling back to a
          // manifest rebuild.
          var chain = backupPaths(dbFile);
          for (var i = 0; i < chain.length && !db; i++) {
            if (fileLooksValid(chain[i], true)) {
              try {
                db = new SQL.Database(fs.readFileSync(chain[i]));
                log('[Projects] carve database restored from backup ' + path.basename(chain[i]));
              } catch (e2) {
                db = null;
              }
            }
          }
        }
        if (!db) {
          db = new SQL.Database();
        }
        createTables();
        if (!loaded) {
          rebuildDatabase();
        } else {
          persistDb();
        }
        log('[Projects] engine ready (root: ' + (config.projectsRoot || 'not set') + ')');
        return engine;
      });
    },

    getConfig: function() {
      return {
        projectsRoot: config.projectsRoot || null,
        dbReady: !!db
      };
    },

    setRoot: function(rootPath) {
      var p = String(rootPath || '').trim();
      if (!p) {
        throw new Error('No folder given.');
      }
      if (!fs.existsSync(p)) {
        fs.mkdirSync(p, { recursive: true });
      }
      if (!fs.statSync(p).isDirectory()) {
        throw new Error('That path is not a folder.');
      }
      config.projectsRoot = p;
      saveConfig();
      rebuildDatabase();
      return engine.getConfig();
    },

    rebuild: function() {
      return rebuildDatabase();
    },

    // intake: {name, description, kind, species, finished:{l,w,t,units?},
    //   blankOverride:{l,w,tMin}|null, zZeroReference, starred,
    //   steps:[{name, path, toolNote}] (may be empty: a shell), photoPath,
    //   sourcePath (the design/CAM file, any type; optional)}
    createProject: function(intake) {
      if (!config.projectsRoot) {
        throw new Error('No Projects folder chosen yet.');
      }
      if (!intake || !intake.name) {
        throw new Error('The project needs a name.');
      }
      var fin = intake.finished || {};
      if (!(fin.l > 0) || !(fin.w > 0) || !(fin.t > 0)) {
        throw new Error('Finished size needs length, width and thickness above zero.');
      }
      if (intake.zZeroReference !== 'wasteboard' && intake.zZeroReference !== 'material-top') {
        throw new Error('The Z-zero reference must be recorded (wasteboard or material top).');
      }
      if (intake.steps && !Array.isArray(intake.steps)) {
        throw new Error('Steps must be a list of step files.');
      }
      var stepIntake = intake.steps || [];
      if (intake.sourcePath && (!fs.existsSync(intake.sourcePath) || !fs.statSync(intake.sourcePath).isFile())) {
        throw new Error('Source file not found: ' + intake.sourcePath);
      }
      var id = nextProjectId();
      var baseName = sanitizeFolderName(intake.name);
      var folder = path.join(config.projectsRoot, baseName);
      var suffix = 2;
      while (fs.existsSync(folder)) {
        folder = path.join(config.projectsRoot, baseName + ' (' + suffix + ')');
        suffix++;
      }
      fs.mkdirSync(folder, { recursive: true });
      var steps = [];
      for (var i = 0; i < stepIntake.length; i++) {
        var st = stepIntake[i];
        if (!st.path || !fs.existsSync(st.path)) {
          throw new Error('Step file not found: ' + (st.path || '(missing)'));
        }
        var order = i + 1;
        var name = sanitizeStepName(st.name, 'Step ' + order);
        var ext = path.extname(st.path) || '.gcode';
        var fileName = stepFileName(order, name, ext.toLowerCase());
        var dest = path.join(folder, fileName);
        fs.copyFileSync(st.path, dest);
        fsyncFile(dest);
        var size = fs.statSync(dest).size;
        steps.push({
          order: order,
          name: name,
          file: fileName,
          fileSize: size,
          fileSha256: sha256File(dest),
          toolNote: st.toolNote || '',
          status: 'not-started',
          totalSeconds: 0,
          lastRunSeconds: 0
        });
      }
      var photoName = null;
      if (intake.photoPath && fs.existsSync(intake.photoPath)) {
        var pext = (path.extname(intake.photoPath) || '.jpg').toLowerCase();
        photoName = 'photo' + pext;
        fs.copyFileSync(intake.photoPath, path.join(folder, photoName));
        fsyncFile(path.join(folder, photoName));
      }
      var sourceName = null;
      if (intake.sourcePath) {
        sourceName = placeSourceFile(folder, intake.sourcePath, null);
      }
      var finished = { l: fin.l, w: fin.w, t: fin.t, units: fin.units || 'in' };
      var manifest = {
        version: 1,
        id: id,
        name: String(intake.name),
        description: intake.description || '',
        kind: intake.kind || '',
        species: intake.species || '',
        finishedSize: finished,
        requiredBlank: computeRequiredBlank(finished, intake.blankOverride || null),
        zZeroReference: intake.zZeroReference,
        photo: photoName,
        source: sourceName,
        starred: !!intake.starred,
        created: new Date().toISOString(),
        steps: steps,
        runs: [],
        activeRun: null
      };
      writeManifest(folder, manifest);
      ledger.assignedIds.push(id);
      saveLedger();
      syncProjectToDb(manifest, folder);
      persistDb();
      log('[Projects] created ' + id + ' "' + manifest.name + '" in ' + folder);
      return { manifest: manifest, folder: folder };
    },

    // Amend 17 (v3.6.0): append step files to an existing
    // project -- the other half of the zero-step shell.
    // Every file is proven to exist BEFORE any is copied,
    // so a bad pick adds nothing; the copies land after
    // the highest existing order with createProject's
    // own naming, hashing and record writes.
    addSteps: function(id, stepIntake) {
      var found = findProject(id);
      if (!found) {
        throw new Error('Project not found.');
      }
      if (!Array.isArray(stepIntake) || !stepIntake.length) {
        throw new Error('No step files given.');
      }
      var i;
      for (i = 0; i < stepIntake.length; i++) {
        if (!stepIntake[i].path || !fs.existsSync(stepIntake[i].path)) {
          throw new Error('Step file not found: ' + (stepIntake[i].path || '(missing)'));
        }
      }
      var manifest = found.manifest;
      var steps = manifest.steps || [];
      var nextOrder = 1;
      for (i = 0; i < steps.length; i++) {
        nextOrder = Math.max(nextOrder, (steps[i].order || 0) + 1);
      }
      for (i = 0; i < stepIntake.length; i++) {
        var st = stepIntake[i];
        var order = nextOrder + i;
        var name = sanitizeStepName(st.name, 'Step ' + order);
        var ext = path.extname(st.path) || '.gcode';
        var fileName = stepFileName(order, name, ext.toLowerCase());
        var dest = path.join(found.folder, fileName);
        fs.copyFileSync(st.path, dest);
        fsyncFile(dest);
        var size = fs.statSync(dest).size;
        steps.push({
          order: order,
          name: name,
          file: fileName,
          fileSize: size,
          fileSha256: sha256File(dest),
          toolNote: st.toolNote || '',
          status: 'not-started',
          totalSeconds: 0,
          lastRunSeconds: 0
        });
      }
      manifest.steps = steps;
      writeManifest(found.folder, manifest);
      syncProjectToDb(manifest, found.folder);
      persistDb();
      log('[Projects] ' + id + ': added ' + stepIntake.length + ' step file(s); ' + steps.length + ' in the project now');
      return { manifest: manifest, folder: found.folder };
    },

    // Amend 18 (v3.6.0): set, change or clear the project's
    // source file (the storage rules at the top of this file
    // carry the ruling). setSource(id, path) copies the
    // picked file into the project folder and points the
    // manifest at it -- the old copy is retired only after
    // the new one is safely in; setSource(id, null) clears
    // the pointer and removes the copy. The operator's
    // original file is never touched: the program only ever
    // works on the copy it made.
    setSource: function(id, sourcePath) {
      var found = findProject(id);
      if (!found) {
        throw new Error('Project not found.');
      }
      var manifest = found.manifest;
      var oldName = manifest.source || null;
      if (!sourcePath) {
        if (oldName) {
          var oldFile = path.join(found.folder, oldName);
          if (fs.existsSync(oldFile)) {
            fs.unlinkSync(oldFile);
          }
        }
        manifest.source = null;
        writeManifest(found.folder, manifest);
        syncProjectToDb(manifest, found.folder);
        persistDb();
        log('[Projects] ' + id + ': source file cleared');
        return { manifest: manifest, folder: found.folder };
      }
      if (!fs.existsSync(sourcePath) || !fs.statSync(sourcePath).isFile()) {
        throw new Error('Source file not found: ' + sourcePath);
      }
      var destName = placeSourceFile(found.folder, sourcePath, oldName);
      if (oldName && oldName !== destName) {
        var staleFile = path.join(found.folder, oldName);
        if (fs.existsSync(staleFile)) {
          fs.unlinkSync(staleFile);
        }
      }
      manifest.source = destName;
      writeManifest(found.folder, manifest);
      syncProjectToDb(manifest, found.folder);
      persistDb();
      log('[Projects] ' + id + ': source file set to ' + destName);
      return { manifest: manifest, folder: found.folder };
    },

    listProjects: function(filters) {
      filters = filters || {};
      if (!db) {
        return [];
      }
      var where = [];
      var params = [];
      if (filters.query) {
        where.push('(name LIKE ? OR description LIKE ?)');
        params.push('%' + filters.query + '%');
        params.push('%' + filters.query + '%');
      }
      if (filters.kind) {
        where.push('LOWER(kind) = LOWER(?)');
        params.push(filters.kind);
      }
      if (filters.species) {
        where.push('LOWER(species) LIKE LOWER(?)');
        params.push('%' + filters.species + '%');
      }
      var sql = 'SELECT * FROM projects' + (where.length ? ' WHERE ' + where.join(' AND ') : '') + ' ORDER BY starred DESC, name ASC';
      var stmt = db.prepare(sql);
      stmt.bind(params);
      var out = [];
      while (stmt.step()) {
        var row = stmt.getAsObject();
        var agg = db.exec('SELECT COUNT(*), MAX(date), SUM(CASE WHEN run_number = 1 THEN total_seconds END), SUM(CASE WHEN date = (SELECT MAX(date) FROM runs r2 WHERE r2.project_id = runs.project_id) THEN total_seconds END) FROM runs WHERE project_id = ?', [row.id]);
        var runCount = 0, lastRunDate = null, firstRunSeconds = null, lastRunSeconds = null;
        if (agg.length && agg[0].values.length) {
          runCount = agg[0].values[0][0] || 0;
          lastRunDate = agg[0].values[0][1] || null;
          firstRunSeconds = agg[0].values[0][2];
          lastRunSeconds = agg[0].values[0][3];
        }
        var stepRows = db.exec('SELECT step_order, name, file_name, status FROM steps WHERE project_id = ? ORDER BY step_order ASC', [row.id]);
        var stepList = [];
        if (stepRows.length) {
          for (var i = 0; i < stepRows[0].values.length; i++) {
            stepList.push({ order: stepRows[0].values[i][0], name: stepRows[0].values[i][1], file: stepRows[0].values[i][2], status: stepRows[0].values[i][3] });
          }
        }
        out.push({
          id: row.id,
          name: row.name,
          description: row.description || '',
          kind: row.kind || '',
          species: row.species || '',
          finishedSize: { l: row.finished_l, w: row.finished_w, t: row.finished_t, units: row.units || 'in' },
          requiredBlank: { l: row.blank_l, w: row.blank_w, tMin: row.blank_t_min, units: row.units || 'in' },
          zZeroReference: row.z_zero_reference,
          starred: !!row.starred,
          folderPath: row.folder_path,
          photoFile: row.photo_file || null,
          sourceFile: row.source_file || null,
          runCount: runCount,
          lastRunDate: lastRunDate,
          firstRunSeconds: firstRunSeconds,
          lastRunSeconds: lastRunSeconds,
          steps: stepList
        });
      }
      stmt.free();
      return out;
    },

    photoDataUrl: function(id) {
      var found = findProject(id);
      if (!found || !found.manifest.photo) {
        return null;
      }
      var file = path.join(found.folder, found.manifest.photo);
      if (!fs.existsSync(file)) {
        return null;
      }
      var size = fs.statSync(file).size;
      if (size > 6 * 1024 * 1024) {
        return null;
      }
      var ext = path.extname(file).toLowerCase();
      var mime = (ext === '.png') ? 'image/png' : 'image/jpeg';
      return 'data:' + mime + ';base64,' + fs.readFileSync(file).toString('base64');
    },

    // Reads the manifest (source of truth) and verifies every step
    // file against it (Q4). Returns {project, folder, mismatches}.
    openProject: function(id) {
      var found = findProject(id);
      if (!found) {
        throw new Error('Project ' + id + ' was not found in the Projects folder.');
      }
      var manifest = found.manifest;
      var mismatches = [];
      var steps = manifest.steps || [];
      for (var i = 0; i < steps.length; i++) {
        var s = steps[i];
        var file = path.join(found.folder, s.file);
        if (!fs.existsSync(file)) {
          mismatches.push({ order: s.order, name: s.name, expectedSize: s.fileSize, actualSize: null });
          continue;
        }
        var size = fs.statSync(file).size;
        var sha = sha256File(file);
        if (size !== s.fileSize || sha !== s.fileSha256) {
          mismatches.push({ order: s.order, name: s.name, expectedSize: s.fileSize, actualSize: size });
        }
      }
      // Keep the index honest: the manifest is the truth.
      syncProjectToDb(manifest, found.folder);
      persistDb();
      var project = JSON.parse(JSON.stringify(manifest));
      project.folderPath = found.folder;
      return { project: project, folder: found.folder, mismatches: mismatches };
    },

    // Q4 accept: manifest adopts the changed file; the caller clears
    // that step's resume bank using the returned OLD identity.
    acceptChangedStep: function(id, order) {
      var found = findProject(id);
      if (!found) {
        throw new Error('Project not found.');
      }
      var manifest = found.manifest;
      var step = null;
      for (var i = 0; i < (manifest.steps || []).length; i++) {
        if (manifest.steps[i].order === order) {
          step = manifest.steps[i];
        }
      }
      if (!step) {
        throw new Error('Step ' + order + ' not found.');
      }
      var file = path.join(found.folder, step.file);
      if (!fs.existsSync(file)) {
        throw new Error('The step file is missing from the project folder.');
      }
      var oldIdentity = { fileName: step.file, fileSize: step.fileSize };
      step.fileSize = fs.statSync(file).size;
      step.fileSha256 = sha256File(file);
      delete step.hashBlocked;
      writeManifest(found.folder, manifest);
      syncProjectToDb(manifest, found.folder);
      persistDb();
      log('[Projects] ' + id + ' step ' + order + ' (' + step.name + '): changed file accepted, manifest updated');
      return { oldIdentity: oldIdentity, manifest: manifest };
    },

    // Q4 decline: the step stays blocked from running until the
    // mismatch is resolved (accept, or restore the original file).
    declineChangedStep: function(id, order) {
      var found = findProject(id);
      if (!found) {
        throw new Error('Project not found.');
      }
      var manifest = found.manifest;
      for (var i = 0; i < (manifest.steps || []).length; i++) {
        if (manifest.steps[i].order === order) {
          manifest.steps[i].hashBlocked = true;
        }
      }
      writeManifest(found.folder, manifest);
      syncProjectToDb(manifest, found.folder);
      persistDb();
      return { manifest: manifest };
    },

    setZZero: function(id, ref) {
      if (ref !== 'wasteboard' && ref !== 'material-top') {
        throw new Error('Z-zero reference must be "wasteboard" or "material-top".');
      }
      var found = findProject(id);
      if (!found) {
        throw new Error('Project not found.');
      }
      found.manifest.zZeroReference = ref;
      writeManifest(found.folder, found.manifest);
      syncProjectToDb(found.manifest, found.folder);
      persistDb();
      return { manifest: found.manifest };
    },

    // The carve-again setup (design section 3 + Q8): resets the steps
    // for a new run, records the run with the actual blank thickness
    // Dennis entered and the species actually used, and works out
    // where the run starts.
    startRun: function(id, opts) {
      opts = opts || {};
      var found = findProject(id);
      if (!found) {
        throw new Error('Project not found.');
      }
      var manifest = found.manifest;
      if (!manifest.zZeroReference) {
        throw new Error('This project has no Z-zero reference recorded — set it before running.');
      }
      if (!(manifest.steps || []).length) {
        throw new Error('This project has no step files yet — add step files before running it.');
      }
      var blankThickness = (typeof opts.blankThickness === 'number' && isFinite(opts.blankThickness)) ? opts.blankThickness : null;
      var belowMin = (blankThickness !== null && typeof manifest.requiredBlank.tMin === 'number') ? (blankThickness < manifest.requiredBlank.tMin) : false;
      var runNumber = 1;
      var runs = manifest.runs || [];
      for (var i = 0; i < runs.length; i++) {
        runNumber = Math.max(runNumber, (runs[i].run || 0) + 1);
      }
      var runEntry = {
        run: runNumber,
        date: new Date().toISOString(),
        totalSeconds: 0,
        completed: false,
        speciesUsed: opts.speciesUsed || manifest.species || '',
        blankThickness: blankThickness
      };
      runs.push(runEntry);
      manifest.runs = runs;
      var steps = manifest.steps || [];
      var flattenOrder = null;
      for (var s = 0; s < steps.length; s++) {
        steps[s].status = 'not-started';
        if (flattenOrder === null && isFlattenStepName(steps[s].name)) {
          flattenOrder = steps[s].order;
        }
      }
      var flattened = !!opts.flattened;
      manifest.activeRun = { run: runNumber, startedAt: new Date().toISOString(), flattened: flattened, stepOrder: null };
      writeManifest(found.folder, manifest);
      syncProjectToDb(manifest, found.folder);
      persistDb();
      currentRun = { projectId: id, runNumber: runNumber, flattened: flattened, flattenOrder: flattenOrder, stepTimes: {} };
      stepBinding = null;
      var firstOrder = null;
      for (var f = 0; f < steps.length; f++) {
        if (!flattened && flattenOrder !== null) {
          firstOrder = flattenOrder;
          break;
        }
        if (flattened && steps[f].order === flattenOrder) {
          continue;
        }
        firstOrder = steps[f].order;
        break;
      }
      return {
        runNumber: runNumber,
        needsWizard: (!flattened && flattenOrder === null),
        firstOrder: firstOrder,
        belowMin: belowMin,
        flattenOrder: flattenOrder
      };
    },

    loadStep: function(id, order) {
      var found = findProject(id);
      if (!found) {
        throw new Error('Project not found.');
      }
      var step = null;
      var steps = found.manifest.steps || [];
      for (var i = 0; i < steps.length; i++) {
        if (steps[i].order === order) {
          step = steps[i];
        }
      }
      if (!step) {
        throw new Error('Step ' + order + ' not found.');
      }
      if (step.hashBlocked) {
        throw new Error('Step ' + order + ' (' + step.name + ') is blocked: its file changed after the project was saved and the change was not accepted.');
      }
      var file = path.join(found.folder, step.file);
      if (!fs.existsSync(file)) {
        throw new Error('The step file is missing from the project folder.');
      }
      // Integrity at run time too: never run a silently changed file.
      var size = fs.statSync(file).size;
      if (size !== step.fileSize || sha256File(file) !== step.fileSha256) {
        throw new Error('Step ' + order + ' (' + step.name + ') has changed since this project was saved — open the project and decide before running it.');
      }
      return {
        fileName: step.file,
        fileSize: size,
        content: fs.readFileSync(file, 'utf8'),
        step: step
      };
    },

    noteStepStarted: function(id, order) {
      stepBinding = { projectId: id, order: order };
      var found = findProject(id);
      if (!found) {
        return;
      }
      var manifest = found.manifest;
      for (var i = 0; i < (manifest.steps || []).length; i++) {
        if (manifest.steps[i].order === order) {
          manifest.steps[i].status = 'running';
        }
      }
      if (manifest.activeRun) {
        manifest.activeRun.stepOrder = order;
      }
      writeManifest(found.folder, manifest);
      syncProjectToDb(manifest, found.folder);
      persistDb();
    },

    // Called by the server when a job ends. Identifies the project
    // step by the live binding, or by matching the file identity
    // against every manifest (an operator may run a step file by
    // hand). outcome: 'finished' | 'stopped'. Returns a summary or
    // null when the job was not a project step.
    noteStepOutcome: function(info) {
      var target = null;
      var found = null;
      if (stepBinding) {
        found = findProject(stepBinding.projectId);
        if (found) {
          for (var i = 0; i < (found.manifest.steps || []).length; i++) {
            if (found.manifest.steps[i].order === stepBinding.order) {
              target = found.manifest.steps[i];
            }
          }
        }
      }
      if (!target && info && info.fileName) {
        var scanned = scanProjectFolders();
        for (var s = 0; s < scanned.length && !target; s++) {
          var steps = scanned[s].manifest.steps || [];
          for (var j = 0; j < steps.length; j++) {
            if (steps[j].file === info.fileName && (typeof info.fileSize !== 'number' || steps[j].fileSize === info.fileSize)) {
              found = scanned[s];
              target = steps[j];
              break;
            }
          }
        }
      }
      if (!target || !found) {
        return null;
      }
      var manifest = found.manifest;
      var seconds = (typeof info.elapsedMs === 'number' && info.elapsedMs > 0) ? Math.round(info.elapsedMs / 1000) : 0;
      var runCompleted = false;
      if (info.outcome === 'finished') {
        target.status = 'done';
        target.lastRunSeconds = seconds;
        target.totalSeconds = (target.totalSeconds || 0) + seconds;
        if (currentRun && currentRun.projectId === manifest.id) {
          currentRun.stepTimes[target.order] = seconds;
        }
      } else {
        target.status = 'stopped';
      }
      // Run completion: every step done.
      if (manifest.activeRun) {
        var allDone = true;
        for (var k = 0; k < (manifest.steps || []).length; k++) {
          if (manifest.steps[k].status !== 'done') {
            allDone = false;
          }
        }
        if (allDone) {
          var total = 0;
          if (currentRun && currentRun.projectId === manifest.id) {
            for (var key in currentRun.stepTimes) {
              total += currentRun.stepTimes[key];
            }
          }
          if (!total) {
            for (var t = 0; t < manifest.steps.length; t++) {
              total += manifest.steps[t].lastRunSeconds || 0;
            }
          }
          for (var r = 0; r < (manifest.runs || []).length; r++) {
            if (manifest.runs[r].run === manifest.activeRun.run) {
              manifest.runs[r].totalSeconds = total;
              manifest.runs[r].completed = true;
            }
          }
          manifest.activeRun = null;
          runCompleted = true;
          if (currentRun && currentRun.projectId === manifest.id) {
            currentRun = null;
          }
        }
      }
      writeManifest(found.folder, manifest);
      syncProjectToDb(manifest, found.folder);
      persistDb();
      if (stepBinding && stepBinding.projectId === manifest.id && stepBinding.order === target.order) {
        stepBinding = null;
      }
      log('[Projects] ' + manifest.id + ' step ' + target.order + ' (' + target.name + ') ' + info.outcome + (runCompleted ? ' — run complete' : ''));
      return { projectId: manifest.id, order: target.order, runCompleted: runCompleted };
    },

    armWizardCapture: function(id) {
      wizardCaptureFor = id;
      return true;
    },

    wizardCaptureArmed: function() {
      return wizardCaptureFor;
    },

    // Q5: the surfacing wizard flattened the blank for a project with
    // no flatten step of its own; save that pass as step 01.
    noteWizardJobFinished: function(queueText) {
      if (!wizardCaptureFor) {
        return null;
      }
      var id = wizardCaptureFor;
      wizardCaptureFor = null;
      var found = findProject(id);
      if (!found) {
        return null;
      }
      var manifest = found.manifest;
      var steps = (manifest.steps || []).slice().sort(function(a, b) {
        return b.order - a.order;
      });
      // Renumber existing steps up by one, highest first so file
      // renames never collide.
      for (var i = 0; i < steps.length; i++) {
        var st = steps[i];
        var newOrder = st.order + 1;
        var newName = stepFileName(newOrder, st.name, path.extname(st.file) || '.gcode');
        var oldPath = path.join(found.folder, st.file);
        var newPath = path.join(found.folder, newName);
        if (fs.existsSync(oldPath)) {
          fs.renameSync(oldPath, newPath);
        }
        st.order = newOrder;
        st.file = newName;
      }
      var flatName = stepFileName(1, 'Flatten', '.gcode');
      var flatPath = path.join(found.folder, flatName);
      durableWrite(flatPath, String(queueText), false);
      var flatStep = {
        order: 1,
        name: 'Flatten',
        file: flatName,
        fileSize: fs.statSync(flatPath).size,
        fileSha256: sha256File(flatPath),
        toolNote: 'Surfacing bit (saved from the surfacing wizard)',
        status: 'done',
        totalSeconds: 0,
        lastRunSeconds: 0
      };
      steps.push(flatStep);
      steps.sort(function(a, b) {
        return a.order - b.order;
      });
      manifest.steps = steps;
      if (manifest.activeRun) {
        manifest.activeRun.flattened = true;
      }
      writeManifest(found.folder, manifest);
      syncProjectToDb(manifest, found.folder);
      persistDb();
      log('[Projects] ' + id + ': surfacing wizard pass saved as step 01 (' + flatName + ')');
      return { projectId: id, fileName: flatName };
    },

    getActiveRunInfo: function() {
      if (!currentRun) {
        return null;
      }
      var found = findProject(currentRun.projectId);
      if (!found) {
        return null;
      }
      var activeOrder = stepBinding ? stepBinding.order : (found.manifest.activeRun ? found.manifest.activeRun.stepOrder : null);
      var activeStep = null;
      var allSteps = found.manifest.steps || [];
      for (var i = 0; i < allSteps.length; i++) {
        if (allSteps[i].order === activeOrder) {
          activeStep = allSteps[i];
        }
      }
      return {
        projectId: currentRun.projectId,
        projectName: found.manifest.name,
        stepOrder: activeOrder,
        stepName: activeStep ? activeStep.name : null,
        stepFileName: activeStep ? activeStep.file : null,
        stepsTotal: allSteps.length,
        runNumber: currentRun.runNumber
      };
    },

    // For tests/diagnostics.
    _internals: {
      sha256Text: sha256Text,
      findProject: findProject,
      scanProjectFolders: scanProjectFolders
    }
  };

  return engine;
}

module.exports = {
  createEngine: createEngine,
  formatProjectId: formatProjectId,
  parseProjectIdNum: parseProjectIdNum,
  computeRequiredBlank: computeRequiredBlank,
  sanitizeFolderName: sanitizeFolderName,
  sanitizeStepName: sanitizeStepName,
  isFlattenStepName: isFlattenStepName,
  stepFileName: stepFileName
};
// --- Projects + Carve Database engine (projects-engine-v1, v3.0, Dec 11 2026) END ---
