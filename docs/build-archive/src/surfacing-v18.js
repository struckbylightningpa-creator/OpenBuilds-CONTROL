var surfacingWizardTemplate = `
    <form>
      <div class="row mb-2">
        <div class="cell-sm-7">
          <div class="row mb-2 pb-2 border-bottom bd-gray">
            <label class="cell-sm-6">Units</label>
            <div class="cell-sm-6">
              <select id="surfaceUnits" data-role="input" data-clear-button="false" onchange="surfUnitsChanged()">
                <option value="mm" selected>Millimeters</option>
                <option value="in">Inches</option>
              </select>
            </div>
          </div>

          <div class="row mb-2">
            <label class="cell-sm-6">Surfacing Bit Diameter (<span class="surf-len-unit">mm</span>)</label>
            <div class="cell-sm-6">
              <input id="surfaceDiameter" type="number" data-role="input" data-clear-button="false" value="22" data-editable="true">
            </div>
          </div>

          <div class="row mb-2">
            <label class="cell-sm-6">Stepover</label>
            <div class="cell-sm-6">
              <input id="surfaceStepover" type="number" data-role="input" data-append="%" data-clear-button="false" value="40" data-editable="true">
            </div>
          </div>

          <div class="row mb-2">
            <label class="cell-sm-6">Feedrate (<span class="surf-feed-unit">mm/min</span>)</label>
            <div class="cell-sm-6">
              <input id="surfaceFeedrate" type="number" maxlength="5" data-role="input" data-clear-button="false" value="800" data-editable="true"
                oninput="javascript: if (this.value.length > this.maxLength) this.value = this.value.slice(0, this.maxLength);">
            </div>
          </div>

          <div class="row mb-2 pb-2  border-bottom bd-gray">
            <label class="cell-sm-6">Spindle RPM</label>
            <div class="cell-sm-6">
              <input id="surfaceRPM" type="number" data-role="input" data-append="RPM" data-clear-button="false" value="1000" data-editable="true">
            </div>
          </div>

          <div class="row mb-2">
            <label class="cell-sm-6">Width (<span class="surf-len-unit">mm</span>)<br> <small class="dark">X-Axis</small></label>
            <div class="cell-sm-6">
              <input id="surfaceX" type="number" data-role="input" data-clear-button="false" value="200" data-editable="true">
            </div>
          </div>

          <div class="row mb-2 border-bottom bd-gray">
            <label class="cell-sm-6">Length (<span class="surf-len-unit">mm</span>)<br> <small class="dark">Y-Axis</small></label>
            <div class="cell-sm-6">
              <input id="surfaceY" type="number" data-role="input" data-clear-button="false" value="300" data-editable="true">
            </div>
          </div>

          <div class="row mb-2 pb-2 border-bottom bd-gray">
           <label class="cell-sm-6">Surface Direction</label>
           <div class="cell-sm-6">
             <select id="surfaceDirection" data-role="input" data-clear-button="false">
               <option value="X" selected>Along X-Axis</option>
               <option value="Y">Along Y-Axis</option>
             </select>
           </div>
         </div>

          <div class="row mb-2">
            <label class="cell-sm-6">Cut Depth per Pass (<span class="surf-len-unit">mm</span>)</label>
            <div class="cell-sm-6">
              <input id="surfaceDepth" type="number" data-role="input" data-clear-button="false" value="2" data-editable="true">
            </div>
          </div>

          <div class="row mb-2 pb-2 border-bottom bd-gray">
            <label class="cell-sm-6  mb-2">Final Cut Depth (<span class="surf-len-unit">mm</span>)</label>
            <div class="cell-sm-6">
              <input id="surfaceFinalDepth" type="number" data-role="input" data-clear-button="false" value="2" data-editable="true">
            </div>
          </div>

          <div class="row mb-2">
            <label class="cell-sm-6">Slab Profile</label>
            <div class="cell-sm-6">
              <select id="surfaceCupMode" data-role="input" data-clear-button="false" onchange="surfCupModePicked()">
                <option value="flat" selected>Flat</option>
                <option value="U">Cupped - U (low middle)</option>
                <option value="n">Cupped - n (high middle)</option>
              </select>
            </div>
          </div>

          <div class="row mb-1">
            <label class="cell-sm-6">Cup: Which Side</label>
            <div class="cell-sm-6">
              <select id="surfaceCupSide" data-role="input" data-clear-button="false" onchange="surfCupModeChanged()">
                <option value="1" selected>Side 1 - flatten first face</option>
                <option value="2">Side 2 - flipped, finish to thickness</option>
              </select>
            </div>
          </div>

          <div class="row mb-1">
            <div class="cell-sm-12"><span class="fg-red"><b>Zero Z off the WASTEBOARD.</b> The most accurate results come from zeroing off the wasteboard - all six heights are measured up from it. Do not zero off the top of the slab.</span></div>
          </div>
          <div class="row mb-1">
            <label class="cell-sm-6">Cup: End 1 - Edge 1 Height (<span class="surf-len-unit">mm</span>)</label>
            <div class="cell-sm-6">
              <input id="surfaceCupE1S1" type="number" data-role="input" data-clear-button="false" value="0" data-editable="true">
            </div>
          </div>

          <div class="row mb-1">
            <label class="cell-sm-6">Cup: End 1 - Middle Height (<span class="surf-len-unit">mm</span>)</label>
            <div class="cell-sm-6">
              <input id="surfaceCupE1M" type="number" data-role="input" data-clear-button="false" value="0" data-editable="true">
            </div>
          </div>

          <div class="row mb-1">
            <label class="cell-sm-6">Cup: End 1 - Edge 2 Height (<span class="surf-len-unit">mm</span>)</label>
            <div class="cell-sm-6">
              <input id="surfaceCupE1S2" type="number" data-role="input" data-clear-button="false" value="0" data-editable="true">
            </div>
          </div>

          <div class="row mb-1">
            <label class="cell-sm-6">Cup: End 2 - Edge 1 Height (<span class="surf-len-unit">mm</span>)</label>
            <div class="cell-sm-6">
              <input id="surfaceCupE2S1" type="number" data-role="input" data-clear-button="false" value="0" data-editable="true">
            </div>
          </div>

          <div class="row mb-1">
            <label class="cell-sm-6">Cup: End 2 - Middle Height (<span class="surf-len-unit">mm</span>)</label>
            <div class="cell-sm-6">
              <input id="surfaceCupE2M" type="number" data-role="input" data-clear-button="false" value="0" data-editable="true">
            </div>
          </div>

          <div class="row mb-1">
            <label class="cell-sm-6">Cup: End 2 - Edge 2 Height (<span class="surf-len-unit">mm</span>)</label>
            <div class="cell-sm-6">
              <input id="surfaceCupE2S2" type="number" data-role="input" data-clear-button="false" value="0" data-editable="true">
            </div>
          </div>

          <div class="row mb-2 pb-2 border-bottom bd-gray">
            <label class="cell-sm-6">Cup: Finished Height (<span class="surf-len-unit">mm</span>)</label>
            <div class="cell-sm-6">
              <input id="surfaceCupFinished" type="number" data-role="input" data-clear-button="false" value="0" data-editable="true">
            </div>
          </div>

          <div class="row mb-2 pb-2 border-bottom bd-gray">
            <label class="cell-sm-6">Enable Coolant/Vacuum</label>
            <div class="cell-sm-6">
              <select id="surfaceCoolant" data-role="input" data-clear-button="false">
                <option value="enabled" selected>Enabled</option>
                <option value="disabled">Disabled</option>
              </select>
            </div>
          </div>

          <div class="row mb-2 pb-2 border-bottom bd-gray">
            <label class="cell-sm-6">Enable Framing</label>
            <div class="cell-sm-6">
              <select id="surfaceFraming" data-role="input" data-clear-button="false">
                <option value="enabled" selected>Enabled</option>
                <option value="disabled">Disabled</option>
              </select>
            </div>
          </div>

        </div>
        <div class="cell-sm-5">
          <small class="dark">NB: make sure your spindle is 100% perpendicular (trammed) to your bed, before running a Surfacing operation. Incorrectly trammed spindles will cause uneven machining of the surface, leading to pitting and
            uneven surface finish
          </small>
          <hr>

          <small class="dark">Cupped slab? Zero Z off the wasteboard and enter the slab's height at six points under Slab Profile: the four corners and the middle of each end (End 1 is where the job starts). Side 1 just flattens the first face. Then flip the piece over, measure the six heights again, and on Side 2 enter the finished height - that side is flattened to exactly that thickness. Air-only lines are skipped on both sides. In cup mode the two depth fields do not apply: passes step down by the cup depth (highest minus lowest reading) and the final pass lands exactly on the target height. Tip: the 'Measure the slab' button walks the machine through all six points so you can record each height with the bit itself.</small>
          <hr>

          <small class="dark">You can use the Surfacing / Flattening Wizard to
            <ul class="dark">
              <li>Prepare / flatten your spoilboard</li>
              <li>Level off stock</li>
            </ul></small>
          <hr>
          <center>
            <div id="surfDiagramFlat"><img src="img/surfacing/wizard1.png" alt="diameter" border="0" style="max-width: calc(100% - 10px); "></div>
            <div id="surfDiagramU" style="display:none;">
            <svg viewBox="0 0 360 312" style="max-width: calc(100% - 10px); background:#ffffff; border-radius:4px;" xmlns="http://www.w3.org/2000/svg">
              <!-- wasteboard -->
              <polygon points="52,240 228,268 338,200 162,172" fill="#c9c9c9" stroke="#8a8a8a"/>
              <polygon points="52,240 228,268 228,280 52,252" fill="#a8a8a8" stroke="#8a8a8a"/>
              <polygon points="228,268 338,200 338,212 228,280" fill="#989898" stroke="#8a8a8a"/>
              <!-- slab: left face, right face, front (End 1) face, top -->
              <polygon points="70,200 180,132 180,158 70,226" fill="#b57f36" stroke="#7a5518"/>
              <polygon points="210,228 320,160 320,186 210,254" fill="#c9903f" stroke="#7a5518"/>
              <path d="M 70,200 Q 140,236 210,228 L 210,254 L 70,226 Z" fill="#dda952" stroke="#7a5518"/>
              <path d="M 70,200 Q 140,236 210,228 L 320,160 Q 250,168 180,132 Z" fill="#f0cd8d" stroke="#7a5518"/>
              <!-- height arrows at End 1 (wasteboard -> surface) -->
              <line x1="61" y1="231" x2="61" y2="197" stroke="#d40000" stroke-width="1.6" stroke-dasharray="4,2"/>
              <polygon points="61,193 57.5,201 64.5,201" fill="#d40000"/>
              <line x1="70" y1="200" x2="63" y2="200" stroke="#d40000" stroke-width="1.2"/>
              <line x1="140" y1="240" x2="140" y2="228" stroke="#d40000" stroke-width="1.6" stroke-dasharray="4,2"/>
              <polygon points="140,224 136.5,232 143.5,232" fill="#d40000"/>
              <line x1="219" y1="263" x2="219" y2="225" stroke="#d40000" stroke-width="1.6" stroke-dasharray="4,2"/>
              <polygon points="219,221 215.5,229 222.5,229" fill="#d40000"/>
              <line x1="210" y1="228" x2="217" y2="228" stroke="#d40000" stroke-width="1.2"/>
              <!-- six measuring points -->
              <circle cx="70" cy="200" r="4.5" fill="#d40000" stroke="#ffffff" stroke-width="1.4"/>
              <circle cx="140" cy="225" r="4.5" fill="#d40000" stroke="#ffffff" stroke-width="1.4"/>
              <circle cx="210" cy="228" r="4.5" fill="#d40000" stroke="#ffffff" stroke-width="1.4"/>
              <circle cx="180" cy="132" r="4.5" fill="#d40000" stroke="#ffffff" stroke-width="1.4"/>
              <circle cx="250" cy="157" r="4.5" fill="#d40000" stroke="#ffffff" stroke-width="1.4"/>
              <circle cx="320" cy="160" r="4.5" fill="#d40000" stroke="#ffffff" stroke-width="1.4"/>
              <!-- labels -->
              <text x="8" y="188" font-family="sans-serif" font-size="13" fill="#222222">Edge 1</text>
              <line x1="48" y1="192" x2="64" y2="198" stroke="#222222" stroke-width="1"/>
              <text x="148" y="274" font-family="sans-serif" font-size="13" fill="#222222">Middle</text>
              <text x="238" y="216" font-family="sans-serif" font-size="13" fill="#222222">Edge 2</text>
              <line x1="236" y1="220" x2="222" y2="226" stroke="#222222" stroke-width="1"/>
              <text x="292" y="112" font-family="sans-serif" font-size="13" fill="#222222">End 2</text>
              <line x1="306" y1="118" x2="316" y2="152" stroke="#222222" stroke-width="1"/>
              <text x="30" y="290" font-family="sans-serif" font-size="13" fill="#222222">End 1</text>
              <text x="196" y="302" font-family="sans-serif" font-size="13" fill="#222222">Z zero = wasteboard</text>
              <line x1="262" y1="288" x2="300" y2="216" stroke="#222222" stroke-width="1"/>
            </svg>
            </div>
<div id="surfDiagramN" style="display:none;">
            <svg viewBox="0 0 360 312" style="max-width: calc(100% - 10px); background:#ffffff; border-radius:4px;" xmlns="http://www.w3.org/2000/svg">
              <!-- wasteboard -->
              <polygon points="52,240 228,268 338,200 162,172" fill="#c9c9c9" stroke="#8a8a8a"/>
              <polygon points="52,240 228,268 228,280 52,252" fill="#a8a8a8" stroke="#8a8a8a"/>
              <polygon points="228,268 338,200 338,212 228,280" fill="#989898" stroke="#8a8a8a"/>
              <!-- slab: left face, right face, front (End 1) face, top -->
              <polygon points="70,200 180,132 180,158 70,226" fill="#b57f36" stroke="#7a5518"/>
              <polygon points="210,228 320,160 320,186 210,254" fill="#c9903f" stroke="#7a5518"/>
              <path d="M 70,200 Q 140,192 210,228 L 210,254 L 70,226 Z" fill="#dda952" stroke="#7a5518"/>
              <path d="M 70,200 Q 140,192 210,228 L 320,160 Q 250,124 180,132 Z" fill="#f0cd8d" stroke="#7a5518"/>
              <!-- height arrows at End 1 (wasteboard -> surface) -->
              <line x1="61" y1="231" x2="61" y2="197" stroke="#d40000" stroke-width="1.6" stroke-dasharray="4,2"/>
              <polygon points="61,193 57.5,201 64.5,201" fill="#d40000"/>
              <line x1="70" y1="200" x2="63" y2="200" stroke="#d40000" stroke-width="1.2"/>
              <line x1="140" y1="240" x2="140" y2="206" stroke="#d40000" stroke-width="1.6" stroke-dasharray="4,2"/>
              <polygon points="140,202 136.5,210 143.5,210" fill="#d40000"/>
              <line x1="219" y1="263" x2="219" y2="225" stroke="#d40000" stroke-width="1.6" stroke-dasharray="4,2"/>
              <polygon points="219,221 215.5,229 222.5,229" fill="#d40000"/>
              <line x1="210" y1="228" x2="217" y2="228" stroke="#d40000" stroke-width="1.2"/>
              <!-- six measuring points -->
              <circle cx="70" cy="200" r="4.5" fill="#d40000" stroke="#ffffff" stroke-width="1.4"/>
              <circle cx="140" cy="203" r="4.5" fill="#d40000" stroke="#ffffff" stroke-width="1.4"/>
              <circle cx="210" cy="228" r="4.5" fill="#d40000" stroke="#ffffff" stroke-width="1.4"/>
              <circle cx="180" cy="132" r="4.5" fill="#d40000" stroke="#ffffff" stroke-width="1.4"/>
              <circle cx="250" cy="135" r="4.5" fill="#d40000" stroke="#ffffff" stroke-width="1.4"/>
              <circle cx="320" cy="160" r="4.5" fill="#d40000" stroke="#ffffff" stroke-width="1.4"/>
              <!-- labels -->
              <text x="8" y="188" font-family="sans-serif" font-size="13" fill="#222222">Edge 1</text>
              <line x1="48" y1="192" x2="64" y2="198" stroke="#222222" stroke-width="1"/>
              <text x="148" y="274" font-family="sans-serif" font-size="13" fill="#222222">Middle</text>
              <text x="238" y="216" font-family="sans-serif" font-size="13" fill="#222222">Edge 2</text>
              <line x1="236" y1="220" x2="222" y2="226" stroke="#222222" stroke-width="1"/>
              <text x="292" y="112" font-family="sans-serif" font-size="13" fill="#222222">End 2</text>
              <line x1="306" y1="118" x2="316" y2="152" stroke="#222222" stroke-width="1"/>
              <text x="30" y="290" font-family="sans-serif" font-size="13" fill="#222222">End 1</text>
              <text x="196" y="302" font-family="sans-serif" font-size="13" fill="#222222">Z zero = wasteboard</text>
              <line x1="262" y1="288" x2="300" y2="216" stroke="#222222" stroke-width="1"/>
            </svg>
            </div>
          </center>
        </div>
      </div>
    </form>`

