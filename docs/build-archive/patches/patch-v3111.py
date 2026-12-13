import hashlib, pathlib, shutil, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
src = root / 'src'

def copy(a, b):
    shutil.copyfile(a, b)
    print('copied', a, '->', b)

# v3.1.11 (Dec 12 2026) -- ONE Dennis order from the voice
# call while he was flattening Jsea's blank on v3.1.10:
#
# SAVE-AS-YOU-GO FOR THE WHOLE SURFACING WIZARD FORM
# (20:46 EST): "Is there a way to store the input from
# the surfacing wizard? Because I'm tired of constantly
# changing my bit diameter and depth of cut and this
# and that." Root cause (surfacing-v25.js): the wizard's
# form store, localStorage 'lastSurfacingTool', is only
# WRITTEN at job-generation time (the writes sit in
# createSurfaceGcode and createSlabFlattenGcode). Open
# the wizard, change values, close without generating,
# and the changes are lost -- the next open restores the
# stale set from the last generated job.
#
# The fix is the v3.1.8 points-store pattern
# (surfSlabSavePoints on every mutation) applied to the
# whole form: a new surfFormSaveNow() collects the form
# EXACTLY as createSurfaceGcode collects it -- same
# fields, same canonical-millimeter storage, same
# inch-mode conversions -- and writes the store at once.
# surfFormBindSave() wires it to every form field's
# 'change' and 'input' events, bound at the END of
# populateSurfaceToolForm (after the restore and the
# inches-on-open conversion, so opening the wizard
# writes nothing and restore behavior is unchanged).
# The slab dialogue's finish-height sync
# (surfSlabFinishTyped) also saves, since it writes a
# form field programmatically. The generate-time writes
# stay exactly as they are -- harmless duplicates of the
# same write.
#
# Two deliberate differences from the generate path,
# both about what a FORM store should hold:
# (1) a numeric field that is momentarily blank or
#     half-typed keeps its previously stored value
#     instead of being written as null;
# (2) the cup path's derived surfaceFinalDepth (a plan
#     artifact createSurfaceGcode computes during
#     generation) is not replicated -- the store holds
#     the Final Cut Depth the operator actually sees in
#     the field; generation re-derives its own value,
#     so plan output is unchanged (harness AW proves the
#     generated G-code is byte-identical to v3.1.10).
#
# Nothing else changes: v3.1.3-v3.1.10 (slab wizard,
# surface-aware passes, continuous travel, measurement
# persistence + manual entry, runaway protection, the
# v3.1.6 connection gate, the splash/thunder, the
# startup alarm lock, inches-on-open, the coffee
# dialog, the Grain Direction label, stored-zero
# reuse) are as shipped. New sources: surfacing-v26.js
# / main-v28.js / app-index-v44.html /
# package-v3.1.11.json. main changes are the build
# label only; websocket-v21.js, jog-v4.js and index.js
# are untouched and not in this deploy.
copy(src/'surfacing-v25.js', src/'surfacing-v26.js')
copy(src/'main-v27.js', src/'main-v28.js')
copy(root/'app-index-v43.html', root/'app-index-v44.html')
copy(src/'package-v3.1.10.json', src/'package-v3.1.11.json')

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
# surfacing-v26.js -- save-as-you-go for the whole wizard form.
# =====================================================================

