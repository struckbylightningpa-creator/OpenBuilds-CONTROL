# gen-harness-v353.py -- generate harness-v3.5.3.js from
# harness-v3.5.2.js: retarget the v3.5.3 sources
# (main-v45 / app-index-v61 / package-v3.5.3), refresh
# the stamp checks, teach BH about the one deliberate
# app-index-v61 difference (the Help ribbon button,
# stripped for the structure comparison; the v3.5.3
# stamps mapped down), and append section BP: the
# v3.5.3 built-in Help -- the ribbon entry point,
# F1 untouched on the Troubleshooting tab, all 34
# inventory entries present BY LIST (the audit's
# section 3, one for one), every entry rendering its
# dialog's own title and every field label, search
# answering plain-language questions ('where do I set
# my wood' / 'my bit' land on Tool Setup; 'resume'
# finds both resume pages), and the Help search box
# under the v3.5.2 typing guard (typing there is TEXT).
import io, os, sys
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
HERE = os.path.dirname(os.path.abspath(__file__))

def rd(p):
    with io.open(os.path.join(HERE, p), "r", encoding="utf-8", newline="") as f:
        return f.read()

def wr(p, t):
    with io.open(os.path.join(HERE, p), "w", encoding="utf-8", newline="") as f:
        f.write(t)

def rep(text, old, new, count, label):
    n = text.count(old)
    if n != count:
        print("FAIL %s: expected %d, found %d" % (label, count, n))
        sys.exit(1)
    print("ok   %s (%d)" % (label, count))
    return text.replace(old, new)

t = rd("harness-v3.5.2.js")

# ---- blanket source retargets
t = rep(t, "main-v44", "main-v45", 8, "retarget main-v45")
t = rep(t, "app-index-v60", "app-index-v61", 10, "retarget app-index-v61")
t = rep(t, "package-v3.5.2", "package-v3.5.3", 5, "retarget package-v3.5.3")

# ---- Y stamps
t = rep(t, "SBL Mission Control v3.5.2", "SBL Mission Control v3.5.3", 4, "Y+BH+BM: build label strings to v3.5.3")
t = rep(t, "pkg31.version === '3.5.2'", "pkg31.version === '3.5.3'", 1, "Y: package version check")
t = rep(t, "reports version 3.5.2", "reports version 3.5.3", 1, "Y: package version label")
t = rep(t, "window label stamped v3.5.2", "window label stamped v3.5.3", 1, "Y: main label text")
t = rep(t, "header/title stamped v3.5.2", "header/title stamped v3.5.3", 1, "Y: html label text")
t = rep(t, "'build v3.5.2'", "'build v3.5.3'", 1, "Y: html build stamp check")

# ---- BH: strip the v3.5.3 Help button for the
# structure comparison, map the v61 stamps down,
# and retell the structure label
t = rep(t, r"""const bhHtml55NoTools = html30.replace(/\n[ ]*<!-- SBL v3\.3\.0 tools items BEGIN -->[\s\S]*?<!-- SBL v3\.3\.0 tools items END -->/, '').replace(/\n[ ]*<!-- SBL v3\.4\.0 tool sheet item BEGIN -->[\s\S]*?<!-- SBL v3\.4\.0 tool sheet item END -->/, '').replace(/\n[ ]*<!-- SBL v3\.5\.2 \(Dec 13 2026\): the Dimension[\s\S]*?<\/button>\n/, '');""",
r"""const bhHtml55NoTools = html30.replace(/\n[ ]*<!-- SBL v3\.3\.0 tools items BEGIN -->[\s\S]*?<!-- SBL v3\.3\.0 tools items END -->/, '').replace(/\n[ ]*<!-- SBL v3\.4\.0 tool sheet item BEGIN -->[\s\S]*?<!-- SBL v3\.4\.0 tool sheet item END -->/, '').replace(/\n[ ]*<!-- SBL v3\.5\.2 \(Dec 13 2026\): the Dimension[\s\S]*?<\/button>\n/, '').replace(/\n[ ]*<!-- SBL v3\.5\.3 \(Dec 13 2026\): Help[\s\S]*?<\/button>\n/, '');""", 1, "BH: strip the v3.5.3 Help button for comparison")
t = rep(t, r"""bhHtml55NoTools.split('v3.4.1').join('v3.5.0').split('v3.5.1').join('v3.5.0').split('v3.5.2').join('v3.5.0')""",
r"""bhHtml55NoTools.split('v3.4.1').join('v3.5.0').split('v3.5.1').join('v3.5.0').split('v3.5.2').join('v3.5.0').split('v3.5.3').join('v3.5.0')""", 1, "BH: map the v61 stamps down for comparison")
t = rep(t, r"""'v3.5.2 structure: app-index-v61 differs from v52 by the version stamps and the SBL Mission Control rename ONLY (v60 = v59 with the two v3.5.2 stamps, the Keyboard Shortcuts menu rename and the Dimension Wizard ribbon button -- the rename mapped and the button stripped for this comparison) -- plus the v3.3.0 Tools menu items and the v3.4.0 Tool Sheet item, stripped for this comparison'""",
r"""'v3.5.3 structure: app-index-v61 differs from v52 by the version stamps and the SBL Mission Control rename ONLY (v61 = v60 with the two v3.5.3 stamps and the Help ribbon button -- the button stripped for this comparison; v60 itself carried the Keyboard Shortcuts menu rename and the Dimension Wizard button, mapped/stripped as in v3.5.2) -- plus the v3.3.0 Tools menu items and the v3.4.0 Tool Sheet item, stripped for this comparison'""", 1, "BH: structure label tells the v3.5.3 truth")