var surfCurrentUnits = "mm";
var surfLengthFields = ["#surfaceDiameter", "#surfaceX", "#surfaceY", "#surfaceDepth", "#surfaceFinalDepth", "#surfaceCupE1S1", "#surfaceCupE1M", "#surfaceCupE1S2", "#surfaceCupE2S1", "#surfaceCupE2M", "#surfaceCupE2S2", "#surfaceCupFinished"];

function surfFmt(v, dec) {
  var s = v.toFixed(dec);
  if (s.indexOf(".") > -1) {
    s = s.replace(/0+$/, "").replace(/\.$/, "");
  }
  return (s === "" || s === "-") ? "0" : s;
}

function surfSetUnitLabels() {
  var len = surfCurrentUnits == "in" ? "in" : "mm";
  var feed = surfCurrentUnits == "in" ? "in/min" : "mm/min";
  $(".surf-len-unit").text(len);
  $(".surf-feed-unit").text(feed);
}

function surfUnitsChanged() {
  var newUnits = $("#surfaceUnits").val();
  if (newUnits == surfCurrentUnits) {
    return;
  }
  var factor = newUnits == "in" ? (1 / 25.4) : 25.4;
  var fields = surfLengthFields.concat(["#surfaceFeedrate"]);
  for (var i = 0; i < fields.length; i++) {
    var v = parseFloat($(fields[i]).val());
    if (isFinite(v)) {
      $(fields[i]).val(surfFmt(v * factor, fields[i] == "#surfaceFeedrate" ? 2 : 3));
    }
  }
  surfCurrentUnits = newUnits;
  surfSetUnitLabels();
}

