import hashlib, pathlib, shutil, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
src = root / 'src'

def copy(a, b):
    shutil.copyfile(a, b)
    print('copied', a, '->', b)

# v3.1.10 (Dec 12 2026) -- TWO Dennis orders from the voice
# call while he was flattening Jsea's blank on v3.1.9:
#
# 1. "GRAIN DIRECTION" LABEL (20:33 EST): the surfacing
#    wizard's "Surface Direction" label reads "Grain
#    Direction" -- the passes follow the wood's grain, and
#    that is the word he thinks in. LABEL ONLY: the
#    #surfaceDirection select, its X/Y values, the
#    saved-state keys and the pass math are untouched, and
#    no internal identifier is renamed.
#
# 2. STORED-ZERO REUSE (20:35 EST; full spec in
#    slab-flattening-design.md, "Stored-zero reuse -- ask
#    about the bit first"): if Z was already zeroed off the
#    wasteboard and that zero is stored, then when the
#    flattening wizard opens it asks "Has the bit been
#    changed?" FIRST. Bit NOT changed -> revert to (use)
#    the stored zero: the zeroing step is skipped and the
#    flow proceeds on the stored Z0, with the stored zero
#    announced on screen. Bit changed -> the fresh
#    zero-off-the-wasteboard flow runs exactly as today,
#    and setting the new zero refreshes the record. No
#    stored zero on record -> no question, the zero flow
#    runs as today. This REFINES the earlier standing rule
#    ("Z is always re-zeroed first"): re-zeroing is forced
#    only when the bit changed. The record kept is only the
#    fact + moment a zero was set in the wizard's zero flow;
#    the work zero itself lives in the controller's EEPROM
#    as today, and reusing the stored zero sends NOTHING to
#    the machine. "Clear all captured points" deliberately
#    does NOT clear the zero record -- the points belong to
#    a slab, the zero belongs to the bit in the spindle.
#
# Nothing else changes: v3.1.3-v3.1.9 (slab wizard,
# surface-aware passes, continuous travel, measurement
# persistence + manual entry, runaway protection, the
# v3.1.6 connection gate, the splash/thunder, the startup
# alarm lock, inches-on-open, the coffee dialog) are as
# shipped. New sources: surfacing-v25.js / main-v27.js /
# app-index-v43.html / package-v3.1.10.json. main changes
# are the build label only; websocket-v21.js, jog-v4.js
# and index.js are untouched and not in this deploy.
copy(src/'surfacing-v24.js', src/'surfacing-v25.js')
copy(src/'main-v26.js', src/'main-v27.js')
copy(root/'app-index-v42.html', root/'app-index-v43.html')
copy(src/'package-v3.1.9.json', src/'package-v3.1.10.json')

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
# surfacing-v25.js -- (1) the Grain Direction label;
# (2) stored-zero reuse in the Slab Flattening wizard.
# =====================================================================