FORM_SAVE_FUNCS = r'''
function surfFormSaveNow() {
  // SBL (v3.1.11, Dec 12 2026): SAVE-AS-YOU-GO -- Dennis
  // (20:46 EST): "Is there a way to store the input from
  // the surfacing wizard? Because I'm tired of constantly
  // changing my bit diameter and depth of cut and this
  // and that." Until now the wizard's saved state
  // ('lastSurfacingTool') was only WRITTEN when a job was
  // generated: open the wizard, change the bit diameter
  // or the depth of cut, close without generating, and
  // the changes were gone -- the next open restored the
  // stale set from the last generated job. This collects
  // the form exactly as createSurfaceGcode collects it
  // (same fields, same canonical-millimeter storage,
  // same conversions when the form is showing inches)
  // and writes the store NOW, the moment a field
  // changes -- the same pattern as the v3.1.8 points
  // store (surfSlabSavePoints on every mutation). The
  // generate-time writes stay as they are.
  // Two deliberate differences from the generate path,
  // both about what a FORM store should hold: a numeric
  // field that is momentarily blank or half-typed keeps
  // its previously stored value instead of being saved
  // as null, and the cup path's derived surfaceFinalDepth
  // (a plan artifact createSurfaceGcode computes during
  // generation) is not replicated -- the store holds the
  // Final Cut Depth the operator actually sees in the
  // field; generation re-derives its own value as
  // before, so plan output is unchanged.
  try {
    var raw = localStorage.getItem("lastSurfacingTool");
    var data = raw ? JSON.parse(raw) : {};
    if (!data || typeof data != "object") { data = {}; }
    var inch = surfCurrentUnits == "in";
    function putStr(key, v) { if (v != undefined) { data[key] = v; } }
    function putNum(key, v, isFeed) {
      if (!isFinite(v)) { return; }
      if (inch) { v = isFeed ? Math.round(v * 25.4) : v * 25.4; }
      data[key] = v;
    }
    // String-valued fields first, exactly as the
    // generate path stores them (raw field values); the
    // inch conversions below then turn the length and
    // feed values numeric, again exactly as it does.
    putStr("surfaceDiameter", $("#surfaceDiameter").val());
    putStr("surfaceStepover", $("#surfaceStepover").val());
    putStr("surfaceFeedrate", $("#surfaceFeedrate").val());
    putStr("surfaceX", $("#surfaceX").val());
    putStr("surfaceY", $("#surfaceY").val());
    putStr("surfaceType", $("input[name='surfaceType']:checked").val());
    putStr("surfaceRPM", $('#surfaceRPM').val());
    putStr("surfaceCoolant", $('#surfaceCoolant').val());
    putStr("surfaceFraming", $('#surfaceFraming').val());
    putStr("surfaceDirection", $('#surfaceDirection').val());
    putStr("surfaceCupMode", $('#surfaceCupMode').val());
    putStr("surfaceCupSide", $('#surfaceCupSide').val());
    putStr("surfaceSlabSide", $('#surfaceSlabSide').val());
    if (inch) {
      putNum("surfaceDiameter", parseFloat($("#surfaceDiameter").val()), false);
      putNum("surfaceFeedrate", parseFloat($("#surfaceFeedrate").val()), true);
      putNum("surfaceX", parseFloat($("#surfaceX").val()), false);
      putNum("surfaceY", parseFloat($("#surfaceY").val()), false);
    }
    putNum("surfaceDepth", parseFloat($("#surfaceDepth").val()), false);
    putNum("surfaceFinalDepth", parseFloat($("#surfaceFinalDepth").val()), false);
    putNum("surfaceCupE1S1", parseFloat($('#surfaceCupE1S1').val()), false);
    putNum("surfaceCupE1M", parseFloat($('#surfaceCupE1M').val()), false);
    putNum("surfaceCupE1S2", parseFloat($('#surfaceCupE1S2').val()), false);
    putNum("surfaceCupE2S1", parseFloat($('#surfaceCupE2S1').val()), false);
    putNum("surfaceCupE2M", parseFloat($('#surfaceCupE2M').val()), false);
    putNum("surfaceCupE2S2", parseFloat($('#surfaceCupE2S2').val()), false);
    putNum("surfaceCupFinished", parseFloat($('#surfaceCupFinished').val()), false);
    putNum("surfaceSlabFinish", parseFloat($('#surfaceSlabFinish').val()), false);
    data.surfaceSlabPoints = surfSlabPoints;
    data.surfaceUnits = surfCurrentUnits;
    localStorage.setItem("lastSurfacingTool", JSON.stringify(data));
  } catch (e) {}
}

function surfFormBindSave() {
  // SBL (v3.1.11): wire save-as-you-go into the wizard
  // form -- every field the generate path saves writes
  // the store on 'change' AND on 'input' (typing counts;
  // the write is a few hundred bytes). Bound at the end
  // of populateSurfaceToolForm, AFTER the restore and
  // the inches-on-open conversion, so opening the wizard
  // writes nothing: restore behavior is unchanged.
  try {
    var ids = ["#surfaceUnits", "#surfaceDiameter", "#surfaceStepover", "#surfaceFeedrate", "#surfaceRPM",
      "#surfaceX", "#surfaceY", "#surfaceDirection", "#surfaceDepth", "#surfaceFinalDepth",
      "#surfaceCupMode", "#surfaceCupSide", "#surfaceCupE1S1", "#surfaceCupE1M", "#surfaceCupE1S2",
      "#surfaceCupE2S1", "#surfaceCupE2M", "#surfaceCupE2S2", "#surfaceCupFinished",
      "#surfaceSlabSide", "#surfaceSlabFinish", "#surfaceCoolant", "#surfaceFraming"];
    $(ids.join(", ")).on("change input", function() { surfFormSaveNow(); });
    $("input[name='surfaceType']").on("change input", function() { surfFormSaveNow(); });
  } catch (e) {}
}
'''