function surfCupModeChanged() {
  var on = $("#surfaceCupMode").val() != "flat";
  $("#surfaceCupSide, #surfaceCupE1S1, #surfaceCupE1M, #surfaceCupE1S2, #surfaceCupE2S1, #surfaceCupE2M, #surfaceCupE2S2").prop("disabled", !on);
  $("#surfaceCupFinished").prop("disabled", !(on && $("#surfaceCupSide").val() == "2"));
  // In cup mode the depth fields do not apply (Dennis, Dec 7 2026):
  // passes step down by the cup depth and the last pass lands on the
  // target height (Side 1: the low point; Side 2: the finished height).
  $("#surfaceDepth, #surfaceFinalDepth").prop("disabled", on);
  var surfMode = $("#surfaceCupMode").val();
  $("#surfDiagramFlat").toggle(surfMode == "flat");
  $("#surfDiagramU").toggle(surfMode == "U");
  $("#surfDiagramN").toggle(surfMode == "n");
}

function surfCupModePicked() {
  surfCupModeChanged();
  var m = $("#surfaceCupMode").val();
  if (m == "U" || m == "n") {
    surfMeasureOpen();
  }
}

function populateSurfaceToolForm() {
  $("#gcode").empty();

  Metro.dialog.create({
    title: "<i class='fas fa-exchange-alt'></i> Surfacing / Flattening Wizard",
    content: '<div style="max-height:74vh; overflow-y:auto; padding-right:6px;">' + surfacingWizardTemplate + '</div>', 
    toTop: true,
    width: '90%',
    clsDialog: 'dark',
    actions: [{
        caption: "Cancel",
        cls: "js-dialog-close",
        onclick: function() {
          //
        }
      }, {
        caption: "Measure the slab",
        cls: "primary",
        onclick: function() {
          surfMeasureOpen();
        }
      },
      {
        caption: "Proceed",
        cls: "js-dialog-close success",
        onclick: function() {
          createSurfaceGcode()
        }
      }
      // {
      //   caption: "Cancel",
      //   cls: "js-dialog-close",
      //   onclick: function() {
      //     // do nothing
      //   }
      // }
    ]
  });

  if (localStorage.getItem("lastSurfacingTool")) {
    var data = JSON.parse(localStorage.getItem("lastSurfacingTool"));
  } else {
    var data = {
      surfaceDiameter: 22,
      surfaceStepover: 40,
      surfaceFeedrate: 800,
      surfaceX: 200,
      surfaceY: 300,
      surfaceDepth: 3,
      surfaceFinalDepth: 3,
      surfaceCoolant: "enabled",
      surfaceFraming: "enabled",
      surfaceRPM: 1000,
      surfaceDirection: "X",
      surfaceCupMode: "flat",
      surfaceCupSide: "1",
      surfaceCupE1S1: 0,
      surfaceCupE1M: 0,
      surfaceCupE1S2: 0,
      surfaceCupE2S1: 0,
      surfaceCupE2M: 0,
      surfaceCupE2S2: 0,
      surfaceCupFinished: 0
    };
  }
  $("#surfaceDiameter").val(data.surfaceDiameter);
  $("#surfaceStepover").val(data.surfaceStepover);
  $("#surfaceFeedrate").val(data.surfaceFeedrate);
  $("#surfaceX").val(data.surfaceX);
  $("#surfaceY").val(data.surfaceY);
  $("#surfaceDepth").val(data.surfaceDepth);
  if (data.surfaceFinalDepth != undefined) {
    data.surfaceFinalDepth = data.surfaceFinalDepth;
    $("#surfaceFinalDepth").val(data.surfaceFinalDepth);
  } else {
    $("#surfaceFinalDepth").val(data.surfaceDepth);
  }
  if (data.surfaceCoolant != undefined) {
    $('#surfaceCoolant').val(data.surfaceCoolant)
  }
  if (data.surfaceFraming != undefined) {
    $('#surfaceFraming').val(data.surfaceFraming)
  }

  $('#surfaceRPM').val(data.surfaceRPM)
  var $radios = $("input:radio[name=surfaceType]");
  $radios.filter("[value=" + data.surfaceType + "]").prop("checked", true);
  //Metro.dialog.open("#surfacingDialog");

  if (data.surfaceDirection != undefined) {
    $('#surfaceDirection').val(data.surfaceDirection); // Restore surface direction
  }

  if (data.surfaceCupMode != undefined) {
    $('#surfaceCupMode').val(data.surfaceCupMode);
  }
  if (data.surfaceCupSide != undefined) {
    $('#surfaceCupSide').val(data.surfaceCupSide);
  }
  if (data.surfaceCupE1S1 != undefined) { $("#surfaceCupE1S1").val(data.surfaceCupE1S1); }
  if (data.surfaceCupE1M != undefined) { $("#surfaceCupE1M").val(data.surfaceCupE1M); }
  if (data.surfaceCupE1S2 != undefined) { $("#surfaceCupE1S2").val(data.surfaceCupE1S2); }
  if (data.surfaceCupE2S1 != undefined) { $("#surfaceCupE2S1").val(data.surfaceCupE2S1); }
  if (data.surfaceCupE2M != undefined) { $("#surfaceCupE2M").val(data.surfaceCupE2M); }
  if (data.surfaceCupE2S2 != undefined) { $("#surfaceCupE2S2").val(data.surfaceCupE2S2); }
  if (data.surfaceCupFinished != undefined) { $("#surfaceCupFinished").val(data.surfaceCupFinished); }
  surfCupModeChanged();

  // Values above are canonical millimeters; convert the display if the
  // last-used unit was inches.
  surfCurrentUnits = "mm";
  surfSetUnitLabels();
  if (data.surfaceUnits == "in") {
    $('#surfaceUnits').val("in");
    surfUnitsChanged();
  } else {
    $('#surfaceUnits').val("mm");
  }

}