ZERO_FUNCS = r'''
// SBL (v3.1.10, Dec 12 2026): STORED-ZERO REUSE -- Dennis,
// live at the machine on v3.1.9 (20:35 EST): if Z was
// already zeroed off the wasteboard and that zero is stored,
// then when the flattening wizard opens it should ask "Has
// the bit been changed?" Bit NOT changed -> revert to the
// stored zero, skip the zeroing step, proceed on the stored
// Z0. Bit changed -> the fresh zero-off-the-wasteboard flow
// runs, as now. This REFINES the earlier standing rule ("Z
// is always re-zeroed first"): re-zeroing is forced only
// when the bit changed.
// The record kept here is only the FACT and the MOMENT a
// wasteboard zero was set in this wizard's zero flow -- the
// work zero itself lives in the controller's EEPROM, exactly
// as today (G10 P0 L20 Z0). Nothing is sent to the machine
// when the stored zero is reused: there is nothing to send.
// "Clear all captured points" deliberately does NOT clear
// this record: the points belong to a slab, the zero belongs
// to the bit in the spindle -- clearing one must never
// silently drop the other.
var SURF_SLAB_ZERO_KEY = "surfSlabZero";

function surfSlabSaveZero() {
  surfSlabZeroStored = { setAt: Date.now() };
  try { localStorage.setItem(SURF_SLAB_ZERO_KEY, JSON.stringify(surfSlabZeroStored)); } catch (e) {}
}

function surfSlabLoadZero() {
  surfSlabZeroStored = null;
  var raw = null;
  try { raw = localStorage.getItem(SURF_SLAB_ZERO_KEY); } catch (e) {}
  if (!raw) { return false; }
  var rec = null;
  try { rec = JSON.parse(raw); } catch (e) { return false; }
  if (rec && isFinite(parseFloat(rec.setAt))) {
    surfSlabZeroStored = { setAt: parseFloat(rec.setAt) };
    return true;
  }
  return false;
}

function surfSlabZeroWhen() {
  if (!surfSlabZeroStored || !isFinite(surfSlabZeroStored.setAt)) { return "earlier"; }
  try { return new Date(surfSlabZeroStored.setAt).toLocaleString(); } catch (e) { return "earlier"; }
}

function surfSlabZeroNote() {
  // Shown on the capture screens while this session runs on
  // the stored zero, so it is never a silent assumption.
  if (!surfSlabZeroFromStore || !surfSlabZeroStored) { return ""; }
  return "<p><b>Z zero: using the stored wasteboard zero</b> (set " + surfSlabZeroWhen() + ") - you said the bit has not changed, so the zero step was skipped.</p>";
}

function surfSlabZeroUseStored() {
  // The NO answer: the bit has NOT changed -- the stored
  // wasteboard zero stands. No G-code is sent (the zero
  // lives in the controller already); the flow proceeds
  // straight to capturing on the stored Z0.
  surfSlabZeroed = true;
  surfSlabZeroFromStore = true;
  surfSlabRender();
  surfSlabMsg("Using the stored wasteboard zero (set " + surfSlabZeroWhen() + ") - the bit has not changed, so there was nothing to re-zero. Capture away.");
}

function surfSlabZeroBitChanged() {
  // The YES answer: a changed bit means a fresh zero -- the
  // zero flow runs exactly as it always has, and setting
  // the new zero refreshes the stored record
  // (surfSlabSetZero -> surfSlabSaveZero).
  surfSlabZeroAsked = true;
  surfSlabRender();
  surfSlabMsg("Bit changed - set a fresh Z zero off the wasteboard below, same as always.");
}

function surfSlabToDisp(mmVal) {'''

QUESTION_BRANCH = r'''function surfSlabRender() {
  var side2 = $("#surfaceSlabSide").val() == "2";
  if (!surfSlabZeroed && surfSlabZeroStored && !surfSlabZeroAsked) {
    // SBL v3.1.10: a stored wasteboard zero is on record --
    // Dennis's question comes FIRST, before any zero step:
    // "Has the bit been changed?" Same bit -> the stored
    // zero stands and the zero step is skipped; bit changed
    // -> the fresh zero flow below, exactly as always.
    $("#surfSlabBody").html(
      "<p style='font-size:1.15em;'><b>" + (side2 ? "Side 2 - the slab is flipped" : "Side 1 - flatten the first face") + "</b></p>" +
      "<p style='font-size:1.15em;'><b>Has the bit been changed?</b></p>" +
      "<p>Z was already zeroed off the wasteboard in this wizard - the stored zero was set " + surfSlabZeroWhen() + " and still lives on the controller. If the same bit is still in the spindle, that zero stands and there is nothing to re-zero. If you changed the bit, its length is different - zero again.</p>" +
      "<p id='surfSlabMsg' class='fg-cyan'></p>" +
      "<p><button class='button primary' onclick='surfSlabZeroUseStored()'>No - same bit, use the stored zero</button> " +
      "<button class='button' onclick='surfSlabZeroBitChanged()'>Yes - bit changed, zero again</button></p>"
    );
    return;
  }
  if (!surfSlabZeroed) {'''

