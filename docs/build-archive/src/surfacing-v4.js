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
              <select id="surfaceCupMode" data-role="input" data-clear-button="false" onchange="surfCupModeChanged()">
                <option value="flat" selected>Flat</option>
                <option value="U">Cupped - U (low middle)</option>
                <option value="n">Cupped - n (high middle)</option>
              </select>
            </div>
          </div>

          <div class="row mb-2">
            <label class="cell-sm-6">Cup: Edge 1 Height (<span class="surf-len-unit">mm</span>)</label>
            <div class="cell-sm-6">
              <input id="surfaceCupSide1" type="number" data-role="input" data-clear-button="false" value="0" data-editable="true">
            </div>
          </div>

          <div class="row mb-2">
            <label class="cell-sm-6">Cup: Middle Height (<span class="surf-len-unit">mm</span>)</label>
            <div class="cell-sm-6">
              <input id="surfaceCupMiddle" type="number" data-role="input" data-clear-button="false" value="0" data-editable="true">
            </div>
          </div>

          <div class="row mb-2">
            <label class="cell-sm-6">Cup: Edge 2 Height (<span class="surf-len-unit">mm</span>)</label>
            <div class="cell-sm-6">
              <input id="surfaceCupSide2" type="number" data-role="input" data-clear-button="false" value="0" data-editable="true">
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

          <small class="dark">Cupped slab? Zero Z off the wasteboard, then enter the slab's height at edge 1, the middle, and edge 2, plus the finished height you want, under Slab Profile. The wizard skips the lines that would only cut air and flattens the slab to exactly the finished height.</small>
          <hr>

          <small class="dark">You can use the Surfacing / Flattening Wizard to
            <ul class="dark">
              <li>Prepare / flatten your spoilboard</li>
              <li>Level off stock</li>
            </ul></small>
          <hr>
          <center>
            <img src="img/surfacing/wizard1.png" alt="diameter" border="0" style="max-width: calc(100% - 10px); ">
          </center>
        </div>
      </div>
    </form>`

var surfCurrentUnits = "mm";
var surfLengthFields = ["#surfaceDiameter", "#surfaceX", "#surfaceY", "#surfaceDepth", "#surfaceFinalDepth", "#surfaceCupSide1", "#surfaceCupMiddle", "#surfaceCupSide2", "#surfaceCupFinished"];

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
  $("#surfaceCupSide1, #surfaceCupMiddle, #surfaceCupSide2, #surfaceCupFinished").prop("disabled", !on);
}

function populateSurfaceToolForm() {
  $("#gcode").empty();

  Metro.dialog.create({
    title: "<i class='fas fa-exchange-alt'></i> Surfacing / Flattening Wizard",
    content: surfacingWizardTemplate,
    toTop: true,
    width: '90%',
    clsDialog: 'dark',
    actions: [{
        caption: "Cancel",
        cls: "js-dialog-close",
        onclick: function() {
          //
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
      surfaceCupSide1: 0,
      surfaceCupMiddle: 0,
      surfaceCupSide2: 0,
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
  if (data.surfaceCupSide1 != undefined) { $("#surfaceCupSide1").val(data.surfaceCupSide1); }
  if (data.surfaceCupMiddle != undefined) { $("#surfaceCupMiddle").val(data.surfaceCupMiddle); }
  if (data.surfaceCupSide2 != undefined) { $("#surfaceCupSide2").val(data.surfaceCupSide2); }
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
    surfaceCupSide1: parseFloat($('#surfaceCupSide1').val()),
    surfaceCupMiddle: parseFloat($('#surfaceCupMiddle').val()),
    surfaceCupSide2: parseFloat($('#surfaceCupSide2').val()),
    surfaceCupFinished: parseFloat($('#surfaceCupFinished').val())
  };

  // The form may be showing inches; everything below (and the saved
  // last-used values) works in canonical millimeters.
  data.surfaceUnits = surfCurrentUnits;
  if (surfCurrentUnits == "in") {
    data.surfaceCupSide1 = data.surfaceCupSide1 * 25.4;
    data.surfaceCupMiddle = data.surfaceCupMiddle * 25.4;
    data.surfaceCupSide2 = data.surfaceCupSide2 * 25.4;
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
  // wasteboard, so the three readings are slab heights above it, and the
  // finished height is the target thickness. Depth of a point below the
  // slab's top: s = top - h. A parabola through (edge1, middle, edge2)
  // gives s(t) anywhere across the stepover axis; at a given pass plane,
  // a line whose surface sits at/below the plane is all air and is
  // skipped. Pass planes are emitted as absolute heights (top - depth),
  // and the last plane is exactly the finished height.
  var cupActive = data.surfaceCupMode == "U" || data.surfaceCupMode == "n";
  var cupTop = 0, cupS1 = 0, cupSM = 0, cupS2 = 0, cupSurfMax = 0, cupFinished = 0;
  if (cupActive) {
    var h1 = data.surfaceCupSide1, hm = data.surfaceCupMiddle, h2 = data.surfaceCupSide2;
    var hf = data.surfaceCupFinished;
    if (!isFinite(h1) || !isFinite(hm) || !isFinite(h2) || !isFinite(hf)) {
      printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>Cup mode needs all three height readings and a finished height.</span>");
      return;
    }
    if (data.surfaceCupMode == "U" && !(hm <= h1 && hm <= h2)) {
      printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>U cup: the middle height must be the lowest of the three.</span>");
      return;
    }
    if (data.surfaceCupMode == "n" && !(hm >= h1 && hm >= h2)) {
      printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>n cup: the middle height must be the highest of the three.</span>");
      return;
    }
    cupTop = Math.max(h1, hm, h2);
    var cupLow = Math.min(h1, hm, h2);
    if (!(hf > 0) || hf > cupLow) {
      printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>Finished height must be above zero and no higher than the slab's lowest point (" + cupLow.toFixed(2) + "mm here).</span>");
      return;
    }
    if (hf >= cupTop) {
      printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>Finished height leaves nothing to cut.</span>");
      return;
    }
    cupS1 = cupTop - h1;
    cupSM = cupTop - hm;
    cupS2 = cupTop - h2;
    cupSurfMax = cupTop - cupLow;
    cupFinished = hf;
    data.surfaceFinalDepth = cupTop - hf; // total removal, top -> finished plane
  }
  function cupSurfaceDepth(t) {
    // parabola through (0, cupS1), (0.5, cupSM), (1, cupS2), clamped
    var a = 2 * (cupS1 + cupS2 - 2 * cupSM);
    var b = cupS2 - cupS1 - a;
    var s = a * t * t + b * t + cupS1;
    if (s < 0) { s = 0; }
    if (s > cupSurfMax) { s = cupSurfMax; }
    return s;
  }
  var safeZ = cupActive ? (cupTop + 10) : 10;

  if (data.surfaceFinalDepth > data.surfaceDepth) {
    console.log("multipass");
  } else if (data.surfaceFinalDepth == data.surfaceDepth || data.surfaceFinalDepth < data.surfaceDepth) {
    console.log("singlepass");
    data.surfaceFinalDepth = data.surfaceDepth;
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
` + (cupActive ? ("; Slab profile: " + data.surfaceCupMode + " cup, zeroed off the wasteboard - heights: edge1 " + data.surfaceCupSide1.toFixed(2) + "mm, middle " + data.surfaceCupMiddle.toFixed(2) + "mm, edge2 " + data.surfaceCupSide2.toFixed(2) + "mm, finished height " + cupFinished.toFixed(2) + "mm\n") : "");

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
  for (q = data.surfaceDepth; q < data.surfaceFinalDepth + data.surfaceDepth; q += data.surfaceDepth) {
    var planeDepth = q > data.surfaceFinalDepth ? data.surfaceFinalDepth : q;
    var zval = cupActive ? (cupTop - planeDepth) : -planeDepth;
    console.log(q, zval);

    // Cup mode: at this plane, keep only the lines whose surface is above
    // the plane - the rest would cut nothing but air.
    var activeLines = linePositions;
    if (cupActive) {
      activeLines = [];
      for (var li = 0; li < linePositions.length; li++) {
        if (cupSurfaceDepth(linePositions[li] / secondarySize) < planeDepth + 0.01) {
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
  loadedFileName = "Surfacing/Flattening Wizard Job"
  printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-green'>GCODE Loaded</span>");
}