function createSurfaceGcode() {
  var data = {
    surfaceDiameter: $("#surfaceDiameter").val(),
    surfaceStepover: $("#surfaceStepover").val(),
    surfaceFeedrate: $("#surfaceFeedrate").val(),
    surfaceX: $("#surfaceX").val(),
    surfaceY: $("#surfaceY").val(),
    surfaceDepth: parseFloat($("#surfaceDepth").val()),
    surfaceFinalDepth: parseFloat($("#surfaceFinalDepth").val()),
    surfaceType: $("input[name='surfaceType']:checked").val(),
    surfaceRPM: $('#surfaceRPM').val(),
    surfaceCoolant: $('#surfaceCoolant').val(),
    surfaceFraming: $('#surfaceFraming').val(),
    surfaceDirection: $('#surfaceDirection').val(), // New dropdown value
    surfaceCupMode: $('#surfaceCupMode').val(),
    surfaceCupSide: $('#surfaceCupSide').val(),
    surfaceCupE1S1: parseFloat($('#surfaceCupE1S1').val()),
    surfaceCupE1M: parseFloat($('#surfaceCupE1M').val()),
    surfaceCupE1S2: parseFloat($('#surfaceCupE1S2').val()),
    surfaceCupE2S1: parseFloat($('#surfaceCupE2S1').val()),
    surfaceCupE2M: parseFloat($('#surfaceCupE2M').val()),
    surfaceCupE2S2: parseFloat($('#surfaceCupE2S2').val()),
    surfaceCupFinished: parseFloat($('#surfaceCupFinished').val())
  };

  // The form may be showing inches; everything below (and the saved
  // last-used values) works in canonical millimeters.
  data.surfaceUnits = surfCurrentUnits;
  if (surfCurrentUnits == "in") {
    data.surfaceCupE1S1 = data.surfaceCupE1S1 * 25.4;
    data.surfaceCupE1M = data.surfaceCupE1M * 25.4;
    data.surfaceCupE1S2 = data.surfaceCupE1S2 * 25.4;
    data.surfaceCupE2S1 = data.surfaceCupE2S1 * 25.4;
    data.surfaceCupE2M = data.surfaceCupE2M * 25.4;
    data.surfaceCupE2S2 = data.surfaceCupE2S2 * 25.4;
    data.surfaceCupFinished = data.surfaceCupFinished * 25.4;
    data.surfaceDiameter = parseFloat(data.surfaceDiameter) * 25.4;
    data.surfaceFeedrate = Math.round(parseFloat(data.surfaceFeedrate) * 25.4);
    data.surfaceX = parseFloat(data.surfaceX) * 25.4;
    data.surfaceY = parseFloat(data.surfaceY) * 25.4;
    data.surfaceDepth = data.surfaceDepth * 25.4;
    data.surfaceFinalDepth = data.surfaceFinalDepth * 25.4;
  }

  console.log(data);

  // Cupped-slab model (Dennis, Dec 7 2026): Z is zeroed off the
  // wasteboard, so the readings are slab heights above it at six points:
  // the four corners and the middle of each end (End 1 = primary-axis
  // start). Each end gets a parabola across the stepover axis through
  // (edge1, middle, edge2); between the ends the surface blends
  // linearly, so the shallowest point of any pass line is at one of its
  // ends. Depth of a point below the slab's top: s = top - h. At a
  // given pass plane, a line whose shallowest surface point sits
  // at/below the plane is all air and is skipped. Pass planes are
  // emitted as absolute heights (top - depth); the last plane is
  // exactly the finished height.
  var cupActive = data.surfaceCupMode == "U" || data.surfaceCupMode == "n";
  var cupTop = 0, cupSurfMax = 0, cupFinished = 0;
  var cupSE1 = [0, 0, 0], cupSE2 = [0, 0, 0];
  if (cupActive) {
    var hs = [data.surfaceCupE1S1, data.surfaceCupE1M, data.surfaceCupE1S2,
              data.surfaceCupE2S1, data.surfaceCupE2M, data.surfaceCupE2S2];
    var hf = data.surfaceCupFinished;
    var badNums = (data.surfaceCupSide == "2") ? !isFinite(hf) : false;
    for (var hi = 0; hi < hs.length; hi++) { if (!isFinite(hs[hi])) { badNums = true; } }
    if (badNums) {
      printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>Cup mode needs all six height readings (and a finished height on Side 2).</span>");
      return;
    }
    if (data.surfaceCupMode == "U" && !(hs[1] <= hs[0] && hs[1] <= hs[2] && hs[4] <= hs[3] && hs[4] <= hs[5])) {
      printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>U cup: the middle height at each end must be the lowest of that end's three.</span>");
      return;
    }
    if (data.surfaceCupMode == "n" && !(hs[1] >= hs[0] && hs[1] >= hs[2] && hs[4] >= hs[3] && hs[4] >= hs[5])) {
      printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>n cup: the middle height at each end must be the highest of that end's three.</span>");
      return;
    }
    cupTop = Math.max.apply(null, hs);
    var cupLow = Math.min.apply(null, hs);
    var cupSide2 = data.surfaceCupSide == "2";
    if (cupSide2) {
      // Side 2 (after the flip): the finished height rules.
      if (!(hf > 0) || hf > cupLow) {
        printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>Finished height must be above zero and no higher than the slab's lowest point (" + cupLow.toFixed(2) + "mm here).</span>");
        return;
      }
      if (hf >= cupTop) {
        printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>Finished height leaves nothing to cut.</span>");
        return;
      }
      cupFinished = hf;
    } else {
      // Side 1: flatten the first face only, down to its lowest point.
      // No finished height yet - that comes after the flip.
      cupFinished = cupLow;
    }
    cupSE1 = [cupTop - hs[0], cupTop - hs[1], cupTop - hs[2]];
    cupSE2 = [cupTop - hs[3], cupTop - hs[4], cupTop - hs[5]];
    cupSurfMax = cupTop - cupLow;
    data.surfaceFinalDepth = cupTop - cupFinished; // total removal, top -> target plane
  }
  function cupParabola(sArr, t) {
    // parabola through (0, sArr[0]), (0.5, sArr[1]), (1, sArr[2]), clamped
    var a = 2 * (sArr[0] + sArr[2] - 2 * sArr[1]);
    var b = sArr[2] - sArr[0] - a;
    var s = a * t * t + b * t + sArr[0];
    if (s < 0) { s = 0; }
    if (s > cupSurfMax) { s = cupSurfMax; }
    return s;
  }
  function cupLineMinDepth(t) {
    var s1 = cupParabola(cupSE1, t), s2 = cupParabola(cupSE2, t);
    return s1 < s2 ? s1 : s2;
  }
  var safeZ = cupActive ? (cupTop + 10) : 10;

  if (!cupActive) {
    if (data.surfaceFinalDepth > data.surfaceDepth) {
      console.log("multipass");
    } else if (data.surfaceFinalDepth == data.surfaceDepth || data.surfaceFinalDepth < data.surfaceDepth) {
      console.log("singlepass");
      data.surfaceFinalDepth = data.surfaceDepth;
    }
  }
  // Cup mode stepdown: the cup depth itself (highest minus lowest
  // reading); a zero cup falls back to a single pass to the target.
  var stepDown = data.surfaceDepth;
  if (cupActive) {
    stepDown = cupSurfMax > 0 ? cupSurfMax : data.surfaceFinalDepth;
  }

  localStorage.setItem("lastSurfacingTool", JSON.stringify(data));

  var startpoint, endpoint, primaryAxis, secondaryAxis;
  if (data.surfaceDirection === "X") {
    primaryAxis = "X";
    secondaryAxis = "Y";
    startpoint = {
      primary: 0 + data.surfaceDiameter / 2,
      secondary: 0 + data.surfaceDiameter / 2
    };
    endpoint = {
      primary: data.surfaceX - data.surfaceDiameter / 2,
      secondary: data.surfaceY - data.surfaceDiameter / 2
    };
  } else {
    primaryAxis = "Y";
    secondaryAxis = "X";
    startpoint = {
      primary: 0 + data.surfaceDiameter / 2,
      secondary: 0 + data.surfaceDiameter / 2
    };
    endpoint = {
      primary: data.surfaceY - data.surfaceDiameter / 2,
      secondary: data.surfaceX - data.surfaceDiameter / 2
    };
  }

  var lineOver = data.surfaceDiameter * (data.surfaceStepover / 100);

  var gcode =
    `; Surfacing / Flattening Operation
; Endmill Diameter: ` +
    data.surfaceDiameter +
    `mm
; Stepover: ` +
    data.surfaceStepover +
    `%, Feedrate: ` +
    data.surfaceFeedrate +
    `mm/min
; ` + primaryAxis + `: ` +
    (primaryAxis === "X" ? data.surfaceX : data.surfaceY) +
    `, ` + secondaryAxis + `: ` +
    (secondaryAxis === "X" ? data.surfaceX : data.surfaceY) +
    `, Z: ` +
    data.surfaceDepth +
    `
G54; Work Coordinates
G21; mm-mode
G90; Absolute Positioning
M3 S` + data.surfaceRPM + `; Spindle On
` + (cupActive ? ("; Slab profile: " + data.surfaceCupMode + " cup, side " + data.surfaceCupSide + ", zeroed off the wasteboard - end1 heights " + data.surfaceCupE1S1.toFixed(2) + "/" + data.surfaceCupE1M.toFixed(2) + "/" + data.surfaceCupE1S2.toFixed(2) + "mm, end2 heights " + data.surfaceCupE2S1.toFixed(2) + "/" + data.surfaceCupE2M.toFixed(2) + "/" + data.surfaceCupE2S2.toFixed(2) + "mm, finished height " + cupFinished.toFixed(2) + "mm\n") : "");

  if (data.surfaceCoolant == "enabled") {
    gcode += `M8 ;  Coolant On
`;
  }

  gcode += `G4 P1.8; Wait for spindle to come up to speed
G0 Z` + safeZ + ` ; Move to Safe Height
G0 ` + primaryAxis + `0 ` + secondaryAxis + `0; Move to origin position
G1 F` +
    data.surfaceFeedrate + ` ; Set feedrate\n`;

  // Stepover line positions across the secondary axis
  var linePositions = [];
  for (i = startpoint.secondary; i.toFixed(4) < endpoint.secondary; i += lineOver) {
    linePositions.push(i);
  }
  var secondarySize = data.surfaceDirection === "X" ? data.surfaceY : data.surfaceX;

  // MULTIPASS
  for (q = stepDown; q < data.surfaceFinalDepth + stepDown; q += stepDown) {
    var planeDepth = q > data.surfaceFinalDepth ? data.surfaceFinalDepth : q;
    var zval = cupActive ? (cupTop - planeDepth) : -planeDepth;
    console.log(q, zval);

    // Cup mode: at this plane, keep only the lines whose surface is above
    // the plane - the rest would cut nothing but air.
    var activeLines = linePositions;
    if (cupActive) {
      activeLines = [];
      for (var li = 0; li < linePositions.length; li++) {
        if (cupLineMinDepth(linePositions[li] / secondarySize) < planeDepth + 0.01) {
          activeLines.push(linePositions[li]);
        }
      }
    }
    var passStartSecondary = activeLines.length ? activeLines[0] : startpoint.secondary;

    gcode += `\nG0 ` + primaryAxis + startpoint.primary.toFixed(4) + ` ` + secondaryAxis + passStartSecondary.toFixed(4) + ` Z` + safeZ + ` ; Move to start Position
`;
    gcode += `G1 ` + primaryAxis + startpoint.primary.toFixed(4) + ` ` + secondaryAxis + passStartSecondary.toFixed(4) + ` Z` + zval + `; Plunge\n`;

    var reverse = false;

    for (var lj = 0; lj < activeLines.length; lj++) {
      i = activeLines[lj];
      if (!reverse) {
        gcode += `G1 ` + secondaryAxis + i.toFixed(4) + `\n`;
        gcode += `G1 ` + primaryAxis + startpoint.primary.toFixed(4) + ` ` + secondaryAxis + i.toFixed(4) + ` Z` + zval + `\n`;
        gcode += `G1 ` + primaryAxis + endpoint.primary.toFixed(4) + ` ` + secondaryAxis + i.toFixed(4) + ` Z` + zval + `\n`;
        reverse = true;
      } else {
        gcode += `G1 ` + secondaryAxis + i.toFixed(4) + `\n`;
        gcode += `G1 ` + primaryAxis + endpoint.primary.toFixed(4) + ` ` + secondaryAxis + i.toFixed(4) + ` Z` + zval + `\n`;
        gcode += `G1 ` + primaryAxis + startpoint.primary.toFixed(4) + ` ` + secondaryAxis + i.toFixed(4) + ` Z` + zval + `\n`;
        reverse = false;
      }
    }

    gcode += `G0 Z` + safeZ + `; Pass complete, lifting to Z Safe height\n`;

    // Framing Pass (cup mode: final pass only - earlier planes would
    // frame through air over the low side)
    if (data.surfaceFraming == "enabled" && (!cupActive || planeDepth >= data.surfaceFinalDepth - 1e-9)) {
      gcode += `; Framing pass\n`;
      gcode += `G0 ` + primaryAxis + startpoint.primary.toFixed(4) + ` ` + secondaryAxis + startpoint.secondary.toFixed(4) + ` Z` + safeZ + `\n`; // position at start point
      gcode += `G1 Z` + zval + `\n`; // plunge
      gcode += `G1 ` + primaryAxis + startpoint.primary.toFixed(4) + ` ` + secondaryAxis + endpoint.secondary.toFixed(4) + ` Z` + zval + `\n`; // Cut side
      gcode += `G0 Z` + safeZ + `\n`;
      gcode += `G0 ` + primaryAxis + endpoint.primary.toFixed(4) + ` ` + secondaryAxis + endpoint.secondary.toFixed(4) + `\n`; // position at start point
      gcode += `G1 Z` + zval + `\n`; // plunge
      gcode += `G1 ` + primaryAxis + endpoint.primary.toFixed(4) + ` ` + secondaryAxis + startpoint.secondary.toFixed(4) + ` Z` + zval + `\n`; // Cut side
      gcode += `G0 Z` + safeZ + `\n`;
      gcode += `G0 ` + primaryAxis + `0 ` + secondaryAxis + `0\n`;
    }
  }

  gcode += `M5 S0\n`;

  if (data.surfaceCoolant == "enabled") {
    gcode += `M9 ;  Coolant Off`;
  }

  editor.session.setValue(gcode);
  parseGcodeInWebWorker(gcode);
  if (cupActive && data.surfaceCupSide != "2") {
    printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-green'>Side 1 job loaded. When it finishes: flip the piece over, re-measure the six heights, and run Side 2 with the finished height.</span>");
    if (typeof Metro !== "undefined" && Metro.dialog && Metro.dialog.create) {
      Metro.dialog.create({
        title: "<i class='fas fa-sync-alt'></i> Side 1 - Flatten First Face",
        content: "<p>This job flattens the first face only.</p><p>When it finishes: <b>flip the piece over</b>, measure the six heights again off the wasteboard, reopen this wizard, choose <b>Side 2</b>, and enter the <b>finished height</b>. Side 2 flattens to exactly that thickness.</p>",
        toTop: true,
        width: '70%',
        clsDialog: 'dark',
        actions: [{
          caption: "Got it",
          cls: "js-dialog-close success",
          onclick: function() {}
        }]
      });
    }
  }
  loadedFileName = "Surfacing/Flattening Wizard Job"
  printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-green'>GCODE Loaded</span>");
}