patch(src/'surfacing-v25.js', [
    # (1) the label -- the ONLY user-visible "Surface
    # Direction" in the wizard (grep-verified: one hit).
    ('           <label class="cell-sm-6">Surface Direction</label>',
     '           <label class="cell-sm-6">Grain Direction</label>', 1),
    # (2a) the slab header comment gains the v3.1.10 note
    ('''//     side against the true face. On Side 2 the wizard prompts
//     "What is your finish height?" and the passes run from the
//     flipped slab's captured heights down to that finish height.
// =====================================================================''',
     '''//     side against the true face. On Side 2 the wizard prompts
//     "What is your finish height?" and the passes run from the
//     flipped slab's captured heights down to that finish height.
//   - v3.1.10 (Dennis, 20:35 EST): STORED-ZERO REUSE. If a
//     wasteboard zero was already set in this wizard and is
//     on record, opening the wizard asks "Has the bit been
//     changed?" first -- bit unchanged, the stored zero
//     stands and the zero step is skipped; bit changed, the
//     fresh zero flow runs as always. The pass-direction
//     field is also labelled "Grain Direction" from this
//     version (Dennis, 20:33 EST) -- label only.
// =====================================================================''', 1),
    # (2b) the stored-zero state vars, beside the points state
    ('''var surfSlabPoints = [];
var surfSlabZeroed = false;''',
     '''var surfSlabPoints = [];
var surfSlabZeroed = false;

// SBL (v3.1.10, Dec 12 2026): STORED-ZERO REUSE state -- see
// surfSlabSaveZero below. surfSlabZeroStored holds the
// record ({ setAt: epoch ms }) when a wasteboard zero was
// set in this wizard's zero flow; surfSlabZeroAsked marks
// that Dennis has answered "bit changed" on this open (so
// the zero flow shows); surfSlabZeroFromStore marks that
// this session is running on the stored zero (the capture
// screens say so).
var surfSlabZeroStored = null;
var surfSlabZeroAsked = false;
var surfSlabZeroFromStore = false;''', 1),
    # (2c) the v3.1.8 persistence comment gains the refinement
    ('''// point; Z is still re-zeroed off the wasteboard first (the
// dictated safety rule -- it is the POINTS that resume).''',
     '''// point; Z is still re-zeroed off the wasteboard first (the
// dictated safety rule -- it is the POINTS that resume).
// v3.1.10 refines that rule (Dennis, 20:35 EST): when a
// stored wasteboard zero is on record, the wizard asks
// about the bit first, and an unchanged bit keeps the
// stored zero -- see surfSlabSaveZero / surfSlabLoadZero.''', 1),
    # (2d) the zero-record functions, right after the points store
    ('function surfSlabToDisp(mmVal) {', ZERO_FUNCS, 1),
    # (2e) opening the wizard loads the zero record + resets
    ('''function surfSlabOpen() {
  surfSlabLoadPoints(); // SBL v3.1.8: pick up the saved captures - the flow resumes at the first missing point
  surfJogTravelStop(); // SBL v3.1.8: opening the dialogue never leaves a travel running
  surfSlabZeroed = false;''',
     '''function surfSlabOpen() {
  surfSlabLoadPoints(); // SBL v3.1.8: pick up the saved captures - the flow resumes at the first missing point
  surfSlabLoadZero(); // SBL v3.1.10: a stored wasteboard zero changes the first screen -- the wizard asks about the bit
  surfJogTravelStop(); // SBL v3.1.8: opening the dialogue never leaves a travel running
  surfSlabZeroed = false;
  surfSlabZeroAsked = false;
  surfSlabZeroFromStore = false;''', 1),
    # (2f) the question branch at the top of the render
    ('''function surfSlabRender() {
  var side2 = $("#surfaceSlabSide").val() == "2";
  if (!surfSlabZeroed) {''',
     QUESTION_BRANCH, 1),
    # (2g) the stored-zero note on the review screen
    ('''      "<p style='font-size:1.15em;'><b>All six heights captured</b></p>" +''',
     '''      "<p style='font-size:1.15em;'><b>All six heights captured</b></p>" +
      surfSlabZeroNote() +''', 1),
    # (2h) the stored-zero note on the capture screen
    ('''    "<p style='font-size:1.15em;'>Point <b>" + next + " of 6</b> - jog the carriage to the point, lower the bit to a touch, then Capture. The height is pulled from the machine readout.</p>" +''',
     '''    "<p style='font-size:1.15em;'>Point <b>" + next + " of 6</b> - jog the carriage to the point, lower the bit to a touch, then Capture. The height is pulled from the machine readout.</p>" +
    surfSlabZeroNote() +''', 1),
    # (2i) setting the zero records it
    (r'''  sendGcode("G21\nG10 P0 L20 Z0\n");
  surfSlabZeroed = true;
  surfSlabRender();''',
     r'''  sendGcode("G21\nG10 P0 L20 Z0\n");
  surfSlabZeroed = true;
  surfSlabSaveZero(); // SBL v3.1.10: record the stored zero -- the next open asks about the bit before asking for a re-zero
  surfSlabZeroFromStore = false;
  surfSlabRender();''', 1),
    # (2j) Clear-all: the zero record survives, deliberately
    ('''  // persisted, so a reopen starts empty too; persistence
  // never traps the operator with a dead slab's numbers.
  surfSlabPoints = [];''',
     '''  // persisted, so a reopen starts empty too; persistence
  // never traps the operator with a dead slab's numbers.
  // v3.1.10: the stored-ZERO record is deliberately NOT
  // cleared here -- the points belong to a slab, the zero
  // belongs to the bit in the spindle. Clearing one must
  // never silently drop the other.
  surfSlabPoints = [];''', 1),
])