patch(src/'surfacing-v26.js', [
    # (1) the save-as-you-go collect + bind functions,
    # right after surfCupSaveHeights (the v3.1.8 store
    # that pioneered persist-where-the-state-lives here)
    ('''    data.surfaceUnits = surfCurrentUnits;
    localStorage.setItem("lastSurfacingTool", JSON.stringify(data));
  } catch (e) {}
}

function surfJogPress(fam, axis, sign, ev) {''',
     '''    data.surfaceUnits = surfCurrentUnits;
    localStorage.setItem("lastSurfacingTool", JSON.stringify(data));
  } catch (e) {}
}
''' + FORM_SAVE_FUNCS + '''
function surfJogPress(fam, axis, sign, ev) {''', 1),
    # (2) bind at the end of populateSurfaceToolForm,
    # after the restore + inches-on-open conversion
    ('''  $('#surfaceUnits').val("in");
  surfUnitsChanged();

}''',
     '''  $('#surfaceUnits').val("in");
  surfUnitsChanged();

  // SBL v3.1.11: save-as-you-go -- from here on, every
  // change to a wizard field writes the saved state at
  // once (surfFormSaveNow), so values set without
  // generating a job are still there on the next open.
  surfFormBindSave();
}''', 1),
    # (3) the slab dialogue's finish-height field syncs
    # into the form programmatically -- persist it too
    ('''function surfSlabFinishTyped() {
  var v = $("#surfSlabFinishIn").val();
  $("#surfaceSlabFinish").val(v);
  surfSlabPlanUpdate();''',
     '''function surfSlabFinishTyped() {
  var v = $("#surfSlabFinishIn").val();
  $("#surfaceSlabFinish").val(v);
  surfFormSaveNow(); // SBL v3.1.11: the typed finish height syncs into the form -- save it with the rest of the form
  surfSlabPlanUpdate();''', 1),
])

# =====================================================================
# main-v28.js -- build label only.
# =====================================================================

patch(src/'main-v28.js', [
    ('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.10";',
     'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.11";', 1),
])

# =====================================================================
# app-index-v44.html -- stamps only.
# =====================================================================

patch(root/'app-index-v44.html', [
    ('      <!-- SBL (app-index-v43, v3.1.10, Dec 12 2026): the lightning\n           flash overlay. main-v27 fires it at the exact moment',
     '      <!-- SBL (app-index-v44, v3.1.11, Dec 12 2026): the lightning\n           flash overlay. main-v28 fires it at the exact moment', 1),
    ('title="Struck By Lightning build v3.1.10 - based on OpenBuilds CONTROL v1.0.390"',
     'title="Struck By Lightning build v3.1.11 - based on OpenBuilds CONTROL v1.0.390"', 1),
    ('<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.10</span>',
     '<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.11</span>', 1),
    ('        <!-- SBL (app-index-v43, v3.1.10, Dec 12 2026): the startup',
     '        <!-- SBL (app-index-v44, v3.1.11, Dec 12 2026): the startup', 1),
    ('      <!-- SBL (app-index-v43, v3.1.10, Dec 12 2026): the Buy Me a',
     '      <!-- SBL (app-index-v44, v3.1.11, Dec 12 2026): the Buy Me a', 1),
])

# =====================================================================
# package-v3.1.11.json -- version stamp
# =====================================================================

patch(src/'package-v3.1.11.json', [
    ('  "version": "3.1.10",', '  "version": "3.1.11",', 1),
])

for f in ('surfacing-v26.js', 'main-v28.js', 'package-v3.1.11.json'):
    data = (src/f).read_bytes()
    print(f, len(data), hashlib.sha256(data).hexdigest())
data = (root/'app-index-v44.html').read_bytes()
print('app-index-v44.html', len(data), hashlib.sha256(data).hexdigest())
print('PATCH-V3111-OK')