// Cup Setup dialogue (Dennis, Dec 7 2026): picking a cupped profile
// opens this dialogue, which walks the whole setup at the machine:
//   Step 0: zero Z off the wasteboard (the dialogue can set it).
//   Steps 1-6: the carriage moves to each measuring point in turn,
//   in Dennis's grid - down the left end (Left Top, Left Middle,
//   Left Bottom), then down the right end (Right Top, Right Middle,
//   Right Bottom). The operator jogs Z down to a touch and hits Set;
//   the height is pulled from the live readout (status.machine
//   .position.work - the same values the DRO shows) and the carriage
//   moves on by itself. Heights land in the wizard fields as taken.
var surfMeasurePoints = [];
var surfMeasureStep = 0;

function surfMeasureMsg(txt) {
  if (document.getElementById("surfMeasureMsg")) {
    $("#surfMeasureMsg").html(txt);
  }
}

function surfStatus() {
  // SBL FIX (v17): the frontend's live status object is `laststatus`
  // (websocket.js). There is no global `status` in the app window, so the
  // v16 check was false forever - the dialogue always claimed "not
  // connected" and Move/Set were dead. Fall back to `status` if present.
  if (typeof laststatus != "undefined" && laststatus) return laststatus;
  if (typeof status != "undefined" && status) return status;
  return null;
}