# =====================================================================
# main-v27.js -- build label only.
# =====================================================================

patch(src/'main-v27.js', [
    ('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.9";',
     'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.10";', 1),
])

# =====================================================================
# app-index-v43.html -- stamps only.
# =====================================================================

patch(root/'app-index-v43.html', [
    ('      <!-- SBL (app-index-v42, v3.1.9, Dec 12 2026): the lightning\n           flash overlay. main-v26 fires it at the exact moment',
     '      <!-- SBL (app-index-v43, v3.1.10, Dec 12 2026): the lightning\n           flash overlay. main-v27 fires it at the exact moment', 1),
    ('title="Struck By Lightning build v3.1.9 - based on OpenBuilds CONTROL v1.0.390"',
     'title="Struck By Lightning build v3.1.10 - based on OpenBuilds CONTROL v1.0.390"', 1),
    ('<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.9</span>',
     '<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.10</span>', 1),
    ('        <!-- SBL (app-index-v42, v3.1.9, Dec 12 2026): the startup',
     '        <!-- SBL (app-index-v43, v3.1.10, Dec 12 2026): the startup', 1),
    ('      <!-- SBL (app-index-v42, v3.1.9, Dec 12 2026): the Buy Me a',
     '      <!-- SBL (app-index-v43, v3.1.10, Dec 12 2026): the Buy Me a', 1),
])

# =====================================================================
# package-v3.1.10.json -- version stamp
# =====================================================================

patch(src/'package-v3.1.10.json', [
    ('  "version": "3.1.9",', '  "version": "3.1.10",', 1),
])

for f in ('surfacing-v25.js', 'main-v27.js', 'package-v3.1.10.json'):
    data = (src/f).read_bytes()
    print(f, len(data), hashlib.sha256(data).hexdigest())
data = (root/'app-index-v43.html').read_bytes()
print('app-index-v43.html', len(data), hashlib.sha256(data).hexdigest())
print('PATCH-V3110-OK')
