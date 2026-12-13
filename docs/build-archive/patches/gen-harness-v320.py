import pathlib, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
text = (root / 'harness-v3.1.18.js').read_text(encoding='utf-8')

def rep(old, new, count):
    global text
    n = text.count(old)
    if n != count:
        print(f'FAIL: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    text = text.replace(old, new)

# Blanket retargets to the v3.2.0 file set. surfacing-v32 is NOT
# in this build, so the G-code identity bases (AZ/BA/BC against
# the v3.1.16 generator) stand exactly as they were.
rep('index-v31', 'index-v32', 26)
rep('main-v35', 'main-v36', 11)
rep('app-index-v51', 'app-index-v52', 13)
rep('package-v3.1.18', 'package-v3.2.0', 2)

# Section Y stamps -> 3.2.0 (same shape as every bump).
rep("section('Y. v3.1.18 stamps",
    "section('Y. v3.2.0 stamps", 1)
rep("ok(pkg31.version === '3.1.18', 'package-v3.2.0.json reports version 3.1.18');",
    "ok(pkg31.version === '3.2.0', 'package-v3.2.0.json reports version 3.2.0');", 1)
rep('ok(main15.indexOf(\'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.18";\') >= 0, \'main-v36 window label stamped v3.1.18\');',
    'ok(main15.indexOf(\'var SBL_BUILD_LABEL = "Struck By Lightning v3.2.0";\') >= 0, \'main-v36 window label stamped v3.2.0\');', 1)
rep("ok(html30.indexOf('Struck By Lightning v3.1.18') >= 0 && html30.indexOf('build v3.1.18') >= 0, 'app-index-v52 header/title stamped v3.1.18');",
    "ok(html30.indexOf('Struck By Lightning v3.2.0') >= 0 && html30.indexOf('build v3.2.0') >= 0, 'app-index-v52 header/title stamped v3.2.0');", 1)
rep("ok(html30.indexOf('Struck By Lightning v3.1.17') < 0 && html30.indexOf('build v3.1.17') < 0 && main15.indexOf('Struck By Lightning v3.1.17') < 0, 'no stale v3.1.17 user-visible labels (the v2.0.3 lesson)');",
    "ok(html30.indexOf('Struck By Lightning v3.1.18') < 0 && html30.indexOf('build v3.1.18') < 0 && main15.indexOf('Struck By Lightning v3.1.18') < 0, 'no stale v3.1.18 user-visible labels (the v2.0.3 lesson)');", 1)

# BF fixups: section BF is the v3.1.18 build's own record -- it
# compares the v3.1.17 and v3.1.18 generations and must keep
# reading THOSE files, not the retargeted current set.
rep("const bfIdxNew = fs.readFileSync(path.join(__dirname, 'src', 'index-v32.js'), 'utf8');",
    "const bfIdxNew = fs.readFileSync(path.join(__dirname, 'src', 'index-v31.js'), 'utf8');", 1)
rep("const bfMainNew = fs.readFileSync(path.join(__dirname, 'src', 'main-v36.js'), 'utf8');",
    "const bfMainNew = fs.readFileSync(path.join(__dirname, 'src', 'main-v35.js'), 'utf8');", 1)
rep("const bfHtmlNew = fs.readFileSync(path.join(__dirname, 'app-index-v52.html'), 'utf8');",
    "const bfHtmlNew = fs.readFileSync(path.join(__dirname, 'app-index-v51.html'), 'utf8');", 1)
rep("bfIdxNew.indexOf('index-v32, v3.1.18')",
    "bfIdxNew.indexOf('index-v31, v3.1.18')", 1)
rep("// SBL (index-v32, v3.1.18, Dec 13 2026): NO startup",
    "// SBL (index-v31, v3.1.18, Dec 13 2026): NO startup", 1)
rep("bfHtmlOld.split('app-index-v50').join('app-index-v52')",
    "bfHtmlOld.split('app-index-v50').join('app-index-v51')", 1)
rep(".join('main-v36 fires')",
    ".join('main-v35 fires')", 1)

# The final tally waits for the updater's simulated end-to-end
# tests as well as the projects engine tests.
rep("  runEngineTests().then(function() {",
    "  runEngineTests().then(function() {\n    return runUpdaterTests();\n  }).then(function() {", 1)

# ---------------------------------------------------------------- BG
BG = r'''
// ---------------------------------------------------------------- BG
section('BG. v3.2.0: THE IN-PROGRAM UPDATER -- OBS-style window, git releases, tap-to-install (sbl-updater-v1 / update-v1 / index-v32)');
const idx32bg = fs.readFileSync(path.join(__dirname, 'src', 'index-v32.js'), 'utf8');
const idx31bg = fs.readFileSync(path.join(__dirname, 'src', 'index-v31.js'), 'utf8');
const bgMod = fs.readFileSync(path.join(__dirname, 'src', 'sbl-updater-v1.js'), 'utf8');
ok(bgMod.indexOf('struckbylightningpa-creator/OpenBuilds-CONTROL') >= 0, 'updater: the check targets Dennis\'s fork on GitHub');
ok(bgMod.indexOf('sbl-update-manifest.json') >= 0, 'updater: releases are read through the update manifest asset');
ok(idx32bg.indexOf("require('./sbl-updater.js')") >= 0 && idx32bg.indexOf('createUpdater') >= 0, 'server: index-v32 wires the updater module (try/catch, like the other engines)');
['sblUpdCheck', 'sblUpdOpen', 'sblUpdInstall', 'sblUpdCancel', 'sblUpdRestart', 'sblUpdClose', 'sblUpdGetState'].forEach(function(ev) {
  ok(idx32bg.indexOf("socket.on('" + ev + "'") >= 0, 'server: socket handler ' + ev + ' exists');
});
ok(idx32bg.indexOf('sblUpdater.autoCheck()') >= 0, 'server: the startup auto-check is armed (createApp timer)');
ok(!fs.existsSync(path.join(__dirname, 'src', 'surfacing-v33.js')), 'surfacing: no v33 -- the G-code generator is untouched by this build');
// index-v32 must be index-v31 with insertions ONLY: split v31 at
// the three patch anchors and walk v32 segment by segment.
const bgA1 = "} catch (projectsRequireErr) {\n  debug_log('[Projects] engine unavailable: ' + projectsRequireErr.message);\n  projectsEngine = null;\n}";
const bgA2 = "  socket.on('toggleMiniDro', function() {\n    toggleMiniDroWindow();\n  });";
const bgA3 = "      if (process.platform == 'darwin' || uploadedgcode.length > 1) {\n        showJogWindow()\n      }";
ok((idx31bg.split(bgA1).length - 1) === 1 && (idx31bg.split(bgA2).length - 1) === 1 && (idx31bg.split(bgA3).length - 1) === 1, 'the three patch anchors are unique in index-v31');
const bgP1 = idx31bg.indexOf(bgA1) + bgA1.length;
const bgP2 = idx31bg.indexOf(bgA2) + bgA2.length;
const bgP3 = idx31bg.indexOf(bgA3) + bgA3.length;
const bgSegs = [idx31bg.substring(0, bgP1), idx31bg.substring(bgP1, bgP2), idx31bg.substring(bgP2, bgP3), idx31bg.substring(bgP3)];
let bgPos = 0;
let bgSeqOk = true;
const bgGaps = [];
for (let bgI = 0; bgI < bgSegs.length; bgI++) {
  const bgAt = idx32bg.indexOf(bgSegs[bgI], bgPos);
  if (bgAt < 0) {
    bgSeqOk = false;
    break;
  }
  bgGaps.push(idx32bg.substring(bgPos, bgAt));
  bgPos = bgAt + bgSegs[bgI].length;
}
ok(bgSeqOk && bgPos === idx32bg.length, 'index-v32 is index-v31 with insertions ONLY -- every v3.1.18 byte survives in order, nothing else changed');
ok(bgGaps.length === 4 && bgGaps[1].indexOf("require('./sbl-updater.js')") >= 0 && bgGaps[1].indexOf('createUpdater') >= 0, 'insertion 1 (after the Projects block) is the updater wiring');
ok(bgGaps.length === 4 && bgGaps[2].indexOf("socket.on('sblUpdCheck'") >= 0 && bgGaps[2].indexOf("socket.on('sblUpdGetState'") >= 0, 'insertion 2 (after toggleMiniDro) is the updater socket handlers');
ok(bgGaps.length === 4 && bgGaps[3].indexOf('sblUpdater.autoCheck()') >= 0, 'insertion 3 (end of createApp) is the startup auto-check');
// main-v36 = main-v35 with the label swapped + the badge block.
const bgMainOld = fs.readFileSync(path.join(__dirname, 'src', 'main-v35.js'), 'utf8');
const bgMainNew = fs.readFileSync(path.join(__dirname, 'src', 'main-v36.js'), 'utf8');
const bgMainBase = bgMainOld.split('Struck By Lightning v3.1.18').join('Struck By Lightning v3.2.0');
ok(bgMainNew.indexOf(bgMainBase) === 0, 'main-v36 is main-v35 with the v3.2.0 label, plus additions at the end only');
const bgMainTail = bgMainNew.substring(bgMainBase.length);
ok(bgMainTail.indexOf("socket.on('sblUpdState'") >= 0 && bgMainTail.indexOf('sblUpdReadyBtn') >= 0 && bgMainTail.indexOf('sblUpdWireBadge') >= 0, 'the appended main-v36 block is the updater-ready badge wiring');
// app-index-v52 = v51 with stamps + exactly one inserted block.
const bgHtmlOld = fs.readFileSync(path.join(__dirname, 'app-index-v51.html'), 'utf8');
const bgHtmlNew = fs.readFileSync(path.join(__dirname, 'app-index-v52.html'), 'utf8');
const bgHtmlStamped = bgHtmlOld.split('app-index-v51').join('app-index-v52').split('main-v35 fires').join('main-v36 fires').split('v3.1.18').join('v3.2.0');
const bgBtnAnchor = '                </button>\n\n                <span class="title">Projects</span>';
const bgBtnBlock = [
  '                </button>',
  '',
  '                <!-- v3.2.0 (Dec 13 2026): the in-program updater.',
  '                     "Check for Updates" asks the server to look on',
  "                     Dennis's git for a newer release (the OBS-style",
  '                     updater window opens and shows the download);',
  '                     the green "Update Ready" badge stays hidden',
  '                     until a downloaded update is ready to install',
  "                     (main-v36 shows it on the server's sblUpdState",
  '                     broadcast) and reopens the updater window. -->',
  '                <button class="ribbon-button" onclick="socket.emit(\'sblUpdCheck\', true);">',
  '                  <span class="icon">',
  '                    <i class="fas fa-cloud-download-alt"></i>',
  '                  </span>',
  '                  <span class="caption">Check for<br>Updates</span>',
  '                </button>',
  '',
  '                <button class="ribbon-button" id="sblUpdReadyBtn" style="display:none;" onclick="socket.emit(\'sblUpdOpen\', true);">',
  '                  <span class="icon">',
  '                    <i class="fas fa-arrow-circle-up" style="color:#2ecc71;"></i>',
  '                  </span>',
  '                  <span class="caption">Update<br>Ready</span>',
  '                </button>',
  '',
  '                <span class="title">Projects</span>'
].join('\n');
ok((bgHtmlStamped.split(bgBtnAnchor).length - 1) === 1, 'the ribbon insertion anchor is unique in the stamped v52 base');
ok(bgHtmlNew === bgHtmlStamped.split(bgBtnAnchor).join(bgBtnBlock), 'app-index-v52 differs from v51 by the stamps and the two updater buttons ONLY');
ok(bgHtmlNew.indexOf("socket.emit('sblUpdCheck', true)") >= 0 && bgHtmlNew.indexOf('id="sblUpdReadyBtn"') >= 0, 'main window: Check for Updates button + hidden Update Ready badge are in the ribbon');
// The OBS-style window page itself.
const bgPage = fs.readFileSync(path.join(__dirname, 'src', 'update-v1.html'), 'utf8');
ok(bgPage.indexOf('<title>SBL Control Update</title>') >= 0, 'updater window: title is "SBL Control Update" (the OBS model: program name + Update)');
ok(bgPage.indexOf('id="sblUpdStatus"') >= 0, 'updater window: the status line is present');
ok(bgPage.indexOf('id="sblUpdBar"') >= 0, 'updater window: the progress bar is present');
ok(bgPage.indexOf('id="sblUpdLog"') >= 0, 'updater window: the scrolling log pane is present');
ok(bgPage.indexOf('id="btnHideLog"') >= 0 && bgPage.indexOf('Hide Log') >= 0 && bgPage.indexOf('Show Log') >= 0, 'updater window: the Hide Log / Show Log toggle is present');
ok(bgPage.indexOf('id="btnCancel"') >= 0 && bgPage.indexOf('>Cancel<') >= 0, 'updater window: the Cancel button is present');
ok(bgPage.indexOf('id="btnInstall"') >= 0 && bgPage.indexOf('Install Update') >= 0, 'updater window: the Install button is present (shown when ready)');
ok(bgPage.indexOf('id="btnRestart"') >= 0 && bgPage.indexOf('Restart Now') >= 0, 'updater window: the Restart button is present (shown when installed)');
ok(bgPage.indexOf("socket.on('sblUpdState'") >= 0 && bgPage.indexOf("socket.emit('sblUpdGetState')") >= 0, 'updater window: renders the server state broadcasts and asks for state on connect');
ok(bgPage.indexOf("socket.emit('sblUpdInstall')") >= 0 && bgPage.indexOf("socket.emit('sblUpdCancel')") >= 0 && bgPage.indexOf("socket.emit('sblUpdRestart')") >= 0 && bgPage.indexOf("socket.emit('sblUpdClose')") >= 0, 'updater window: its buttons emit the sblUpd* actions');

// The updater engine, exercised end to end against a simulated
// GitHub: a fake transport answers the release API, the manifest,
// and the file downloads (one through a redirect, one dripping
// slowly for the cancel test) while the "program folder" and the
// userData folder are temp directories.
async function runUpdaterTests() {
  const updMod = require(path.join(__dirname, 'src', 'sbl-updater-v1.js'));
  const { EventEmitter } = require('events');
  // -- pure helpers
  ok(updMod.compareVersions('3.2.0', '3.1.18') === 1, 'updater fn: 3.2.0 is newer than 3.1.18');
  ok(updMod.compareVersions('v3.2.1', '3.2.0') === 1, 'updater fn: a v-prefixed tag parses and compares');
  ok(updMod.compareVersions('3.1.18', '3.1.18') === 0, 'updater fn: equal versions compare equal');
  ok(updMod.compareVersions('3.1.17', '3.1.18') === -1, 'updater fn: 3.1.17 is older than 3.1.18');
  ok(updMod.isNewerVersion('3.2.0', '3.1.18') === true && updMod.isNewerVersion('3.1.18', '3.1.18') === false && updMod.isNewerVersion('banana', '3.1.18') === false, 'updater fn: isNewerVersion gates equality and garbage');
  ok(updMod.sanitizeRelPath('app/js/main.js') === 'app/js/main.js', 'updater fn: a normal relative path passes');
  ok(updMod.sanitizeRelPath('../evil.js') === null && updMod.sanitizeRelPath('app/../../evil.js') === null, 'updater fn: .. escapes are refused');
  ok(updMod.sanitizeRelPath('/abs/path.js') === null && updMod.sanitizeRelPath('C:/win.js') === null && updMod.sanitizeRelPath('C:\\win.js') === null, 'updater fn: absolute and drive-letter paths are refused');
  const bgGoodFiles = [{ path: 'index.js', asset: 'index.js', size: 9, sha256: 'a'.repeat(64) }];
  ok(updMod.validateManifest({ version: '3.2.1', files: bgGoodFiles }, '3.1.18').ok === true, 'updater fn: a sound manifest validates');
  ok(updMod.validateManifest({ version: '3.1.18', files: bgGoodFiles }, '3.1.18').ok === false, 'updater fn: a manifest that is not newer is refused');
  ok(updMod.validateManifest({ version: '3.2.1', files: [{ path: '../evil.js', asset: 'x', size: 1, sha256: 'a'.repeat(64) }] }, '3.1.18').ok === false, 'updater fn: a manifest with an escaping path is refused');
  ok(updMod.validateManifest({ version: '3.2.1', files: [{ path: 'a.js', asset: 'x', size: 1, sha256: 'xyz' }] }, '3.1.18').ok === false, 'updater fn: a manifest with a bad SHA-256 is refused');
  ok(updMod.validateManifest({ version: '3.2.1', files: [bgGoodFiles[0], bgGoodFiles[0]] }, '3.1.18').ok === false, 'updater fn: a manifest listing a file twice is refused');
  // -- simulated GitHub
  function fakeTransport(routes) {
    return function(urlStr, headers, onResponse) {
      const req = new EventEmitter();
      let resRef = null;
      req.destroyedFlag = false;
      req.destroy = function() {
        if (req.destroyedFlag) {
          return;
        }
        req.destroyedFlag = true;
        process.nextTick(function() {
          if (resRef) {
            resRef.emit('error', new Error('socket hang up'));
          }
          req.emit('error', new Error('socket hang up'));
        });
      };
      req.abort = req.destroy;
      process.nextTick(function() {
        if (req.destroyedFlag) {
          return;
        }
        const route = routes[urlStr] || { status: 404, chunks: [Buffer.from('{"message":"Not Found"}')] };
        const res = new EventEmitter();
        resRef = res;
        res.statusCode = route.status;
        res.headers = route.headers || {};
        onResponse(res);
        const chunks = route.chunks || [];
        let i = 0;
        function pushNext() {
          if (req.destroyedFlag) {
            return;
          }
          if (i < chunks.length) {
            res.emit('data', chunks[i]);
            i++;
            if (route.dripMs) {
              setTimeout(pushNext, route.dripMs);
            } else {
              process.nextTick(pushNext);
            }
          } else {
            res.emit('end');
          }
        }
        process.nextTick(pushNext);
      });
      return req;
    };
  }
  function shaOf(s) {
    return crypto.createHash('sha256').update(s).digest('hex');
  }
  const tmpU = fs.mkdtempSync(path.join(os.tmpdir(), 'sbl-upd-harness-'));
  function seedApp(dir) {
    fs.mkdirSync(path.join(dir, 'app', 'js'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.js'), 'OLD-INDEX');
    fs.writeFileSync(path.join(dir, 'app', 'js', 'main.js'), 'OLD-MAIN');
    fs.writeFileSync(path.join(dir, 'package.json'), '{"version":"3.1.18"}');
  }
  const NEWC = { 'index.js': 'NEW-INDEX-CONTENT', 'app/js/main.js': 'NEW-MAIN-CONTENT', 'package.json': '{"version":"3.2.1"}' };
  const ASSET_FOR = { 'index.js': 'index.js', 'app/js/main.js': 'app-js-main.js', 'package.json': 'package.json' };
  function manifestFor(shaOverride) {
    return {
      version: '3.2.1',
      files: Object.keys(NEWC).map(function(p) {
        return { path: p, asset: ASSET_FOR[p], size: Buffer.byteLength(NEWC[p]), sha256: (shaOverride && shaOverride[p]) || shaOf(NEWC[p]) };
      })
    };
  }
  function releaseRoutes(tag, manifest) {
    const release = {
      tag_name: tag,
      body: 'Test release notes.',
      assets: [{ name: 'sbl-update-manifest.json', browser_download_url: 'https://fake.test/dl/manifest' }].concat(Object.keys(NEWC).map(function(p) {
        return { name: ASSET_FOR[p], browser_download_url: 'https://fake.test/dl/' + ASSET_FOR[p] };
      }))
    };
    const routes = {};
    routes['https://fake.test/latest'] = { status: 200, chunks: [Buffer.from(JSON.stringify(release))] };
    routes['https://fake.test/dl/manifest'] = { status: 200, chunks: [Buffer.from(JSON.stringify(manifest || manifestFor(null)))] };
    routes['https://fake.test/dl/index.js'] = { status: 302, headers: { location: 'https://cdn.fake.test/index.js' }, chunks: [] };
    routes['https://cdn.fake.test/index.js'] = { status: 200, chunks: [Buffer.from('NEW-INDEX-'), Buffer.from('CONTENT')] };
    routes['https://fake.test/dl/app-js-main.js'] = { status: 200, chunks: [Buffer.from(NEWC['app/js/main.js'])] };
    routes['https://fake.test/dl/package.json'] = { status: 200, chunks: [Buffer.from(NEWC['package.json'])] };
    return routes;
  }
  function makeCtx(o) {
    return {
      appDir: o.appDir,
      userDataDir: o.userDataDir,
      currentVersion: '3.1.18',
      isElectron: !!o.electron,
      getStatus: function() { return o.status; },
      getWebPort: function() { return 3000; },
      getElectron: function() { return o.electron || null; },
      emit: function() {},
      log: function() {},
      transport: o.transport,
      latestUrl: 'https://fake.test/latest'
    };
  }
  // -- scenario: full flow (found -> downloaded -> locked -> installed)
  const appDir1 = path.join(tmpU, 'app1');
  const dataDir1 = path.join(tmpU, 'data1');
  fs.mkdirSync(appDir1, { recursive: true });
  fs.mkdirSync(dataDir1, { recursive: true });
  seedApp(appDir1);
  const status1 = { comms: { connectionStatus: 2 } };
  const electronCalls = [];
  const upd1 = updMod.createUpdater(makeCtx({
    appDir: appDir1,
    userDataDir: dataDir1,
    status: status1,
    transport: fakeTransport(releaseRoutes('v3.2.1', null)),
    electron: {
      app: {
        relaunch: function() { electronCalls.push('relaunch'); },
        exit: function() { electronCalls.push('exit'); }
      },
      BrowserWindow: null
    }
  }));
  const ready1 = await upd1.manualCheck();
  ok(ready1.phase === 'ready', 'updater fn: a newer release downloads to READY (simulated GitHub)');
  ok(ready1.latestVersion === '3.2.1' && ready1.progress === 100, 'updater fn: the ready state carries the new version and 100% progress');
  ok(ready1.notes === 'Test release notes.', 'updater fn: the release notes reach the window state');
  const stagedIndex = path.join(dataDir1, 'sbl-updates', '3.2.1', 'index.js');
  ok(fs.existsSync(stagedIndex) && fs.readFileSync(stagedIndex, 'utf8') === NEWC['index.js'], 'updater fn: files are staged under userData, byte-exact (incl. the redirected download)');
  ok(ready1.log.some(function(l) { return l.indexOf('Downloading https://fake.test/dl/index.js') >= 0; }), 'updater fn: the log lists each download URL (OBS-style)');
  ok(ready1.log.some(function(l) { return l.indexOf('SHA-256 verified') >= 0; }), 'updater fn: the log records the SHA-256 verifications');
  ok(fs.readFileSync(path.join(appDir1, 'index.js'), 'utf8') === 'OLD-INDEX', 'updater fn: downloading changed NOTHING in the running program');
  status1.comms.connectionStatus = 3;
  const lockedTry = await upd1.install();
  ok(lockedTry.phase === 'ready' && lockedTry.jobLocked === true, 'updater fn: install is LOCKED OUT while a job is playing');
  ok(fs.readFileSync(path.join(appDir1, 'index.js'), 'utf8') === 'OLD-INDEX', 'updater fn: the lockout refusal installed nothing');
  status1.comms.connectionStatus = 4;
  const lockedTry2 = await upd1.install();
  ok(lockedTry2.jobLocked === true && lockedTry2.phase === 'ready', 'updater fn: install is locked out while a job is paused too');
  status1.comms.connectionStatus = 2;
  const installed1 = await upd1.install();
  ok(installed1.phase === 'installed', 'updater fn: install completes once no job is running');
  ok(fs.readFileSync(path.join(appDir1, 'index.js'), 'utf8') === NEWC['index.js'] && fs.readFileSync(path.join(appDir1, 'app', 'js', 'main.js'), 'utf8') === NEWC['app/js/main.js'] && fs.readFileSync(path.join(appDir1, 'package.json'), 'utf8') === NEWC['package.json'], 'updater fn: the live files are the verified new files');
  ok(fs.readFileSync(path.join(appDir1, 'index.js.pre-v321'), 'utf8') === 'OLD-INDEX', 'updater fn: the outgoing file was backed up as .pre-v321');
  ok(installed1.log.some(function(l) { return l.indexOf('Backup: index.js') >= 0; }) && installed1.log.some(function(l) { return l.indexOf('Installed index.js') >= 0; }), 'updater fn: the install phase logs each backup and install');
  upd1.restart();
  ok(electronCalls.join(',') === 'relaunch,exit', 'updater fn: Restart (offered after install) relaunches the program on tap');
  // -- scenario: no published release yet (the pre-publish reality)
  const appDir2 = path.join(tmpU, 'app2');
  const dataDir2 = path.join(tmpU, 'data2');
  fs.mkdirSync(appDir2, { recursive: true });
  fs.mkdirSync(dataDir2, { recursive: true });
  seedApp(appDir2);
  const upd2 = updMod.createUpdater(makeCtx({ appDir: appDir2, userDataDir: dataDir2, status: { comms: { connectionStatus: 0 } }, transport: fakeTransport({}) }));
  const noneRes = await upd2.manualCheck();
  ok(noneRes.phase === 'none', 'updater fn: no published release yet reports NONE, not a crash (expected until the git publish lands)');
  ok(fs.readFileSync(path.join(appDir2, 'index.js'), 'utf8') === 'OLD-INDEX', 'updater fn: the no-release path changed nothing');
  // -- scenario: already up to date
  const appDir3 = path.join(tmpU, 'app3');
  const dataDir3 = path.join(tmpU, 'data3');
  fs.mkdirSync(appDir3, { recursive: true });
  fs.mkdirSync(dataDir3, { recursive: true });
  seedApp(appDir3);
  const upd3 = updMod.createUpdater(makeCtx({ appDir: appDir3, userDataDir: dataDir3, status: { comms: { connectionStatus: 0 } }, transport: fakeTransport(releaseRoutes('v3.1.18', null)) }));
  const uptodateRes = await upd3.manualCheck();
  ok(uptodateRes.phase === 'uptodate', 'updater fn: when the latest tag matches the running version, the answer is UP TO DATE');
  ok(!fs.existsSync(path.join(dataDir3, 'sbl-updates')), 'updater fn: the up-to-date path downloads nothing');
  // -- scenario: a downloaded file that fails its SHA-256 check
  const appDir4 = path.join(tmpU, 'app4');
  const dataDir4 = path.join(tmpU, 'data4');
  fs.mkdirSync(appDir4, { recursive: true });
  fs.mkdirSync(dataDir4, { recursive: true });
  seedApp(appDir4);
  const lieManifest = manifestFor({ 'index.js': shaOf('SOMETHING ELSE ENTIRELY') });
  const upd4 = updMod.createUpdater(makeCtx({ appDir: appDir4, userDataDir: dataDir4, status: { comms: { connectionStatus: 0 } }, transport: fakeTransport(releaseRoutes('v3.2.1', lieManifest)) }));
  const lieRes = await upd4.manualCheck();
  ok(lieRes.phase === 'error', 'updater fn: a SHA-256 mismatch kills the update with an error, never a READY');
  ok(fs.readFileSync(path.join(appDir4, 'index.js'), 'utf8') === 'OLD-INDEX', 'updater fn: the failed-verification path installed nothing');
  // -- scenario: cancel mid-download
  const appDir5 = path.join(tmpU, 'app5');
  const dataDir5 = path.join(tmpU, 'data5');
  fs.mkdirSync(appDir5, { recursive: true });
  fs.mkdirSync(dataDir5, { recursive: true });
  seedApp(appDir5);
  const dripRoutes = releaseRoutes('v3.2.1', null);
  dripRoutes['https://cdn.fake.test/index.js'] = { status: 200, dripMs: 25, chunks: [Buffer.from('NEW-'), Buffer.from('INDEX-'), Buffer.from('CONTENT')] };
  const upd5 = updMod.createUpdater(makeCtx({ appDir: appDir5, userDataDir: dataDir5, status: { comms: { connectionStatus: 0 } }, transport: fakeTransport(dripRoutes) }));
  const p5 = upd5.manualCheck();
  await new Promise(function(r) { setTimeout(r, 40); });
  upd5.cancel();
  const cancelRes = await p5;
  ok(cancelRes.phase === 'cancelled', 'updater fn: Cancel aborts a download cleanly');
  ok(fs.readFileSync(path.join(appDir5, 'index.js'), 'utf8') === 'OLD-INDEX', 'updater fn: after Cancel the running program is untouched');
  ok(!fs.existsSync(path.join(dataDir5, 'sbl-updates', '3.2.1')), 'updater fn: after Cancel the partial staging is removed');
  fs.rmSync(tmpU, { recursive: true, force: true });
}
delete global.laststatus;
'''

tail_marker = '\nsetTimeout(function() {'
idx = text.rfind(tail_marker)
if idx < 0:
    print('FAIL: final setTimeout block not found')
    sys.exit(1)
text = text[:idx] + BG + text[idx:]

out = root / 'harness-v3.2.0.js'
out.write_text(text, encoding='utf-8')
print('wrote', out, len(text), 'bytes')