function surfMeasureConnected() {
  var st = surfStatus();
  return !!(st && st.comms && st.comms.connectionStatus == 3);
}

// SBL (v17): jog pad state + helper. The Cup Setup dialogue is modal, so the
// main jog panel is unreachable while it is up - Dennis asked for arrows in
// the popup itself that actually move the carriage.
var surfJogStepIn = 0.01; // inches when units are in; mm steps below otherwise
var surfJogStepMm = 0.25;

function surfJogStepVal() {
  return surfCurrentUnits == "in" ? surfJogStepIn * 25.4 : surfJogStepMm;
}

function surfJogSetStep(v) {
  if (surfCurrentUnits == "in") surfJogStepIn = v; else surfJogStepMm = v;
  surfMeasureRender();
}

function surfJog(axis, sign) {
  if (!surfMeasureConnected()) {
    surfMeasureMsg("Not connected to the machine - connect first, then jog.");
    return;
  }
  var rate = axis == "Z" ? parseFloat(typeof jogRateZ != "undefined" ? jogRateZ : NaN) : parseFloat(typeof jogRateX != "undefined" ? jogRateX : NaN);
  if (!isFinite(rate)) rate = axis == "Z" ? 2000 : 4000;
  var d = surfJogStepVal() * sign;
  sendGcode("$J=G91 G21 " + axis + d.toFixed(3) + " F" + rate.toFixed(0) + "\n");
}