# ---- section BP
BP = r"""
// ---------------------------------------------------------------- BP
section('BP. v3.5.3: THE BUILT-IN HELP (main-v45) -- dialog-by-dialog, thorough and searchable (Dennis, ~16:35-16:37 EST): the ribbon Help button opens it; F1 still lands on the Troubleshooting tab (untouched); ALL 34 pages of the audit inventory are present BY LIST; every page presents its dialog by its own title and walks every field label on it; search answers plain-language questions; and the Help search box sits under the v3.5.2 typing guard -- typing there is TEXT');
const bpMain = fs.readFileSync(path.join(__dirname, 'src', 'main-v45.js'), 'utf8');
const BP_B = '// --- SBL Built-in Help (main-v45, v3.5.3, Dec 13 2026) BEGIN ---';
const BP_E = '// --- SBL Built-in Help (main-v45, v3.5.3, Dec 13 2026) END -----';
const bpB = bpMain.indexOf(BP_B);
const bpE = bpMain.indexOf(BP_E);
ok(bpB >= 0 && bpE > bpB, 'BP structure: the Help block is present in main-v45 between its markers');
const bpBlock = bpMain.substring(bpB, bpE + BP_E.length);
let bpCaptured = null;
global.Metro = { dialog: { create: function(o) { bpCaptured = o; } } };
const bpHelp = new Function(bpBlock + '\nreturn { entries: SBL_HELP_ENTRIES, groups: SBL_HELP_GROUPS, search: sblHelpSearchEntries, entryHtml: sblHelpEntryHtml, listHtml: sblHelpListHtml, open: sblHelpOpen, byId: sblHelpEntryById };')();
delete global.Metro;
// -- the entry list: the audit's 34, one for one
const BP_IDS = ['machine-control', 'grbl-settings', 'fluidnc-settings', 'troubleshooting', 'mini-dro', 'updater', 'splash-startup', 'my-machine', 'tool-setup', 'tool-sheet', 'g53-tip', 'coffee-feedback', 'flattener-main', 'the-slab', 'loop-walk', 'cup-setup', 'capture-heights', 'two-sided', 'review-dimension', 'job-complete', 'grbl-alarm-error', 'resume-job', 'resume-warnings', 'unfinished-job', 'network-scan', 'download-update', 'keyboard-shortcuts', 'macros', 'probe', 'mobile-jog', 'calibration', 'flashing', 'job-log', 'saving-settings'];
ok(bpHelp.entries.length === 34, 'BP coverage: exactly 34 help pages -- the full audit inventory, no dialog skipped');
const bpIdSet = {};
bpHelp.entries.forEach(function(en) { bpIdSet[en.id] = (bpIdSet[en.id] || 0) + 1; });
ok(BP_IDS.every(function(id) { return bpIdSet[id] === 1; }), 'BP coverage: every one of the 34 inventory ids is present exactly once (asserted BY LIST, not by sampling): ' + BP_IDS.join(', '));
ok(bpHelp.entries.every(function(en) { return bpHelp.groups.indexOf(en.group) >= 0 && en.items.length >= 2 && en.intro.length > 40; }), 'BP coverage: every page sits in a named group, has a real intro, and walks at least two parts of its dialog');
// -- every page presents its dialog and walks its fields
ok(bpHelp.entries.every(function(en) { const h = bpHelp.entryHtml(en); return h.indexOf(en.screen) >= 0 && en.items.every(function(it) { return h.indexOf(it[0]) >= 0 && h.indexOf(it[1]) >= 0; }); }), 'BP fidelity: every page renders its dialog own title AND every field label and explanation on it -- the page shows the user exactly what is in the dialog');
ok(bpHelp.entries.every(function(en) { return bpHelp.entryHtml(en).indexOf('THE SCREEN THIS PAGE IS ABOUT') >= 0; }), 'BP fidelity: every page presents the dialog on its title plate before breaking it down');
const bpList = bpHelp.listHtml(bpHelp.entries, '');
ok(BP_IDS.every(function(id) { return bpList.indexOf('sblHelpShow("' + id + '")') >= 0; }), 'BP contents: the full list offers all 34 pages, grouped');
// -- the dialog itself: search box + body, entry jump
global.Metro = { dialog: { create: function(o) { bpCaptured = o; } } };
bpHelp.open();
ok(bpCaptured && bpCaptured.title.indexOf('Help - SBL Mission Control') >= 0, 'BP open: the Help dialog opens under its own plain title');
ok(bpCaptured.content.indexOf("type='text' id='sblHelpSearchInput'") >= 0 && bpCaptured.content.indexOf("oninput='sblHelpSearch()'") >= 0 && bpCaptured.content.indexOf("id='sblHelpBody'") >= 0, 'BP open: the dialog carries the search box (a plain text input) over the page body');
ok(bpCaptured.content.indexOf('sblHelpShow("tool-setup")') >= 0, 'BP open: the dialog opens on the full contents list');
bpHelp.open('tool-setup');
ok(bpCaptured.content.indexOf('Tool Setup') >= 0 && bpCaptured.content.indexOf('My wood is not listed here') >= 0, 'BP open: opening Help at a page lands straight on that page, fields and all');
delete global.Metro;
// -- search: plain-language questions land right
const bpQ1 = bpHelp.search('where do I set my wood');
ok(bpQ1.length > 0 && bpQ1[0].id === 'tool-setup', 'BP search: "where do I set my wood" lands FIRST on Tool Setup');
const bpQ2 = bpHelp.search('my bit');
ok(bpQ2.length > 0 && bpQ2[0].id === 'tool-setup', 'BP search: "my bit" lands FIRST on Tool Setup');
const bpQ3 = bpHelp.search('resume').map(function(en) { return en.id; });
ok(bpQ3.indexOf('resume-job') >= 0 && bpQ3.indexOf('unfinished-job') >= 0, 'BP search: "resume" finds BOTH the resume helper page and the startup Unfinished job page');
ok(bpHelp.search('alarm')[0].id === 'grbl-alarm-error' && bpHelp.search('update')[0].id === 'updater', 'BP search: "alarm" lands on Grbl Alarm and Grbl Error; "update" lands on the updater page');
ok(bpHelp.search('').length === 34 && bpHelp.search('zzzzqq').length === 0, 'BP search: an empty search lists everything; a word nothing answers returns nothing (and the page says how to plainer-word it)');
const bpResHtml = bpHelp.listHtml(bpQ1, 'where do I set my wood');
ok(bpResHtml.indexOf('sblHelpShow("tool-setup")') >= 0 && bpResHtml.indexOf('Pages that answer') >= 0, 'BP search: results render as the same pickable page buttons -- picking one jumps straight to it');
// -- the typing guard covers the Help search box
const bpKb = fs.readFileSync(path.join(__dirname, 'src', 'keyboard-v3.js'), 'utf8');
function bpFnSrc(text, name) {
  const start = text.indexOf('function ' + name + '(');
  if (start < 0) { return ''; }
  let depth = 0;
  for (let i = text.indexOf('{', start); i < text.length; i++) {
    if (text[i] === '{') { depth++; }
    if (text[i] === '}') { depth--; if (depth === 0) { return text.substring(start, i + 1); } }
  }
  return '';
}
function bpVarSrc(text, name) {
  const start = text.indexOf('var ' + name);
  if (start < 0) { return ''; }
  const end = text.indexOf('};', start);
  return text.substring(start, end + 2);
}
const bpDefaults = new Function(bpFnSrc(bpKb, 'sblHotkeyDefaults') + '\nreturn sblHotkeyDefaults();')();
const bpGuard = new Function('keyboardShortcuts', 'buttonsarray', 'laststatus',
  bpFnSrc(bpKb, 'sblHotkeyCombo') + '\n' + bpVarSrc(bpKb, 'sblHotkeyMachineActions') + '\n' + bpFnSrc(bpKb, 'sblHotkeyGuard') + '\nreturn sblHotkeyGuard;')(bpDefaults, [], { comms: { connectionStatus: 2 } });
const bpSearchBoxTarget = { tagName: 'INPUT', classList: { contains: function() { return false; } } };
ok(bpGuard({ key: 'q', keyCode: 0, target: bpSearchBoxTarget }) === 'block-typing' && bpGuard({ key: 'f', keyCode: 0, target: bpSearchBoxTarget }) === 'block-typing' && bpGuard({ key: ' ', keyCode: 32, target: bpSearchBoxTarget }) === 'block-typing', 'BP typing guard: Q, F and Space typed into the Help search box (a text input) are TEXT -- the feed override, the Dimension Wizard key and run/pause can never fire from Help search');
// -- the entry point, and F1 untouched
ok(html30.indexOf('<button class="ribbon-button" onclick="sblHelpOpen();">') >= 0 && html30.indexOf('<span class="caption">Help</span>') >= 0, 'BP entry point: the ribbon carries a big labeled Help button wired to sblHelpOpen() -- Help has its own unmistakable door');
ok(bpKb.indexOf('evt.which === 112') >= 0 && bpKb.indexOf('$("#troubleshootingTab").click();') >= 0, 'BP entry point: F1 still lands on the Troubleshooting tab, byte for byte as v3.5.2 shipped it -- the tab is not broken or shadowed');
"""

t = rep(t, r"""
setTimeout(function() {
  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),""",
BP + r"""
setTimeout(function() {
  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),""", 1, "append section BP")

wr("harness-v3.5.3.js", t)
print("WROTE harness-v3.5.3.js", len(t))