function surfJogPad() {
  var steps = surfCurrentUnits == "in" ? [0.1, 0.01, 0.001] : [5, 0.5, 0.05];
  var cur = surfCurrentUnits == "in" ? surfJogStepIn : surfJogStepMm;
  var unitWord = surfCurrentUnits == "in" ? "in" : "mm";
  var btns = "";
  for (var i = 0; i < steps.length; i++) {
    var cls = steps[i] == cur ? "button primary" : "button";
    btns += "<button class='" + cls + "' onclick='surfJogSetStep(" + steps[i] + ")'>" + steps[i] + " " + unitWord + "</button> ";
  }
  return "<div style='margin:8px 0;'><b>Jog the carriage:</b> step " + btns + "<br>" +
    "<table style='margin-top:6px;'><tr>" +
    "<td></td><td><button class='button' style='min-width:52px;' onclick='surfJog(\"Y\",1)'>Y+ &#9650;</button></td><td></td>" +
    "<td rowspan='3' style='padding-left:14px;'><button class='button' style='min-width:52px;' onclick='surfJog(\"Z\",1)'>Z+ &#9650;</button><br>" +
    "<button class='button' style='min-width:52px;margin-top:6px;' onclick='surfJog(\"Z\",-1)'>Z- &#9660;</button></td></tr>" +
    "<tr><td><button class='button' style='min-width:52px;' onclick='surfJog(\"X\",-1)'>&#9664; X-</button></td>" +
    "<td></td>" +
    "<td><button class='button' style='min-width:52px;' onclick='surfJog(\"X\",1)'>X+ &#9654;</button></td></tr>" +
    "<tr><td></td><td><button class='button' style='min-width:52px;' onclick='surfJog(\"Y\",-1)'>Y- &#9660;</button></td><td></td></tr></table></div>";
}

function surfMeasureBuildPoints() {
  var dia = parseFloat($("#surfaceDiameter").val());
  var sx = parseFloat($("#surfaceX").val());
  var sy = parseFloat($("#surfaceY").val());
  if (surfCurrentUnits == "in") {
    dia = dia * 25.4;
    sx = sx * 25.4;
    sy = sy * 25.4;
  }
  if (!isFinite(dia) || !isFinite(sx) || !isFinite(sy) || dia <= 0 || sx <= 0 || sy <= 0) {
    printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>Cup Setup needs the bit diameter and the slab Width / Length filled in first.</span>");
    return false;
  }
  var dirX = $("#surfaceDirection").val() === "X";
  var prim = dirX ? sx : sy;
  var sec = dirX ? sy : sx;
  function pt(endPrim, t, field, label) {
    var p = dia / 2 + endPrim * (prim - dia);
    var s = dia / 2 + t * (sec - dia);
    return { field: field, label: label, x: dirX ? p : s, y: dirX ? s : p };
  }
  // Left/Right = the two ends of the slab; Top/Middle/Bottom = across
  // it. Field mapping: Left = End 1, Right = End 2; Top = Edge 1,
  // Bottom = Edge 2 (the parabola samples of the wizard model).
  surfMeasurePoints = [
    pt(0, 0, "#surfaceCupE1S1", "Left Top"),
    pt(0, 0.5, "#surfaceCupE1M", "Left Middle"),
    pt(0, 1, "#surfaceCupE1S2", "Left Bottom"),
    pt(1, 0, "#surfaceCupE2S1", "Right Top"),
    pt(1, 0.5, "#surfaceCupE2M", "Right Middle"),
    pt(1, 1, "#surfaceCupE2S2", "Right Bottom")
  ];
  return true;
}

function surfMeasureOpen() {
  if ($("#surfaceCupMode").val() == "flat") {
    printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>Cup Setup works with a cupped Slab Profile (U or n), not Flat.</span>");
    return;
  }
  if (!surfMeasureBuildPoints()) {
    return;
  }
  surfMeasureStep = -1;
  Metro.dialog.create({
    title: "<i class='fas fa-ruler'></i> Cup Setup - Measure The Slab",
    content: '<div id="surfMeasureBody"></div>',
    toTop: true,
    width: '80%',
    clsDialog: 'dark',
    actions: [{
      caption: "Done",
      cls: "js-dialog-close success",
      onclick: function() {}
    }]
  });
  surfMeasureRender();
}

function surfMeasureRows() {
  var rows = "";
  for (var i = 0; i < surfMeasurePoints.length; i++) {
    var v = $(surfMeasurePoints[i].field).val();
    var cur = surfMeasureStep == i;
    rows += (cur ? "<b>&#9654; " : "&nbsp;&nbsp;&nbsp;") + surfMeasurePoints[i].label + ": <b>" + (v === "" || v === undefined ? "-" : v) + "</b>" + (cur ? "</b>" : "") + "<br>";
  }
  return rows;
}

function surfMeasureRender() {
  var unit = surfCurrentUnits == "in" ? "in" : "mm";
  if (surfMeasureStep == -1) {
    $("#surfMeasureBody").html(
      "<p style='font-size:1.15em;'><b>First: zero Z off the wasteboard</b></p>" +
      "<p>Every height in this wizard is measured up from the <b>wasteboard</b> - so Z zero lives there, not on the slab. Jog the bit down until it just touches the wasteboard (beside the slab, not on it), then press <b>Set Z zero here</b>. There is deliberately no skip button: a zero taken anywhere else silently ruins every measurement that follows.</p>" +
      "<p id='surfMeasureMsg' class='fg-cyan'></p>" +
      surfJogPad() +
      "<p><button class='button primary' onclick='surfMeasureSetZero()'>Set Z zero here</button></p>"
    );
    return;
  }
  if (surfMeasureStep >= 6) {
    $("#surfMeasureBody").html(
      "<p style='font-size:1.15em;'><b>All six heights recorded</b></p>" +
      "<p>" + surfMeasureRows() + "</p>" +
      "<p id='surfMeasureMsg' class='fg-cyan'></p>" +
      "<p>Press <b>Done</b> - then, on Side 2, enter the finished height and generate the job.</p>" +
      "<p><button class='button' onclick='surfMeasureBack()'>Back</button></p>"
    );
    return;
  }
  var p = surfMeasurePoints[surfMeasureStep];
  $("#surfMeasureBody").html(
    "<p style='font-size:1.15em;'>Point <b>" + (surfMeasureStep + 1) + " of 6</b> - <b>" + p.label + "</b></p>" +
    "<p>The carriage moves to the point by itself. Jog Z down until the bit just touches the slab, then hit <b>Set</b>.</p>" +
    "<p>" + surfMeasureRows() + "</p>" +
    "<p id='surfMeasureMsg' class='fg-cyan'></p>" +
    surfJogPad() +
    "<p><button class='button success' onclick='surfMeasureRecord()'>Set</button> " +
    "<button class='button primary' onclick='surfMeasureMove()'>Move there</button> " +
    "<button class='button' onclick='surfMeasureBack()'>Back</button></p>" +
    "<p><small>Heights are in " + unit + ", pulled from the machine readout. Z is zeroed off the wasteboard.</small></p>"
  );
}

function surfMeasureBack() {
  if (surfMeasureStep > -1) {
    surfMeasureStep--;
  }
  surfMeasureRender();
  if (surfMeasureStep >= 0) {
    surfMeasureMove();
  }
}

function surfMeasureSetZero() {
  if (!surfMeasureConnected()) {
    surfMeasureMsg("Not connected to the machine - connect first.");
    return;
  }
  sendGcode("G21\nG10 P0 L20 Z0\n");
  surfMeasureZeroDone();
}

function surfMeasureZeroDone() {
  surfMeasureStep = 0;
  surfMeasureRender();
  surfMeasureMove();
}

function surfMeasureMove() {
  if (!surfMeasureConnected()) {
    surfMeasureMsg("Not connected to the machine - connect first, then Move there.");
    return;
  }
  var p = surfMeasurePoints[surfMeasureStep];
  sendGcode("G53 G0 Z-2\n");
  sendGcode("G21 G90 G0 X" + p.x.toFixed(2) + " Y" + p.y.toFixed(2) + "\n");
  surfMeasureMsg("Moving to " + p.label + ". Jog Z down to touch, then Set.");
}

function surfMeasureRecord() {
  var st = surfStatus();
  if (!st || !st.machine || !st.machine.position || !st.machine.position.work) {
    surfMeasureMsg("No position reading from the machine yet.");
    return;
  }
  var z = st.machine.position.work.z;
  if (!isFinite(z)) {
    surfMeasureMsg("No position reading from the machine yet.");
    return;
  }
  var p = surfMeasurePoints[surfMeasureStep];
  var disp = surfCurrentUnits == "in" ? surfFmt(z / 25.4, 3) : surfFmt(z, 3);
  $(p.field).val(disp);
  var warn = z <= 0.05 ? " <b class='fg-red'>That reading is ~0 - is Z zeroed on the WASTEBOARD and the bit touching the slab?</b>" : "";
  var unitWord = surfCurrentUnits == "in" ? " in" : " mm";
  surfMeasureStep++;
  surfMeasureRender();
  if (surfMeasureStep <= 5) {
    var n = surfMeasurePoints[surfMeasureStep];
    surfMeasureMove();
    surfMeasureMsg("Recorded " + p.label + " = " + disp + unitWord + "." + warn + " Moving to " + n.label + " - jog Z down and Set.");
  } else {
    surfMeasureMsg("Recorded " + p.label + " = " + disp + unitWord + "." + warn);
  }
}
