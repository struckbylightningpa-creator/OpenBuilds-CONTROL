var socket, laststatus;;
var server = ''; //192.168.14.100';
var programBoard = {};
var grblParams = {}
var smoothieParams = {}
var nostatusyet = true;
var safeToUpdateSliders = false;
var laststatus, lastsysinfo
var simstopped = false;
var bellstate = false;
var toast = Metro.toast.create;
var unit = "mm"
var waitingForStatus = false;
var openDialogs = [];


$(document).ready(function() {
  initSocket();

  $("#command").inputHistory({
    enter: function() {
      $("#sendCommand").click();
    }
  });

  $("form").submit(function() {
    return false;
  });
});

function showGrbl(bool, firmware) {
  //console.log(firmware)
  if (bool) {
    if (firmware.platform == "grblHAL" || firmware.platform == "gnea") { // Doesn't use $$ settings, uses config.yaml
      setTimeout(function() {
        sendGcode('$$')
      }, 500);
    } else if (firmware.platform == "FluidNC") {
      // Show FluidNC specific tabs and buttons
      setTimeout(function() {
        sendGcode('$CD')
      }, 500);
    }

    setTimeout(function() {
      sendGcode('$I')
    }, 700);

    setTimeout(function() {
      sendGcode('$G')
    }, 900);

    $("#grblButtons").show()
    $("#firmwarename").html(firmware.platform)

  } else { // Hide
    $("#grblButtons").hide()
    $("#firmwarename").html('')
  }
  if (localStorage.getItem('jogOverride')) {
    jogOverride(localStorage.getItem('jogOverride'))
  }

}

function printLogModern(icon, source, string, printLogCls) {
  if (!disableSerialLog) {
    if (document.getElementById("console") !== null) {
      if (string.isString) {
        string = string.replace(/\r\n|\n|\r/, "<br />");
      }
      if ($('#console p').length > 300) {
        // remove oldest if already at 300 lines
        $('#console p').first().remove();
      }
      var template = '<p class="pf">';
      if (icon) {
        template += icon
      }
      var time = new Date();
      template += '<span class="fg-dark">[' + (time.getHours() < 10 ? '0' : '') + time.getHours() + ":" + (time.getMinutes() < 10 ? '0' : '') + time.getMinutes() + ":" + (time.getSeconds() < 10 ? '0' : '') + time.getSeconds() + ']</span> ';

      if (source) {
        template += "<span class='fg-darkRed'>[ " + source + " ] </span>"
      } else {
        template += "<span class='fg-darkRed'>[  ] </span>"
      }
      if (string) {
        template += "<span class='" + printLogCls + "'>" + string + "</span>"
      }
      $('#console').append(template);
      $('#console').scrollTop(($("#console")[0].scrollHeight - $("#console").height()) + 20);
    }
  }
};

function printLog(string) {
  if (!disableSerialLog) {
    if (document.getElementById("console") !== null) {
      if (string.isString) {
        // split(/\r\n|\n|\r/);
        string = string.replace(/\r\n|\n|\r/, "<br />");
      }
      if ($('#console p').length > 100) {
        // remove oldest if already at 300 lines
        $('#console p').first().remove();
      }
      var template = '<p class="pf">';
      var time = new Date();

      template += '<span class="fg-dark">[' + (time.getHours() < 10 ? '0' : '') + time.getHours() + ":" + (time.getMinutes() < 10 ? '0' : '') + time.getMinutes() + ":" + (time.getSeconds() < 10 ? '0' : '') + time.getSeconds() + ']</span> ';
      template += string;
      $('#console').append(template);
      $('#console').scrollTop(($("#console")[0].scrollHeight - $("#console").height()) + 20);
    }
  }
};

function initSocket() {
  socket = io.connect(server, {
    'timeout': 60000,
    'connect timeout': 60000
  }); // socket.io init
  var icon = ''
  var source = "websocket"
  var string = "Bidirectional Websocket Interface Started Succesfully"
  var printLogCls = "fg-darkGreen"
  printLogModern(icon, source, string, printLogCls)
  setTimeout(function() {
    populatePortsMenu();
  }, 2000);

  socket.on('disconnect', function() {
    console.log("WEBSOCKET DISCONNECTED")
    var icon = ''
    var source = "websocket"
    var string = "Disconnected.  SBL Mission Control probably quit or crashed"
    var printLogCls = "fg-darkRed"
    printLogModern(icon, source, string, printLogCls)
    $("#websocketstatus").html("Disconnected")
  });

  socket.on('connect', function() {
    $("#websocketstatus").html("Connected")
    // SBL (v3.6.0): program start is one of the two
    // moments the brush warning may speak -- ask for
    // the brush state as a check on every connect.
    try { socket.emit('sblBrushGet', { check: true }); } catch (eBrushConn) {}
  });

  socket.on('interfaceDrive', function(data) {
    console.log(data)
    if (data.length > 1) {
      $("#interfaceDriveLetterBtn").html("<i class='fab fa-usb'></i> Selected: " + data)
      if ($("#profileTargetController").val() != "") {
        $(".interfaceCopyBtn").removeClass('disabled');
      }
    }
  })

  socket.on('gcodeupload', function(data) {
    var icon = ''
    var source = "api"
    var string = "Received new GCODE from API"
    var printLogCls = "fg-darkGreen"
    printLogModern(icon, source, string, printLogCls)

    if (data.gcode.length > 10000000) {
      gcode = data.gcode
      editor.session.setValue("GCODE " + data.filename + " is too large (" + (data.gcode.length / 1024).toFixed(0) + "kB) to load into the GCODE Editor. \nIf you need to edit it inside CONTROL, please use a standalone text editing application and reload it ");
    } else {
      editor.session.setValue(data.gcode);
      gcode = false;
    }

    loadedFileName = data.filename;
    loadedFileSize = (data.gcode && data.gcode.length) ? data.gcode.length : 0;

    setWindowTitle()
    parseGcodeInWebWorker(data.gcode)
    if (typeof updateLoadedFileLines == 'function') {
      updateLoadedFileLines(data.gcode)
    }
    $('#controlTab').click()
    if (webgl) {
      $('#gcodeviewertab').click();
    } else {
      $('#gcodeeditortab').click()
    }
    jobNeedsHoming();
  });

  socket.on('gcodeupload', function(data) {
    var icon = ''
    var source = "api"
    var string = "API called window into focus"
    var printLogCls = "fg-darkGreen"
    printLogModern(icon, source, string, printLogCls)
  });

  socket.on('integrationpopup', function(data) {
    var icon = ''
    var source = "api"
    var string = "Integration called from " + data
    var printLogCls = "fg-darkGreen"
    printLogModern(icon, source, string, printLogCls)
    $('#controlTab').click()
    $('#consoletab').click()
  });

  socket.on('updatedata', function(data) {
    // console.log(data.length, data)
    var icon = ''
    var source = data.command
    var string = data.response
    var printLogCls = "fg-darkGreen"
    printLogModern(icon, source, string, printLogCls)
  });

  socket.on('updateready', function(data) {
    // 0 = not connected
    // 1 = Connected, but not Playing yet
    // 2 = Connected, but not Playing yet
    // 3 = Busy Streaming GCODE
    // 4 = Paused
    // 5 = Alarm State
    // 6 = Firmware Upgrade State
    if (laststatus.comms.connectionStatus < 3 && !continuousJogRunning) {
      $('#availVersion').html(data)
      getReleaseStats()
      getChangelog();
      Metro.dialog.open('#downloadUpdate')
    }

  });

  socket.on('updateprogress', function(data) {
    $('#downloadprogress').html(data + "%");
  });

  socket.on('fluidncConfig', function(data) {
    console.log(data);
    var fluidnceditor = ace.edit("fluidnceditor");
    fluidnceditor.setTheme('ace/theme/sqlserver')
    fluidnceditor.session.setMode("ace/mode/yaml");
    fluidnceditor.session.setValue(data); // from samplefile.js
    $('#fluidncSettings').show()
    var fluidncJSON = YAML.parse(data);
    console.log(fluidncJSON)
    //yamlString = YAML.stringify(nativeObject[, inline /* @integer depth to start using inline notation at */[, spaces /* @integer number of spaces to use for indentation */] ]);


  });



  socket.on('data', function(data) {
    // console.log(data)
    var toPrint = escapeHTML(data.response);

    var lineColor = "fg-dark"
    if (data.type == "error") {
      lineColor = "fg-darkRed"
    } else if (data.type == "success") {
      lineColor = "fg-darkGreen"
    } else if (data.type == "info") {
      lineColor = "fg-dark"
    }

    // look for grbl settings change and update grblparams variable
    // matches $number(s)=
    if (/^\$\d*=/.test(data.command) && data.response == 'ok') {
      grblSettings(data.command)
    }

    // Parse Grbl Settings Feedback
    if (data.response.indexOf('$') === 0) {

      var key = data.response.split('=')[0].substr(1);
      if (grblSettingsTemplate2[key] !== undefined) {
        var descr = grblSettingsTemplate2[key].title
      } else {
        var descr = "unknown"
      }
      toPrint = data.response + "  ;" + descr
      var icon = ''
      var source = data.command
      var string = toPrint
      var printLogCls = lineColor
      printLogModern(icon, source, string, printLogCls)

      if (data.response.match(/\$(\d+)(=)/)) {
        if (typeof grblSettings !== 'undefined') {
          grblSettings(data.response)
        }
      }

    } else {
      var icon = ''
      var source = data.command
      var string = toPrint
      var printLogCls = lineColor
      printLogModern(icon, source, string, printLogCls)
    };

  });

  socket.on("grbl", function(data) {
    console.log(data)
    showGrbl(true, data)
  });

  socket.on('sblOverhead', function(rates) {
    // The server's Shop Overhead table (its answer to a
    // Get, or the broadcast of a Save): main.js mirrors
    // it -- it is the copy that prices jobs.
    if (typeof sblOverheadReceive == 'function') {
      try { sblOverheadReceive(rates); } catch (eOhRecv) {}
    }
  });

  socket.on('sblBrush', function(st) {
    // SBL (v3.6.0): the server's brush maintenance
    // state (its answer to a Get, or the broadcast of
    // a logged change or a saved limit): main.js
    // mirrors it, refills an open Brush dialog, and
    // runs the over-limit warning on the answers that
    // were asked as checks.
    if (typeof sblBrushReceive == 'function') {
      try { sblBrushReceive(st); } catch (eBrushRecv) {}
    }
  });

  socket.on('sblPauseRetractFailed', function(info) {
    // SBL (v3.6.0): the pause retract could not put Z
    // back at the paused depth, so the server REFUSED
    // the resume -- said where Dennis cannot miss it.
    var rz = (info && typeof info.recordedZ === 'number') ? info.recordedZ.toFixed(2) : '?';
    var cz = (info && typeof info.currentZ === 'number') ? info.currentZ.toFixed(2) : '?';
    Metro.dialog.create({
      clsDialog: 'dark',
      title: "<i class='fas fa-exclamation-triangle'></i> Resume refused - Z is not back",
      content: "<p style='font-size: 1.1em;'>The job is <b>still paused</b>. The pause had lifted Z clear, and the program could not confirm Z back at the exact paused depth (recorded " + rz + " mm, now reading " + cz + " mm), so it did <b>not</b> resume - resuming at the wrong depth would cut wrong.</p><p>Jog Z back to the recorded depth by hand, then press Resume again. Or stop the job and use Resume Job, which re-finds the cut by position.</p>",
      actions: [{ caption: "I understand", cls: "js-dialog-close", onclick: function() {} }]
    });
  });

  socket.on("jobComplete", function(data) {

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

    // SBL (v3.6.0): the job-complete landing -- main.js
    // puts the finished job's electric cost on the log
    // and the Auto-Run Queue advances (or stops for its
    // tool change). Every non-interrupted end lands here.
    if (typeof sblOnJobComplete == 'function') {
      try { sblOnJobComplete(data); } catch (eJobHook) {}
    }

    // Jobstats.js
    if (data.completed && data.jobStartTime && data.jobEndTime) {
      console.log("jobComplete", data)
      var runTime = data.jobEndTime - data.jobStartTime; // in Milliseconds
      $('#timeRemaining').html("DONE: " + msToTime(runTime));
      if (object && object.userData != undefined) {
        var estimateTime = object.userData.totalTime; // in Minutes
      } else {
        var estimateTime = 0;
      }
      var startDate = new Date(data.jobStartTime);
      var startDateString = startDate.toString();
      var endDate = new Date(data.jobEndTime);
      var endDateString = endDate.toString();
      var completionStatus = "complete"
      if (data.failed) {
        completionStatus = "incomplete"
      }
      console.log("Completed: " + completionStatus + " / Filename: " + loadedFileName + " / Estimated Runtime: " + timeConvert(estimateTime) + " / Streaming Runtime: " + msToTime(runTime) + " / Start Date: " + startDateString + " / End Date: " + endDateString)
      var completedJob = {
        "completed": !data.failed, // Did job complete?
        "filename": loadedFileName, // File Name
        "estruntime": estimateTime, // in Minutes
        "streamruntime": runTime,
        "startdate": data.jobStartTime,
        "enddate": data.jobEndTime
      }
      storeJob(completedJob);

      // Populate the Total box next to the Abort button (requested by
      // Dennis Schall, Dec 7 2026): carvers price work by the hour, so
      // the total time goes in its own box when the job finishes -- it
      // stays empty while the job runs.
      if (!data.failed) {
        $('.totalBox').html("Total: " + timeConvert(runTime / 1000 / 60));
        // Elapsed box (requested by Dennis Schall, Dec 8 2026): at the
        // finish it freezes on the same runtime as Total, so the three
        // boxes agree -- Est. left 0, Elapsed == Total.
        $('.elapsedBox').html("Elapsed: " + timeConvert(runTime / 1000 / 60));
        $('.etaBox').html("Est. left: " + timeConvert(0));
        // Save-for-reference prompt (Dennis, Dec 9 2026 ~16:18 EST):
        // the finished job — with its TOTAL elapsed time across every
        // segment, crashes included — can be pinned in the job log.
        var totalMs = (typeof data.totalElapsedMs === 'number' && data.totalElapsedMs > 0) ? data.totalElapsedMs : runTime;
        setTimeout(function() {
          Metro.dialog.create({
            clsDialog: 'dark',
            title: "<i class='fas fa-check-circle'></i> Job complete",
            content: "<p style='font-size: 1.1em;'><b>" + loadedFileName + "</b> is finished.</p>" +
              "<p>Total elapsed time: <b>" + msToTime(totalMs) + "</b></p>" +
              "<p><b>Do you wish to save this for future reference?</b></p>",
            actions: [{
                caption: "Save for future reference",
                cls: "alert js-dialog-close",
                onclick: function() {
                  socket.emit('jobLogSaveReference', {
                    fileName: loadedFileName
                  });
                }
              },
              {
                caption: "Not now",
                cls: "js-dialog-close",
                onclick: function() {}
              }
            ]
          });
        }, 800);
      }

    }

    // With jobCompletedMsg Message
    if (data.jobCompletedMsg && data.jobCompletedMsg.length > 0) {
      if (data.jobStartTime && data.jobEndTime) {
        var runTime = data.jobEndTime - data.jobStartTime;
        $("#completeMsgDiv").html("Job completed in " + msToTime(runTime) + "<hr>" + data.jobCompletedMsg);
        $('#timeRemaining').html("DONE: " + msToTime(runTime));
      } else {
        $("#completeMsgDiv").html(data.jobCompletedMsg);
        $('#timeRemaining').html("DONE: " + msToTime(runTime));
      }
      Metro.dialog.open("#completeMsgModal");
      var icon = ''
      var source = "JOB COMPLETE"
      var string = "Job completed in " + msToTime(runTime) + " / " + data.jobCompletedMsg
      var printLogCls = "fg-darkGreen"
      printLogModern(icon, source, string, printLogCls)
      $('#timeRemaining').html("DONE: " + msToTime(runTime));
    } else if (data.jobStartTime && data.jobEndTime) {
      // Without jobCompletedMsg Message (Normal Job)
      var runTime = data.jobEndTime - data.jobStartTime;
      var icon = ''
      var source = "JOB COMPLETE"
      var string = "Job completed in " + msToTime(runTime)
      var printLogCls = "fg-darkGreen"
      printLogModern(icon, source, string, printLogCls)
      $('#timeRemaining').html("DONE: " + msToTime(runTime));
    }

    // Focus Button
    setTimeout(function() {
      $('#jobCompleteBtnOk').focus();
    }, 200)

    // Cleanup
    lastJobStartTime = false;
    // if (typeof object !== 'undefined' && object.userData != undefined) {
    //   var timeremain = object.userData.totalTime;
    //   if (!isNaN(timeremain)) {
    //     $('#timeRemaining').html(timeConvert(timeremain) + " / " + timeConvert(timeremain));
    //   }
    // }


  });

  socket.on("machinename", function(data) {
    if (typeof setMachineButton !== 'undefined') {
      setMachineButton(data)
    }
  });

  socket.on('resumePointResult', function(data) {
    resumePointLast = data || null;
    var text = document.getElementById('resumePointText');
    if (text) {
      if (!data || data.error) {
        text.innerHTML = 'unavailable' + (data && data.error ? ' \u2014 ' + data.error : '');
      } else {
        var unitWord = (data.units === 20) ? 'in' : 'mm';
        text.innerHTML = 'X ' + resumePointFmt(data.x) + ' &nbsp;Y ' + resumePointFmt(data.y) + ' &nbsp;Z ' + resumePointFmt(data.z) +
          ' &nbsp;(safe Z ' + (data.safeZ === null || data.safeZ === undefined ? 'none seen' : resumePointFmt(data.safeZ)) + ', ' + unitWord + ')';
      }
    }
    resumePointUpdateMoveBtn();
  });

  socket.on('resumeFindLineResult', function(data) {
    var results = document.getElementById('resumeFindResults');
    if (!results) {
      return;
    }
    if (!data || data.error) {
      results.innerHTML = 'Lookup failed' + (data && data.error ? ': ' + data.error : '') + '.';
      return;
    }
    // Amend 20 (v3.6.0): the answer names WHICH lines were
    // searched -- the recorded run's (bank) or the loaded
    // file's (manual) -- because the old silence on that
    // point is half of what confused Dennis on Dec 15
    // 2026 ("why is MY file not finding these
    // coordinates?" -- the search was never over his
    // editor file). The dead-end wording is retired: a
    // stop in the middle of a move now comes back as an
    // on-this-line match with its distance, and the
    // worst case offers the closest line end WITH its
    // distance instead of advice about cut rows.
    // Amend 21 (v3.6.0): the answer names the FILE
    // as well as the source kind -- the loaded
    // file's name on a manual search, the recorded
    // run's file name on a bank search.
    var srcNote = (data.source === 'manual') ?
      "Searched the loaded file's lines" + (data.fileName ? " (<b>" + data.fileName + "</b>)" : "") + " \u2014 the copy you confirmed." :
      "Searched the recorded run's lines" + (data.fileName ? " (<b>" + data.fileName + "</b>)" : "") + " \u2014 not the file loaded in the editor.";
    if (!data.candidates || !data.candidates.length) {
      results.innerHTML = srcNote + '<br/>No cutting line in those lines passes near that position. Check the tool really sits on the cut, then try again \u2014 or type the pickup line above.';
      return;
    }
    var firstMatch = data.candidates[0].match;
    var html = srcNote + '<br/>';
    if (firstMatch === 'nearest') {
      html += 'No line ends at that position, and no line passes right by it. This is the closest line end \u2014 use it only if it matches the cut on the piece:<br/>';
    } else if (firstMatch === 'segment') {
      html += 'Your tool is sitting on a line \u2014 click it to use it as the pickup line:<br/>';
    } else {
      html += 'Best matches \u2014 click one to use it as the pickup line:<br/>';
    }
    for (var i = 0; i < data.candidates.length; i++) {
      var c = data.candidates[i];
      var uw = (c.units === 20) ? 'in' : 'mm';
      html += "<button type='button' style='margin: 2px 0;' onclick='resumePickFoundLine(" + c.line + ")'>Line " + c.line + "</button> X " + resumePointFmt(c.x) + " &nbsp;Y " + resumePointFmt(c.y) + " &nbsp;Z " + resumePointFmt(c.z);
      if (c.match === 'segment') {
        html += " \u2014 on this line (it passes within " + resumePointFmt(c.dist) + ' ' + uw + ' of your spot)';
      } else if (c.match === 'nearest') {
        html += " \u2014 closest line end, " + resumePointFmt(c.dist) + ' ' + uw + ' from your spot';
      }
      html += '<br/>';
    }
    results.innerHTML = html;
  });


  socket.on("queueCount", function(data) {
    // calc percentage
    var left = data[0]
    var total = data[1]
    var done = total - left;
    var donepercent = done / total * 100
    var progressbar = $("#progressbar").data("progress");
    if (progressbar) {
      progressbar.val(donepercent);
    }
    // Show the completion percentage as a number inside the green bar
    // itself (requested by Dennis Schall): a bar ~77% full reads "77%".
    var barLabel = document.getElementById('progressbarLabel');
    if (barLabel) {
      barLabel.textContent = (total > 0 ? Math.round(donepercent) : 0) + '%';
    }

    if (total > done) {
      localStorage.setItem('gcodeLineNumber', done); //recovery line number
    }

    if (laststatus) {
      if (laststatus.comms.connectionStatus == 3) {
        editor.gotoLine(data[1] - data[0]);
      }
      if (typeof object !== 'undefined' && done > 0) {
        if (object.userData !== 'undefined' && object.userData && object.userData.linePoints.length > 2) {
          var timeremain = object.userData.totalTime;
          if (!isNaN(timeremain)) {
            if (lastJobStartTime) {
              $('#timeRemaining').html(timeConvert((new Date().getTime() - lastJobStartTime) / 1000 / 60) + " / " + timeConvert(timeremain));
            }
          }
        }

      } else {
        $('#timeRemaining').empty();
      }
    }
    // Show the percentage LEFT as a real number next to the lines left
    // (requested by Dennis Schall): "Job Queue: 41712 lines left (62.3% to go)"
    var leftpercent = total > 0 ? (left / total * 100) : 0;
    // Approximate time remaining (requested by Dennis Schall, Dec 7
    // 2026), shown in the Est. left box next to the Abort button -- not
    // in this queue line. Lines are NOT equal work -- one line can be a
    // 20-second traverse -- so the estimate is based on TIME, not line
    // counts: the GCODE parser already weighs every line (distance /
    // feedrate) into a cumulative timeMinsSum per line and a totalTime
    // for the job. Take the simulated time left from the current line
    // onward, then calibrate it by the machine's real pace so far
    // (actual elapsed / simulated elapsed), which absorbs acceleration
    // and feed-override differences. Falls back to plain line-pace when
    // no viewer estimate exists.
    var etaBoxValue = null;
    if (lastJobStartTime && done >= 50) {
      var elapsedMin = (new Date().getTime() - lastJobStartTime) / 1000 / 60;
      if (elapsedMin > 0.25) {
        var etaMin = NaN;
        if (typeof object !== 'undefined' && object && object.userData && object.userData.linePoints && object.userData.linePoints.length > 2 && object.userData.totalTime > 0) {
          var idx = Math.min(done, object.userData.linePoints.length - 1);
          var simDoneMin = NaN;
          while (idx >= 0) {
            if (typeof object.userData.linePoints[idx].timeMinsSum === 'number') {
              simDoneMin = object.userData.linePoints[idx].timeMinsSum;
              break;
            }
            idx--;
          }
          if (isFinite(simDoneMin) && simDoneMin > 0.25) {
            var pace = elapsedMin / simDoneMin;
            if (pace < 0.5) { pace = 0.5; }
            if (pace > 2) { pace = 2; }
            etaMin = (object.userData.totalTime - simDoneMin) * pace;
          }
        }
        if (!isFinite(etaMin)) {
          etaMin = elapsedMin * left / done;
        }
        if (isFinite(etaMin) && etaMin > 0) {
          etaBoxValue = timeConvert(etaMin);
        }
      }
    }
    if (done == 0 && total > 0) {
      // A fresh job is queued: clear the time boxes for the new run.
      $('.etaBox').html("Est. left: --:--");
      $('.elapsedBox').html("Elapsed: --:--");
      $('.totalBox').html("Total: --:--");
    }
    if (etaBoxValue !== null) {
      $('.etaBox').html("Est. left: ~" + etaBoxValue);
    }
    // Elapsed time box (requested by Dennis Schall, Dec 8 2026), shown
    // between Est. left and Total. It reads off the very same clock
    // the ETA pace calculation above uses -- lastJobStartTime, set in
    // main.js when the job starts and cleared on jobComplete -- so
    // there is no second timer that could drift away from the
    // estimate, and it freezes on the final value set by jobComplete.
    if (lastJobStartTime) {
      $('.elapsedBox').html("Elapsed: " + timeConvert((new Date().getTime() - lastJobStartTime) / 1000 / 60));
    }
    $('#gcodesent').html("Job Queue: " + data[0] + " lines left (" + leftpercent.toFixed(1) + "% to go)");
  })

  socket.on('toastErrorAlarm', function(data) {
    console.log(data)
    var icon = ''
    var source = "ALARM"
    var string = data
    var printLogCls = "fg-darkRed"
    printLogModern(icon, source, string, printLogCls)

    var dialog = Metro.dialog.create({
      clsDialog: 'dark',
      title: "<i class='fas fa-exclamation-triangle'></i> Grbl Alarm:",
      content: "<i class='fas fa-exclamation-triangle fg-darkRed'></i>  " + data,
      actions: [{
          caption: "Clear Alarm",
          cls: "js-dialog-close alert closeAlarmBtn",
          onclick: function() {
            sblEmitOrRefuse('clearAlarm', 2, 'Clear Alarm');
          }
        },
        {
          caption: "Cancel",
          cls: "js-dialog-close",
          onclick: function() {
            //
          }
        }
      ]
    });

    if (data.indexOf("ALARM: 6") == -1 && data.indexOf("ALARM: 7") == -1 && data.indexOf("ALARM: 8") == -1 && data.indexOf("ALARM: 9") == -1 && data.indexOf("ALARM: 10") == -1) {
      openDialogs.push(dialog);
    }

    setTimeout(function() {
      $(".closeAlarmBtn").focus();
    }, 200, )
    //
  });

  socket.on('toastError', function(data) {
    console.log(data)

    var icon = ''
    var source = "ERROR"
    var string = data
    var printLogCls = "fg-darkRed"
    printLogModern(icon, source, string, printLogCls)

    var dialog = Metro.dialog.create({
      title: "<i class='fas fa-exclamation-triangle'></i> Grbl Error:",
      content: "<i class='fas fa-exclamation-triangle fg-darkRed'></i>  " + data,
      clsDialog: 'dark',
      actions: [{
        caption: "OK",
        cls: "js-dialog-close alert closeErrorBtn",
        onclick: function() {
          sblEmitOrRefuse('clearAlarm', 2, 'Clear Alarm');
        }
      }]
    });
    openDialogs.push(dialog);
    setTimeout(function() {
      $(".closeErrorBtn").focus();
    }, 200, )
    //
  });

  socket.on("errorsCleared", function(data) {
    if (data) {
      for (i = 0; i < openDialogs.length; i++) {
        Metro.dialog.close(openDialogs[i]);
      }
      openDialogs.length = 0;
    }
  })

  socket.on('progStatus', function(data) {
    $('#controlTab').click();
    $('#consoletab').click();
    console.log(data.port, data.string)
    var string = data.string
    if (string) {
      if (string.indexOf('flash complete') != -1) {
        setTimeout(function() {
          populatePortsMenu();
        }, 400)
      }
      string = string.replace('[31mflash complete.[39m', "<span class='fg-darkRed'><i class='fas fa-times fa-fw fg-darkRed fa-fw'> </i> FLASH FAILED!</span> ");
      string = string.replace('[32m', "<span class='fg-darkGreen'><i class='fas fa-check fa-fw fg-darkGreen fa-fw'></i> ");
      string = string.replace('[39m', "</span>");
      if (string.indexOf("Hash of data verified") != -1) {
        string = "<span class='fg-darkGreen'><i class='fas fa-check fa-fw fg-darkGreen fa-fw'></i>" + string + "</span>"
      }
      if (string.indexOf("could not open port") != -1) {
        string = "<span class='fg-darkRed'><i class='fas fa-times fa-fw fg-darkRed fa-fw'></i>" + string + "</span>"
      }
      if (string.indexOf("something went wrong") != -1) {
        string = "<span class='fg-darkRed'><i class='fas fa-times fa-fw fg-darkRed fa-fw'></i>" + string + "</span>"
      }
      if (string.indexOf("fatal error occurred") != -1) {
        string = "<span class='fg-darkRed'><i class='fas fa-times fa-fw fg-darkRed fa-fw'></i>" + string + "</span>"
      }

      if (string.indexOf("A fatal error occurred: Failed to connect to ESP32: Timed out waiting for packet header") != -1) {
        string = "<span class='fg-darkRed'>" + string + ":  Make sure the device is in BOOTLOADER MODE. Your computer failed to put it into Bootloader mode automatically. You can enter bootloader mode by: Press and hold down MODE, then Press RESET while still holding MODE. Let go of RESET, then wait a second or two and let go of MODE.  Best performed right after starting the Firmware Flashing operation."
      }


      var icon = ''
      var source = " Firmware Upgrade"
      //var string = string
      var printLogCls = "fg-dark"
      printLogModern(icon, source, string, printLogCls)

      if (data.code != undefined) {
        var icon = ''
        var source = " Firmware Upgrade"
        if (data.code == 0) {
          var string = "<i class='fas fa-check fa-fw fg-darkGreen fa-fw'></i> <b>Firmware Update COMPLETED!</b>  Please click the Reset button on the device now, to reboot it with the new firmware. "
          var printLogCls = "fg-darkGreen"
        } else {
          var string = "<i class='fas fa-times fa-fw fg-darkRed fa-fw'></i> <b>Firmware Update FAILED!</b>  Please review the logs above, or try again"
          var printLogCls = "fg-darkRed"
        }
        printLogModern(icon, source, string, printLogCls)
        populatePortsMenu()
      }

    }
  });

  socket.on('sysinfo', function(sysinfo) {
    console.log(sysinfo)
    lastsysinfo = sysinfo;

    var mobo = sysinfo.hardware.motherboard.manufacturer + " " + sysinfo.hardware.motherboard.model
    $("#mobospecs").html(mobo)


    var cpu = sysinfo.hardware.cpu[0].model
    $("#cpuspecs").html(cpu)

    var gpu = sysinfo.hardware.gpu[0].model + " (" + sysinfo.hardware.gpu[0].vram + "mb)"
    $("#gpuspecs").html(gpu)

    var memory = "Free: " + sysinfo.hardware.memory.free + " / Total: " + sysinfo.hardware.memory.total;
    $("#memoryspecs").html(memory)

    var operatingsys = sysinfo.operatingSystem.distro + " / " + sysinfo.operatingSystem.arch + " (" + sysinfo.operatingSystem.version + ")";
    $("#osspecs").html(operatingsys)



    var ipaddresses = sysinfo.network.flatMap(iface => iface.addresses.map(addr => addr.address)).join(' / ');
    $("#ipspecs").html(ipaddresses)



  });

  socket.on('status', function(status) {

    if (nostatusyet) {
      // $('#windowtitle').html("OpenBuilds CONTROL v" + status.driver.version)
      setWindowTitle(status)
      if (status.driver.operatingsystem == "rpi") {
        $('#windowtitlebar').hide();
      }
    }
    nostatusyet = false;
    // E-Stop Job Resume — contributed by Dennis Schall (Struck by Lightning
    // Designs): show the Resume Job button whenever we're connected and
    // no job is running (Restart Redesign: even with nothing banked —
    // clicking it then explains there is no recorded stop, instead of
    // the button silently not existing).
    if (status.comms && status.comms.connectionStatus >= 1 && status.comms.connectionStatus != 3) {
      $('#resumeJobBtn').show();
    } else {
      $('#resumeJobBtn').hide();
    }
    // Restart Redesign (websocket-v16): the program speaks first — if
    // an unfinished job exists once we're connected, offer it.
    maybeShowResumeRecovery(status);

    // if (!_.isEqual(status, laststatus)) {
    if (laststatus !== undefined) {

      if (!isJogWidget) {
        if (!_.isEqual(status.machine.position.offset, laststatus.machine.position.offset) || machineCoordinateSpace == false) {
          drawMachineCoordinates(status);
        }
      }

      if (!_.isEqual(status.comms.interfaces.ports, laststatus.comms.interfaces.ports)) {
        var string = "Detected a change in available ports: ";
        for (i = 0; i < status.comms.interfaces.ports.length; i++) {
          string += "[" + status.comms.interfaces.ports[i].path + "]"
        }

        if (!status.comms.interfaces.ports.length) {
          string += "[ No devices connected ]"
        }
        var icon = ''
        var source = "usb ports"
        //var string = string
        var printLogCls = "fg-dark"
        printLogModern(icon, source, string, printLogCls)
        laststatus.comms.interfaces.ports = status.comms.interfaces.ports;
        populatePortsMenu();
      }

      if (!_.isEqual(status.comms.interfaces.networkDevices, laststatus.comms.interfaces.networkDevices)) {
        var string = "Detected a change in IP devices: ";
        for (i = 0; i < status.comms.interfaces.networkDevices.length; i++) {
          string += "[" + status.comms.interfaces.networkDevices[i].ip + "]"
        }

        if (!status.comms.interfaces.networkDevices.length) {
          string += "[ No IP devices ]"
        }
        var icon = ''
        var source = "network ports"
        //var string = string
        var printLogCls = "fg-dark"
        printLogModern(icon, source, string, printLogCls)
        laststatus.comms.interfaces.networkDevices = status.comms.interfaces.networkDevices;
        populatePortsMenu();
      }

    }

    if (status.comms.runStatus.indexOf("Door") == 0) {
      var doorType = status.comms.runStatus.split(":")[1]
      var doorMsg = "";
      if (doorType == 0) {
        doorMsg += "Closed: Ready to Resume"
      }
      if (doorType == 1) {
        doorMsg += "Open: Paused"
      }
      if (doorType == 2) {
        doorMsg += "De-energising"
      }
      if (doorType == 3) {
        doorMsg += "Re-energising"
      }
      $('#runStatus').html("Door : " + doorMsg);
      var icon = ''
      var source = "door"
      var printLogCls = "fg-dark"
    } else {
      $('#runStatus').html("Controller: " + status.comms.runStatus);
    }



    if (!disableDROupdates) {
      if (unit == "mm") {
        var xpos = status.machine.position.work.x.toFixed(3) + unit;
        var ypos = status.machine.position.work.y.toFixed(3) + unit;
        var zpos = status.machine.position.work.z.toFixed(3) + unit;
        var apos = status.machine.position.work.a.toFixed(3) + "deg";

        $(" #xPos ").attr('title', 'X Machine: ' + (status.machine.position.work.x + status.machine.position.offset.x).toFixed(3) + unit + "/ X Work: " + xpos);
        $(" #yPos ").attr('title', 'Y Machine: ' + (status.machine.position.work.y + status.machine.position.offset.y).toFixed(3) + unit + "/ Y Work: " + ypos);
        $(" #zPos ").attr('title', 'Z Machine: ' + (status.machine.position.work.z + status.machine.position.offset.z).toFixed(3) + unit + "/ Z Work: " + zpos);
        $(" #aPos ").attr('title', 'A Machine: ' + (status.machine.position.work.a + status.machine.position.offset.a).toFixed(3) + "deg" + "/ A Work: " + apos);

      } else if (unit == "in") {
        var xpos = (status.machine.position.work.x / 25.4).toFixed(3) + unit;
        var ypos = (status.machine.position.work.y / 25.4).toFixed(3) + unit;
        var zpos = (status.machine.position.work.z / 25.4).toFixed(3) + unit;
        var apos = status.machine.position.work.a.toFixed(3) + "deg";

        $(" #xPos ").attr('title', 'X Machine: ' + ((status.machine.position.work.x / 25.4) + (status.machine.position.offset.x / 25.4)).toFixed(3) + unit + "/ X Work: " + xpos);
        $(" #yPos ").attr('title', 'Y Machine: ' + ((status.machine.position.work.y / 25.4) + (status.machine.position.offset.y / 25.4)).toFixed(3) + unit + "/ Y Work: " + ypos);
        $(" #zPos ").attr('title', 'Z Machine: ' + ((status.machine.position.work.z / 25.4) + (status.machine.position.offset.z / 25.4)).toFixed(3) + unit + "/ Z Work: " + zpos);
        $(" #aPos ").attr('title', 'A Machine: ' + ((status.machine.position.work.a) + (status.machine.position.offset.a)).toFixed(3) + "deg" + "/ A Work: " + apos);


      }

      if ($('#xPos').html() != xpos) {
        $('#xPos').html(xpos);
      }
      if ($('#yPos').html() != ypos) {
        $('#yPos').html(ypos);
      }
      if ($('#zPos').html() != zpos) {
        $('#zPos').html(zpos);
      }
      if ($('#aPos').html() != apos) {
        $('#aPos').html(apos);
      }



    } else {
      $('#xPos').html('disabled');
      $('#yPos').html('disabled');
      $('#zPos').html('disabled');
    }

    if (webgl) {
      if (!disable3Drealtimepos) {
        if (!isJogWidget) {
          if (!simRunning) {
            cone.position.x = status.machine.position.work.x
            cone.position.y = status.machine.position.work.y
            cone.position.z = status.machine.position.work.z
          }
        }
      }
    }

    if (safeToUpdateSliders) {
      if ($('#fro').data('slider') && $('#tro').data('slider')) {
        $('#fro').data('slider').val(status.machine.overrides.feedOverride)
        $('#tro').data('slider').val(status.machine.overrides.spindleOverride)
      }
    }

    if (unit == "mm") {
      $("#realFeed").html(status.machine.overrides.realFeed + "mm/min");
      // SBL (websocket-v11): Dennis wants the spindle readout to show the
      // ACTUAL RPM, not just the override %. Upstream had this tally
      // commented out. RPM is unit-independent (the old /25.4 was nonsense).
      $("#realSpeed").html(Math.round(status.machine.overrides.realSpindle) + " RPM");
    } else if (unit == "in") {
      $("#realFeed").html((status.machine.overrides.realFeed / 25.4).toFixed(0) + "in/min");
      // SBL (websocket-v11): Dennis wants the spindle readout to show the
      // ACTUAL RPM, not just the override %. Upstream had this tally
      // commented out. RPM is unit-independent (the old /25.4 was nonsense).
      $("#realSpeed").html(Math.round(status.machine.overrides.realSpindle) + " RPM");
    }

    //console.log(JSON.stringify(status.machine.overrides, null, 4));


    // Windows Power Management
    if (status.driver.operatingsystem == "windows") {
      $("#powerSettingsCard").show();
      if (status.driver.powersettings.usbselectiveAC == false) {
        $('#selectivesuspendAC').removeClass('alert').addClass('success').html('DISABLED')
      } else if (status.driver.powersettings.usbselectiveAC == null) {
        $('#selectivesuspendAC').removeClass('success').addClass('alert').html('UNKNOWN')
      } else if (status.driver.powersettings.usbselectiveAC == true) {
        $('#selectivesuspendAC').removeClass('success').addClass('alert').html('ENABLED')
      }

      if (status.driver.powersettings.usbselectiveDC == false) {
        $('#selectivesuspendDC').removeClass('alert').addClass('success').html('DISABLED')
      } else if (status.driver.powersettings.usbselectiveDC == null) {
        $('#selectivesuspendDC').removeClass('success').addClass('alert').html('UNKNOWN')
      } else if (status.driver.powersettings.usbselectiveDC == true) {
        $('#selectivesuspendDC').removeClass('success').addClass('alert').html('ENABLED')
      }
    } else {
      $("#powerSettingsCard").hide();
    }


    $("#firmwareversionstatus").html(status.machine.firmware.platform + " " + status.machine.firmware.version + " (" + status.machine.firmware.date + ")");

    // Grbl Pins Input Status
    $('.pinstatus').removeClass('alert').addClass('success').html('OFF')
    $('#holdpin').html('HOLD/DOOR:OFF')
    $('#resetpin').html('RST:OFF')
    $('#startpin').html('START:OFF')
    if (status.machine.inputs.length > 0) {
      for (i = 0; i < status.machine.inputs.length; i++) {
        switch (status.machine.inputs[i]) {
          case 'X':
            // console.log('PIN: X-LIMIT');
            $('.xpin').removeClass('success').addClass('alert').html('TRIGGERED')
            break;
          case 'Y':
            // console.log('PIN: Y-LIMIT');
            $('.ypin').removeClass('success').addClass('alert').html('TRIGGERED')
            break;
          case 'Z':
            // console.log('PIN: Z-LIMIT');
            $('.zpin').removeClass('success').addClass('alert').html('TRIGGERED')
            break;
          case 'P':
            // console.log('PIN: PROBE');
            $('.prbpin').removeClass('success').addClass('alert').html('TRIGGERED')
            break;
          case 'D':
            // console.log('PIN: DOOR');
            $('.doorpin').removeClass('success').addClass('alert').html('DOOR OPEN')

            break;
          case 'H':
            // console.log('PIN: HOLD');
            $('.holdpin').removeClass('success').addClass('alert').html('HOLD/DOOR:ON')
            break;
          case 'R':
            // console.log('PIN: SOFTRESET');
            $('.resetpin').removeClass('success').addClass('alert').html('RST:ON')
            break;
          case 'S':
            // console.log('PIN: CYCLESTART');
            $('.startpin').removeClass('success').addClass('alert').html('START:ON')
            break;
        }
      }
    }

    $('#driverver').html("v" + status.driver.version);
    if (!status.machine.firmware.type) {
      $('#firmwarever').html("NOCOMM");
    } else {
      $('#firmwarever').html(status.machine.firmware.type + " v" + status.machine.firmware.version);
    }
    $('#commblocked').html(status.comms.blocked ? "BLOCKED" : "Ready");
    var string = '';
    switch (status.comms.connectionStatus) {
      case 0:
        string += "Not Connected"
        break;
      case 2:
        string += "Connected"
        break;
      case 3:
        string += "Streaming"
        break;
      case 4:
        string += "Paused"
        break;
      case 5:
        string += "Alarmed"
        break;

    }
    $('#commstatus').html(string);
    $('#drvqueue').html(status.comms.queue);

    if (status.comms.interfaces.activePort) {
      $('#activeportstatus').html(status.comms.interfaces.activePort)
    } else {
      $('#activeportstatus').html("none")
    }

    // Set the Connection Toolbar option
    setConnectBar(status.comms.connectionStatus, status);
    setControlBar(status.comms.connectionStatus, status)
    setJogPanel(status.comms.connectionStatus, status)
    setConsole(status.comms.connectionStatus, status)
    sblLockOnStatus(status); // SBL v3.1.9: the startup alarm lock -- runs after the stock bar setters so its gating has the last word
    sblAlarmOnStatus(status); // SBL v3.6.0: the in-app alarm recovery bar
    if (status.comms.connectionStatus != 5) {
      bellstate = false
    };
    if (status.comms.connectionStatus == 0) {
      showGrbl(false, false)
    }

    var updateWCS = false
    if (laststatus == undefined) {
      var updateWCS = true
    } else {
      if (status.machine.modals.coordinatesys != laststatus.machine.modals.coordinatesys) {
        var updateWCS = true
      }
    }


    if (updateWCS) {
      $('#wcsBtn').html(`<span class="fas fa-fw fa-layer-group icon fg-darkGray"></span>` + status.machine.modals.coordinatesys)
      $('.wcsItem').removeClass('checked')
      switch (status.machine.modals.coordinatesys) {
        case "G54":
          $('.wcsItemG54').addClass('checked')
          break;
        case "G55":
          $('.wcsItemG55').addClass('checked')
          break;
        case "G56":
          $('.wcsItemG56').addClass('checked')
          break;
        case "G57":
          $('.wcsItemG57').addClass('checked')
          break;
        case "G58":
          $('.wcsItemG58').addClass('checked')
          break;
        case "G59":
          $('.wcsItemG59').addClass('checked')
          break;
      }

    }


    // Enable or disable 4th axis UI elements
    if (status.machine.has4thAxis) {
      $(".4thaxis-active").show();
    } else {
      $(".4thaxis-active").hide();
    }


    laststatus = status;
    waitingForStatus = false;
    // SBL v3.0 (design section 6.1 safety net): if the machine is no
    // longer running or paused, the rendering auto-suspend lifts even
    // if a jobComplete event was somehow missed. This never STARTS a
    // suspend — it only restores.
    if (status.comms && status.comms.connectionStatus != 3 && status.comms.connectionStatus != 4 && typeof sblViewerJobEnded === 'function') {
      sblViewerJobEnded();
    }
  });

  socket.on('features', function(data) {
    // console.log('FEATURES', data)
    for (i = 0; i < data.length; i++) {
      switch (data[i]) {
        case 'Q':
          // console.log('SPINDLE_IS_SERVO Enabled')
          // Also enabled for grblHAL from grbl-settings if $33=50
          $('#enServo').removeClass('alert').addClass('success').html('ON')
          $(".servo-active").show()
          break;
        case 'V': //	Variable spindle enabled
          // console.log('Variable spindle enabled')
          $('#enVariableSpindle').removeClass('alert').addClass('success').html('ON')
          break;
        case 'N': //	Line numbers enabled
          // console.log('Line numbers enabled')
          $('#enLineNumbers').removeClass('alert').addClass('success').html('ON')
          break;
        case 'M': //	Mist coolant enabled
          // console.log('Mist coolant enabled')
          $('#menuMisting').show();
          $('#enMisting').removeClass('alert').addClass('success').html('ON')
          break;
        case 'C': //	CoreXY enabled
          // console.log('CoreXY enabled')
          $('#enCoreXY').removeClass('alert').addClass('success').html('ON')
          break;
        case 'P': //	Parking motion enabled
          // console.log('Parking motion enabled')
          $('#enParking').removeClass('alert').addClass('success').html('ON')
          break;
        case 'Z': //	Homing force origin enabled
          // console.log('Homing force origin enabled')
          $('#enHomingOrigin').removeClass('alert').addClass('success').html('ON')
          break;
        case 'H': //	Homing single axis enabled
          // console.log('Homing single axis enabled')
          $('#enSingleAxisHome').removeClass('alert').addClass('success').html('ON')
          break;
        case 'T': //	Two limit switches on axis enabled
          // console.log('Two limit switches on axis enabled')
          $('#enTwoLimits').removeClass('alert').addClass('success').html('ON')
          break;
        case 'A': //	Allow feed rate overrides in probe cycles
          // console.log('Allow feed rate overrides in probe cycles')
          $('#enFeedOVProbe').removeClass('alert').addClass('success').html('ON')
          break;
        case '$': //	Restore EEPROM $ settings disabled
          // console.log('Restore EEPROM $ settings disabled')
          $('#enEepromSettingsDisable').removeClass('alert').addClass('success').html('ON')
          break;
        case '#': //	Restore EEPROM parameter data disabled
          // console.log('Restore EEPROM parameter data disabled')
          $('#enEepromParamsDisable').removeClass('alert').addClass('success').html('ON')
          break;
        case 'I': //	Build info write user string disabled
          // console.log('Build info write user string disabled')
          $('#enBuildInfoDisabled').removeClass('alert').addClass('success').html('ON')
          break;
        case 'E': //	Force sync upon EEPROM write disabled
          // console.log('Force sync upon EEPROM write disabled')
          $('#enForceSyncEeprom').removeClass('alert').addClass('success').html('ON')
          break;
        case 'W': //	Force sync upon work coordinate offset change disabled
          // console.log('Force sync upon work coordinate offset change disabled')
          $('#enForceSyncWco').removeClass('alert').addClass('success').html('ON')
          break;
        case 'L': //	Homing init lock sets Grbl into an alarm state upon power up
          // console.log('Homing init lock sets Grbl into an alarm state upon power up')
          $('#enHomingInitLock').removeClass('alert').addClass('success').html('ON')
          break;
      }
    }
  })

  socket.on("interfaceOutdated", function(status) {
    console.log("interfaceOutdated", status)
  })

  $('#sendCommand').on('click', function() {
    var commandValue = $('#command').val();
    sendGcode(commandValue);
    // $('#command').val('');
  });

  $('#command').on('keypress', function(e) {
    if (e.which === 13) {
      $(this).attr("disabled", "disabled");
      var commandValue = $('#command').val();
      sendGcode(commandValue);
      $('#command').val('');
      $(this).removeAttr("disabled");
    }
  });

  var bellflash = setInterval(function() {
    if (!nostatusyet) {
      if (laststatus) {
        if (laststatus.comms.connectionStatus == 5) {
          if (bellstate == false) {
            $('#navbell').hide();
            $('#navbellBtn1').hide();
            $('#navbellBtn2').hide();
            $('#navbellBtn3').hide();
            bellstate = true
          } else {
            $('#navbell').show();
            $('#navbellBtn1').show();
            $('#navbellBtn2').show();
            $('#navbellBtn3').show();
            bellstate = false
          }
        } else {
          $('#navbell').hide();
          $('#navbellBtn1').hide();
          $('#navbellBtn2').hide();
          $('#navbellBtn3').hide();
        }
      }
    }
  }, 200);

};



function scanNetwork() {

  // SBL (v3.6.0 amend 6): before the first status
  // frame there is no driver address to seed the
  // scan range from, and the unguarded read below
  // threw and opened nothing (audit A BUG-2).
  // Refuse out loud instead -- refusals are said,
  // never silent.
  if (typeof laststatus == "undefined" || !laststatus || !laststatus.driver || !laststatus.driver.ipaddress) {
    printLog("<span class='fg-red'>[ Network Scan ] </span><span class='fg-red'>Not connected - connect first, then scan.</span>");
    return;
  }
  var currentIp = laststatus.driver.ipaddress.split(".")
  var scanTemplate = `
  <div class="row mt-2">
    <div class="cell-md-12 mb-1">
      Enter the IP address range to scan for devices.  <p>
      <small>Warning: This may disconnect other running instances / open connections to/from other devices</small>
    </div>
  </div>
  <hr>
  <div class="row mt-2">
    <div class="cell-md-3 mb-1">IP Range</div>
    <div class="cell-md-9 mb-1">
      <form class="inline-form">
        <input id="scanIp1" type="number" data-clear-button="false" style="width: 80px;" data-append="." data-editable="true" value="` + currentIp[0] + `">.
        <input id="scanIp2" type="number" data-clear-button="false" style="width: 80px;" data-append="." data-editable="true" value="` + currentIp[1] + `">.
        <input id="scanIp3" type="number" data-clear-button="false" style="width: 80px;" data-append="." data-editable="true" value="` + currentIp[2] + `">.
        <input type="text" readonly disabled value="1-254" data-clear-button="false"  style="width: 80px;" data-editable="true">
      </form>
    </div>
  </div>
  `

  Metro.dialog.create({
    title: "<i class='fas fa-network-wired fa-fw'></i> Network Scan",
    content: scanTemplate,
    toTop: true,
    width: '75%',
    clsDialog: 'dark',
    actions: [{
      caption: "Start Scan",
      cls: "js-dialog-close success",
      onclick: function() {
        var network = $("#scanIp1").val() + '.' + $("#scanIp2").val() + '.' + $("#scanIp3").val();
        var range = network + ".1-" + network + ".254"
        socket.emit('scannetwork', range)
        $('#controlTab').click();
        $('#consoletab').click();
      }
    }, {
      caption: "Cancel",
      cls: "js-dialog-close",
      onclick: function() {
        //
      }
    }]
  });

}

function selectPort(port) {
  $('#consoletab').click();
  if (port == undefined) {
    port = $("#portUSB").val()
  }
  if (/^(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/.test(port)) {
    var data = {
      ip: port,
      port: false,
      baud: false,
      type: "telnet"
    };
    localStorage.setItem("lastip", port);
  } else {
    var data = {
      port: port,
      baud: 115200,
      type: "usb"
    };
    localStorage.setItem('lastUsedPort', port);
  }
  if (port.length > 1) {
    socket.emit('connectTo', data);
  } else {
    printLog("[connect] No Ports/IP selected/entered")
  }
  // socket.emit('connectTo', 'usb,' + $("#portUSB").val() + ',' + '115200');
};

function closePort() {
  socket.emit('closePort', 1);
  populatePortsMenu();
  $('#controlTab').click();
  $('#consoletab').click();
}

// function populateDrivesMenu() { // removed in 1.0.350 due to Drivelist stability issues
//   if (laststatus) {
//     var response = `<select id="select1" data-role="select" class="mt-4"><optgroup label="USB Flashdrives">`
//
//     var usbDrives = []
//
//     for (i = 0; i < laststatus.interface.diskdrives.length; i++) {
//       if (laststatus.interface.diskdrives[i].isUSB || !laststatus.interface.diskdrives[i].isSystem) {
//         usbDrives.push(laststatus.interface.diskdrives[i])
//       }
//     };
//
//     if (!usbDrives.length > 0) {
//       response += `<option value="">Waiting for USB Flashdrive</option>`
//     } else {
//       for (i = 0; i < usbDrives.length; i++) {
//         response += `<option value="` + usbDrives[i].mountpoints[0].path + `">` + usbDrives[i].mountpoints[0].path + ` ` + usbDrives[i].description + `</option>`;
//       };
//     }
//     response += `</optgroup></select>`
//     var select = $("#UsbDriveList").data("select");
//     if (select) {
//       select.data(response);
//       if (!usbDrives.length > 0) {
//         $('#UsbDriveList').parent(".select").addClass('disabled')
//         $("#copyToUsbBtn").attr('disabled', true);
//       } else {
//         $('#UsbDriveList').parent(".select").removeClass('disabled')
//         $("#copyToUsbBtn").attr('disabled', false);
//       }
//     }
//   }
// }

function populatePortsMenu() {
  if (laststatus) {
    var response = ``
    if (!laststatus.comms.interfaces.ports.length) {
      response += `<optgroup label="USB/Serial Ports">`
      response += `<option value="">No USB/Serial Ports</option>`
    } else {
      response += `<optgroup label="USB Ports">`
      for (i = 0; i < laststatus.comms.interfaces.ports.length; i++) {
        var lastUsedPort = localStorage.getItem('lastUsedPort');
        if (laststatus.comms.interfaces.ports[i].path == lastUsedPort) {
          response += `<option value="` + laststatus.comms.interfaces.ports[i].path + `" selected>` + laststatus.comms.interfaces.ports[i].path.replace("/dev/tty.", "") + " " + laststatus.comms.interfaces.ports[i].note + `</option>`;
        } else {
          response += `<option value="` + laststatus.comms.interfaces.ports[i].path + `">` + laststatus.comms.interfaces.ports[i].path.replace("/dev/tty.", "") + " " + laststatus.comms.interfaces.ports[i].note + `</option>`;
        }


      };
    }
    response += `</optgroup>`

    // Set USB Ports menu for Firmware Flashing tool before we add the Network ports - you cannot flash over the network
    var select2 = $("#portUSB2").data("select");
    if (select2) {
      select2.data(response);
    }
    $('#portUSB2').parent(".select").removeClass('disabled')

    // Add the Network Ports to the list then populate the Machine Connection selection
    if (!laststatus.comms.interfaces.networkDevices.length) {
      response += `<optgroup label="Network Ports">`
      response += `<option value="">No Network Ports</option>`
    } else {
      response += `<optgroup label="Network Ports">`
      for (i = 0; i < laststatus.comms.interfaces.networkDevices.length; i++) {
        if (laststatus.comms.interfaces.networkDevices[i].type) {
          response += `<option value="` + laststatus.comms.interfaces.networkDevices[i].ip + `">` + laststatus.comms.interfaces.networkDevices[i].ip + " [ " + laststatus.comms.interfaces.networkDevices[i].type + ` ]</option>`;
        } else {
          response += `<option value="` + laststatus.comms.interfaces.networkDevices[i].ip + `">` + laststatus.comms.interfaces.networkDevices[i].ip + `</option>`;
        }
      };
    }
    response += `</optgroup>`
    var select = $("#portUSB").data("select");
    select.data(response);

    $('#portUSB').parent(".select").removeClass('disabled')
    $("#connectBtn").attr('disabled', false);
  }
}


// =====================================================================
// SBL v3.1.9 (Dec 12 2026): STARTUP ALARM LOCK -- Dennis's order
// (voice call, 20:12-20:17 EST): "Every startup of the program
// make sure that alarm is blinking so that it has to be
// unlocked." The reason: "I noticed that sometimes when I start
// the program, the alarm is not blinking." GRBL's boot state is
// inconsistent -- with the homing init lock it powers up in
// Alarm, but sometimes it comes up Idle -- so the lock is
// applied by the PROGRAM on every connect, independent of the
// state the controller happens to report:
//   (1) Connect (any state) -> LOCKED: the red banner blinks
//       and all motion is gated (sblLockRender forces the jog
//       panel and run controls off on every status broadcast,
//       after the stock bar setters; the jog.js guards and the
//       wizard pad gates read sblStartupLockActive() too).
//   (2) Dennis clicks "Unlock & Home" -> $X goes out -- the
//       same $X the ribbon Unlock button sends. This code NEVER
//       sends the ctrl-x soft reset (clearAlarm 2) or any reset.
//   (3) The moment the controller leaves Alarm / reads Idle,
//       $H goes out AUTOMATICALLY (Dennis, 20:16 EST: "when I
//       unlock the alarm button the machine automatically
//       homes") -- through the main window's own home().
//   (4) While homing runs the banner reads HOMING and motion
//       stays gated. The lock releases ONLY after a "Home"
//       machine state was actually seen AND the machine is
//       back at Idle -- never just because $H was sent. (If no
//       Home state ever appears and the machine sits at Idle,
//       homing is disabled on that controller ($22=0) and there
//       is no cycle to wait for -- the lock releases after a
//       grace period instead of trapping the operator.)
//   (5) If the unlock fails (controller still in Alarm) or
//       homing fails (Alarm again mid-cycle), the lock and the
//       blinking return with the reason on the banner.
// =====================================================================

function sblAlarmUnlock(method) {
  // The recovery bar's two ways out -- both are the
  // server's own sanctioned clearAlarm paths: 1 is $X
  // only (the lockout clears; the job stays banked and
  // resumable), 2 is the ribbon's heavy reset (lockout
  // cleared and the queue emptied).
  sblEmitOrRefuse('clearAlarm', method == 2 ? 2 : 1, 'Clear Alarm');
}

function sblAlarmOnStatus(status) {
  // SBL (v3.6.0, Dec 15 2026): IN-APP ALARM RECOVERY.
  // The Dec 14 test hit alarms (probe / limit) with no
  // guided way back inside the program. A mid-session
  // alarm -- connectionStatus 5 with the alarm's own
  // words on record -- raises the recovery bar with
  // those words and the two ways out. The startup lock
  // bar owns the screen while the startup lock is
  // engaged, so this bar stands down then; and it hides
  // the moment the alarm clears.
  var bar = document.getElementById('sblAlarmBar');
  if (!bar) { return; }
  var cs = (status && status.comms) ? status.comms.connectionStatus : 0;
  var alarmText = (status && status.comms && status.comms.alarm) ? String(status.comms.alarm) : '';
  var lockUp = (typeof sblStartupLockActive == 'function') ? sblStartupLockActive() : false;
  if (cs == 5 && alarmText && !lockUp) {
    var reason = document.getElementById('sblAlarmReason');
    if (reason) {
      reason.textContent = 'The machine stopped on an alarm: ' + alarmText + '. Unlock only keeps your job banked for Resume Job; unlocking and emptying the queue throws the job away. If the alarm cost the machine its position, home it before carving again.';
    }
    bar.style.display = 'block';
  } else {
    bar.style.display = 'none';
  }
}

var sblLock = {
  engaged: false,   // the program lock itself
  phase: 'free',    // free | locked | unlocking | homing
  unlockSentAt: 0,  // when $X went out (phase 'unlocking')
  homingSentAt: 0,  // when $H went out (phase 'homing')
  sawHoming: false, // a "Home" machine state was observed
  reason: '',       // why the last attempt failed (the banner)
  lastCs: null,     // connectionStatus of the latest broadcast
  lastRun: ''       // runStatus of the latest broadcast
};
var SBL_LOCK_UNLOCK_TIMEOUT_MS = 4000;
var SBL_LOCK_HOMING_TIMEOUT_MS = 180000;
var SBL_LOCK_NOHOME_GRACE_MS = 6000;

function sblLockMachineState() {
  if (sblLock.lastCs !== null) {
    return { cs: sblLock.lastCs, run: sblLock.lastRun };
  }
  if (typeof laststatus === 'undefined' || !laststatus || !laststatus.comms) {
    return { cs: 0, run: '' };
  }
  return { cs: laststatus.comms.connectionStatus || 0, run: '' + (laststatus.comms.runStatus || '') };
}

function sblStartupLockActive() {
  // True whenever motion must be gated: the program lock is
  // engaged (in any phase), or the controller itself is in
  // Alarm -- a real alarm gates motion even mid-session.
  if (sblLock.engaged) { return true; }
  return sblLockMachineState().cs == 5;
}

function sblLockEngage() {
  if (sblLock.engaged) { return; }
  sblLock.engaged = true;
  sblLock.phase = 'locked';
  sblLock.reason = '';
  sblLock.sawHoming = false;
}

function sblLockUnlock() {
  // The banner button. One deliberate click: $X now; $H the
  // moment the alarm clears (driven from sblLockOnStatus).
  if (!sblLock.engaged || sblLock.phase == 'unlocking' || sblLock.phase == 'homing') { return; }
  if (sblLockMachineState().cs == 0) {
    sblLock.reason = 'Not connected yet - connect to the machine first.';
    sblLockRender();
    return;
  }
  sblLock.reason = '';
  sblLock.sawHoming = false;
  sblLock.phase = 'unlocking';
  sblLock.unlockSentAt = Date.now();
  sendGcode('$X');
  sblLockRender();
}

function sblLockStartHoming() {
  sblLock.phase = 'homing';
  sblLock.homingSentAt = Date.now();
  sblLock.sawHoming = false;
  if (typeof home === 'function') { home(); } else { sendGcode('$H'); }
  sblLockRender();
}

function sblLockRelease() {
  sblLock.engaged = false;
  sblLock.phase = 'free';
  sblLock.reason = '';
  sblLock.sawHoming = false;
  sblLockRender();
}

function sblLockFail(reason) {
  sblLock.phase = 'locked';
  sblLock.reason = reason;
  sblLock.sawHoming = false;
  sblLockRender();
}

function sblLockOnStatus(status) {
  // Runs on EVERY status broadcast, right after the stock
  // setConnectBar / setControlBar / setJogPanel / setConsole
  // calls, so the gating in sblLockRender always has the last
  // word. (At this point in the handler, laststatus still
  // holds the PREVIOUS broadcast -- that is how the connect
  // transition is detected.)
  if (!status || !status.comms) { return; }
  var cs = status.comms.connectionStatus;
  var run = '' + (status.comms.runStatus || '');
  sblLock.lastCs = cs;
  sblLock.lastRun = run;
  var prev = (typeof laststatus !== 'undefined' && laststatus && laststatus.comms) ? laststatus.comms.connectionStatus : undefined;
  var now = Date.now();

  // (1) Every connect engages the lock -- the first broadcast
  // of the session and every reconnect alike, whatever state
  // GRBL reports, Alarm or Idle.
  if (!sblLock.engaged && cs >= 1 && (prev === undefined || prev === 0)) {
    sblLockEngage();
  }

  if (sblLock.engaged) {
    if (sblLock.phase == 'unlocking') {
      if (cs == 5) {
        if (now - sblLock.unlockSentAt > SBL_LOCK_UNLOCK_TIMEOUT_MS) {
          sblLockFail('The controller is STILL in Alarm after $X - check the E-stop and the limit switches, then click Unlock & Home again.');
        }
      } else if (cs == 1 || cs == 2) {
        sblLockStartHoming(); // (3) alarm cleared -> home, automatically
      } else if (cs == 0) {
        sblLockFail('Connection lost while unlocking - reconnect, then click Unlock & Home.');
      }
    } else if (sblLock.phase == 'homing') {
      if (cs == 5) {
        sblLockFail('Homing FAILED - the controller went back into Alarm. Check the limit switches and the E-stop, then click Unlock & Home to try again.');
      } else if (cs == 0) {
        sblLockFail('Connection lost during homing - reconnect, then click Unlock & Home.');
      } else {
        if (run.indexOf('Home') == 0) { sblLock.sawHoming = true; }
        if (sblLock.sawHoming && run == 'Idle') {
          sblLockRelease(); // (4) homed, back at Idle -> free
        } else if (!sblLock.sawHoming && run == 'Idle' && now - sblLock.homingSentAt > SBL_LOCK_NOHOME_GRACE_MS) {
          sblLockRelease(); // homing disabled ($22=0): no cycle to wait for
        } else if (now - sblLock.homingSentAt > SBL_LOCK_HOMING_TIMEOUT_MS) {
          sblLockFail('Homing is taking too long - if the machine has stopped moving, click Unlock & Home to try again.');
        }
      }
    }
  }
  sblLockRender();
}

function sblLockRender() {
  var bar = document.getElementById('sblLockBar');
  if (!bar) { return; }
  var st = sblLockMachineState();
  var alarmed = st.cs == 5;
  var show = sblLock.engaged || alarmed;
  if (!show) {
    bar.style.display = 'none';
    if (typeof sblGateRender == 'function') { sblGateRender(); } // SBL v3.5.5: the three gates render with the lock
    return;
  }
  bar.style.display = 'block';
  bar.className = 'sbl-lock-bar' + (sblLock.phase == 'homing' ? ' sbl-lock-homing' : ' sbl-lock-blink');
  var titleText;
  if (sblLock.phase == 'homing') {
    titleText = 'HOMING - the machine is finding its zeros. Motion is locked until homing finishes.';
  } else if (sblLock.phase == 'unlocking') {
    titleText = 'UNLOCKING - clearing the alarm...';
  } else if (alarmed && sblLock.engaged) {
    titleText = 'ALARM - the controller is in Alarm. Click Unlock & Home: clears the alarm, then homes the machine.';
  } else if (alarmed) {
    titleText = 'ALARM - the controller is in Alarm. Click Unlock & Home to clear it and home the machine.';
  } else {
    titleText = 'LOCKED at startup - click Unlock & Home: clears the alarm, then homes the machine, before anything can move.';
  }
  var title = document.getElementById('sblLockTitle');
  if (title) { title.textContent = titleText; }
  var sub = document.getElementById('sblLockReason');
  if (sub) {
    sub.textContent = sblLock.reason || '';
    sub.style.display = sblLock.reason ? 'inline' : 'none';
  }
  var btn = document.getElementById('sblLockBtn');
  if (btn) {
    var busy = (sblLock.phase == 'unlocking' || sblLock.phase == 'homing');
    btn.disabled = busy;
    btn.textContent = (sblLock.phase == 'homing') ? 'Homing...' : (sblLock.phase == 'unlocking' ? 'Unlocking...' : 'Unlock & Home');
  }
  // Motion stays gated while locked / unlocking / homing /
  // alarmed. This runs after the stock bar setters on every
  // broadcast, so it always has the last word; the jog.js and
  // wizard guards (sblStartupLockActive) are the second layer.
  // SBL v3.6.2: every disable below also carries the
  // sbl-gate-off marker, so the release (sblGateRender's
  // free branch, which restores exactly the marked set) is
  // symmetric with this lock. Before v3.6.2 these disables
  // were unmarked and were only undone incidentally by the
  // next setJogPanel broadcast -- after the Mini DRO was
  // hidden the main window's step buttons could stay dead
  // (Dennis, Dec 17 2026 session video, 04:35).
  $('.jogbtn').attr('disabled', true).addClass('sbl-gate-off');
  $('#runBtn').attr('disabled', true).addClass('sbl-gate-off');
  $('#runToolsBtn').attr('disabled', true).addClass('sbl-gate-off');
  $('#resumeBtn').attr('disabled', true).addClass('sbl-gate-off');
  $('#homeBtn').attr('disabled', true).addClass('sbl-gate-off');
  $('#chkSize').attr('disabled', true).addClass('sbl-gate-off');
  $('#grblProbeMenu').attr('disabled', true).addClass('sbl-gate-off');
  $('.macrobtn').addClass('disabled').addClass('sbl-gate-off');
  if (typeof sblGateRender == 'function') { sblGateRender(); } // SBL v3.5.5: the three gates render with the lock
}

// --- SBL Three gates (websocket-v23, v3.5.5, Dec 13 2026) BEGIN ---
// THE THREE GATES -- Dennis's startup ruling (Dec 13 2026
// ~17:54 EST; priority-confirmed ~18:00 EST: the gates are
// step zero, "in the very beginning"): "Nothing should work
// at all until you connect and then clear the alarm and home.
// Those should be the three steps. Everything should be
// grayed out until you connect." He found the quirk live: at
// startup, buttons across the program LOOK live, and clicking
// them before Connect silently does nothing. The gates are
// built ON TOP of the v3.1.9 startup lock, whose behavior is
// unchanged (Dennis's Dec 12 2026 ruling: the banner's
// "Unlock & Home" sends $X, $H fires the moment the alarm
// clears, and the lock releases only after homing completes
// and the controller is back at Idle):
//   Gate 1 -- CONNECT: before a connection exists, every
//     action control in the program is disabled and dimmed.
//   Gate 2 -- UNLOCK & HOME: while the lock is engaged
//     (connecting, in Alarm, unlocking, or homing), the same
//     gray-out holds; the banner's Unlock & Home button is
//     the one action control that stays live, because it is
//     not part of the gated set.
//   Gate 3 -- HOMED: the lock releases after homing, the
//     gate lifts, and the whole program is live.
// NEVER gated, in any state: the Connect and Disconnect
// buttons (the gate must never lock the operator out of
// connecting or disconnecting), the port picker and the
// network scan (they are part of connecting), and the stop
// button -- the stop is never blocked (Dennis's v3.5.2 rule
// for the stop key, applied to its on-screen button too).
// The gate only ever DISABLES: everything it disables
// carries the sbl-gate-off marker, and on release it removes
// exactly its own disables, so the stock bar setters keep
// the last word on every control the gate does not own.
var SBL_GATE_SELECTORS = '.ribbon-button, .ribbon-icon-button, .jogbtn, .macrobtn, #command';

function sblGateState() {
  var st = sblLockMachineState();
  if (st.cs == 0) { return 'preconnect'; }
  if (sblLock.engaged || st.cs == 5) { return 'locked'; }
  return 'free';
}

function sblGateRender() {
  if (typeof $ != 'function') { return; }
  if (sblGateState() == 'free') {
    $('.sbl-gate-off').removeAttr('disabled').removeClass('sbl-gate-off').css('opacity', '');
    return;
  }
  $(SBL_GATE_SELECTORS).attr('disabled', true).addClass('sbl-gate-off').css('opacity', '0.45');
  $('#stopBtn').removeAttr('disabled').css('opacity', '');
}
// --- SBL Three gates (websocket-v23, v3.5.5, Dec 13 2026) END -----

// --- SBL Backend-loss refusals (websocket-v24, v3.6.0 amend 14) BEGIN ---
// Dennis, Dec 15 2026 ~17:43 EST: "Build the backend-loss
// handling before publishing" -- ruled against the audit's
// no-change recommendation (report section 3, family
// B-F1). One signal everywhere: the socket.io client's own
// connected flag. With the backend up, every path below
// emits exactly as it always did; with it down, the press
// refuses OUT LOUD instead of vanishing into a dead socket.
function sblSocketUp() {
  return (typeof socket !== 'undefined' && !!socket && socket.connected === true);
}

function sblEmitOrRefuse(eventName, data, label) {
  if (!sblSocketUp()) {
    printLog("<span class='fg-red'>[ " + label + " ] </span><span class='fg-red'>Not connected - " + label + " was NOT sent. Connect first.</span>");
    return false;
  }
  if (data === undefined) {
    socket.emit(eventName);
  } else {
    socket.emit(eventName, data);
  }
  return true;
}
// --- SBL Backend-loss refusals (websocket-v24, v3.6.0 amend 14) END -----

function sendGcode(gcode) {
  if (gcode) {
    // SBL (v3.6.0 amend 14): the sendGcode family -- DRO
    // zeros, WCS picks, goto/set predefined, Tool On/Off,
    // the console command send -- was one bare emit, all
    // silent with the backend down (audit A-BUG-5). One
    // gate here refuses out loud for all of them.
    if (!sblSocketUp()) {
      printLog("<span class='fg-red'>[ Command ] </span><span class='fg-red'>Not connected - that command was NOT sent. Connect first.</span>");
      return;
    }
    socket.emit('runCommand', gcode);
  }
}

function feedOverride(step) {
  // SBL (v3.6.0 amend 14): refuse out loud when the
  // backend is down, and do NOT move the slider -- the
  // panel never shows an override that was not sent
  // (audit A-BUG-6).
  if (!sblSocketUp()) {
    printLog("<span class='fg-red'>[ Feed Override ] </span><span class='fg-red'>Not connected - the feed override was NOT sent. Connect first.</span>");
    return;
  }
  if (socket) {
    socket.emit('feedOverride', step);
    $('#fro').data('slider').buff(((step - 10) * 100) / (200 - 10))
  }
}

function spindleOverride(step) {
  // SBL (v3.6.0 amend 14): the spindle twin of the feed
  // override gate above -- refuse out loud, slider stays.
  if (!sblSocketUp()) {
    printLog("<span class='fg-red'>[ Spindle Override ] </span><span class='fg-red'>Not connected - the spindle override was NOT sent. Connect first.</span>");
    return;
  }
  if (socket) {
    socket.emit('spindleOverride', step);
    $('#tro').data('slider').buff(((step - 10) * 100) / (200 - 10))
  }
}

function escapeHTML(html) {
  return document.createElement('div').appendChild(document.createTextNode(html)).parentNode.innerHTML;
}

function msToTime(duration) {
  var milliseconds = parseInt((duration % 1000) / 100),
    seconds = Math.floor((duration / 1000) % 60),
    minutes = Math.floor((duration / (1000 * 60)) % 60),
    hours = Math.floor((duration / (1000 * 60 * 60)) % 24);

  hours = (hours < 10) ? "0" + hours : hours;
  minutes = (minutes < 10) ? "0" + minutes : minutes;
  seconds = (seconds < 10) ? "0" + seconds : seconds;

  return hours + "h" + minutes + "m";
}

// E-Stop Job Resume — contributed by Dennis Schall (Struck by Lightning
// Designs), https://github.com/struckbylightningpa-creator
// Guided resume (websocket-v16, Restart Redesign, Dec 9 2026): five
// short steps in one dialog — re-home, work zeros, find the line from
// the piece, pickup line, stopping point — then a single Resume button
// that stays put until the steps are confirmed. (The five-step order
// is v3.6.2, Dennis Dec 17 2026: Find is Step 3 and sits ABOVE the
// pickup line, because the found line fills the pickup in.)
// The stop line is shown in an editable box (Dennis's spec): the
// operator can type a different line number to choose the pickup point.
// Going past the recorded stop point is no longer silently clamped: it
// takes an explicit "I understand" override (see Step 4).
function resumeInterruptedJob() {
  // Opening this dialog by hand means the operator is handling the
  // recovery themselves — suppress the startup prompt for this session.
  resumePromptDismissed = true;
  resumeDialogSource = 'bank';
  var comms = (typeof laststatus !== 'undefined' && laststatus && laststatus.comms) ? laststatus.comms : {};
  var fileName = comms.resumeFileName || 'the interrupted job';
  var executed = comms.resumeExecuted || 0;
  var total = comms.resumeTotal || 0;
  // Per-file banks (websocket-v15, Dennis Dec 8 2026): a bank recorded
  // before banks carried file identity knows only its stop line. Let
  // the operator TELL it which file it belongs to, right in this
  // dialog, instead of having to resume it with that file loaded first
  // (he may need to run another file - e.g. a clearance pocket - before
  // coming back to this one). The control appears only while the
  // bank's identity is missing / legacy / size-less; a fully identified
  // bank leaves the dialog unchanged.
  var rawBankName = comms.resumeFileName || '';
  var cleanBankName = rawBankName.replace(/(\s\(resumed\))+$/, '');
  var bankKeyStr = comms.resumeFileKey || '';
  var bankNameLegacy = !cleanBankName || cleanBankName === 'job' || cleanBankName.indexOf('job (resumed)') === 0 || !bankKeyStr || bankKeyStr.indexOf('job|') === 0 || bankKeyStr.indexOf('job (resumed)') === 0;
  var bankSizeKnown = (typeof comms.resumeFileSize === 'number' && comms.resumeFileSize > 0);
  // No-record / wrong-file guard (Dennis, Dec 9 2026 ~16:16 EST): if
  // the operator opens Resume Job for a file the program never
  // recorded a stop for, warn BEFORE anything else happens — "we
  // didn't record this; are you sure this is the file?" Two cases:
  // nothing banked at all, and a bank that belongs to a DIFFERENT
  // file than the one loaded now. Legacy banks (identity unknown)
  // fall through to the assign block below, which is their guard.
  var loadedNow = '';
  try {
    loadedNow = (typeof loadedFileName !== 'undefined' && loadedFileName) ? String(loadedFileName) : '';
  } catch (loadedNameErr) {}
  var normName = function(s) {
    return String(s || '').replace(/(\s\(resumed\))+$/, '').trim().toLowerCase();
  };
  if (!comms.resumeAvailable || !(executed > 0)) {
    showNoRecordedStopWarning(loadedNow, comms);
    return;
  }
  if (!resumeGuardBypass && !bankNameLegacy && loadedNow && normName(loadedNow) !== normName(cleanBankName)) {
    showWrongFileWarning(loadedNow, cleanBankName, executed, total, comms);
    return;
  }
  resumeGuardBypass = false;
  resumeDialogExecuted = executed;
  var escAttr = function(s) {
    return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  };
  var assignBlock = '';
  if (bankNameLegacy || !bankSizeKnown) {
    assignBlock = "<p id='resumeAssignBlock' style='border: 2px solid #e67e22; padding: 8px;'><b>This bank belongs to:</b><br/>" +
      "<input type='text' id='resumeAssignName' placeholder='Type the file name' value='" + (bankNameLegacy ? '' : escAttr(cleanBankName)) + "' style='width: 60%;' /> " +
      "<button type='button' onclick='resumeAssignBrowse()'>Browse&hellip;</button> " +
      "<input type='file' id='resumeAssignFile' style='display: none;' onchange='resumeAssignFileChosen(this)' /> " +
      "<button type='button' onclick='resumeAssignConfirm()'>Assign</button><br/>" +
      "<small id='resumeAssignMsg'>This interrupted job was recorded before banks carried file names, so it only knows its stop line. Tell it which file it belongs to (Browse reads the name + size only - the file is not loaded or run) and the bank is saved under that file: you can then run other files first and come back to this one just by loading its file.</small></p>";
  }
  // SBL v3.0 defect fix (Dec 11 2026): label WHICH line numbers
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
      ". If you are working from the original file's line numbers, do NOT type them above \u2014 jog the tool to where the cut visibly stopped and use <b>Find line from current position</b> below.</p>";
  } else if (comms.resumeLineDomain === 'file') {
    domainBlock = "<p><small>Line numbers above are lines of the original file.</small></p>";
  }
  // Amend 20 (v3.6.0): the find searches the RECORDED
  // run's lines, never the file sitting in the editor --
  // the dialog says so in plain words, and says plainly
  // when the editor's file is NOT the recorded run's
  // file (a different name, or the same name at a
  // different size -- the re-save-after-the-stop case
  // from Dennis's Dec 15 2026 session).
  var findSourceNote = "<br/><small>This search runs over the <b>recorded run's lines</b> for <b>" + fileName + "</b> \u2014 <b>not</b> the file loaded in the editor.</small>";
  var loadedSizeNow = 0;
  try {
    loadedSizeNow = (typeof loadedFileSize !== 'undefined' && loadedFileSize) ? loadedFileSize : 0;
  } catch (loadedSizeErr) {}
  // Amend 21 (v3.6.0): a differing editor file is
  // no longer a note-only dead end. G-code is
  // G-code (Dennis, Dec 16 2026): the button below
  // prepares the LOADED copy and the find runs over
  // ITS lines, and the pickup is built from the
  // line found there -- the manual resume's plan,
  // the same buildResumePlan restart. The bank
  // stays what it always was: a memory aid, not
  // the source of truth. When the files match,
  // nothing changes -- the recorded search above
  // is the whole story.
  if (loadedNow && normName(loadedNow) !== normName(cleanBankName)) {
    findSourceNote += "<br/><small><b>Note:</b> the editor now holds <b>" + loadedNow + "</b>, a different file than the recorded run's. To find the pickup in <b>that</b> file instead: <button type='button' onclick='resumeSearchLoadedFile()'>Search the loaded file</button></small>";
  } else if (loadedNow && bankSizeKnown && loadedSizeNow > 0 && Math.abs(loadedSizeNow - comms.resumeFileSize) > 2) {
    findSourceNote += "<br/><small><b>Note:</b> the editor's copy of this file is a different size than the recorded run's \u2014 it was likely re-saved or regenerated since the stop, so its lines may not match the recorded ones. To search the copy in the editor instead: <button type='button' onclick='resumeSearchLoadedFile()'>Search the loaded file</button></small>";
  }
  var guidedDialog = Metro.dialog.create({
    clsDialog: 'dark',
    title: "<i class='fas fa-history'></i> Resume interrupted job",
    content: "<p><b>" + fileName + "</b> stopped at executed line <b>" + executed + "</b> of <b>" + total + "</b>. Five short steps, then one button:</p>" +
      domainBlock +
      assignBlock +
      "<div style='border: 2px solid #c0392b; padding: 8px; margin-bottom: 8px;'><b>Step 1 — Re-home the machine.</b> After a stop, reset or power loss the controller has lost its position; the pickup line on its own does not restore it. <button type='button' onclick='resumeGuidedHome()'>Home the machine now</button><br/>" +
      "<input type='checkbox' id='resumeStepHome' /> <label for='resumeStepHome'>The machine has been homed since the stop</label></div>" +
      "<div style='border: 2px solid #2980b9; padding: 8px; margin-bottom: 8px;'><b>Step 2 — Work zeros.</b> Your work zeros are saved in the controller — <b>do NOT re-zero</b>. Re-zero Z only if you changed the tool, and leave XY exactly as it was.<br/>" +
      "<input type='checkbox' id='resumeStepZeros' /> <label for='resumeStepZeros'>Understood — zeros untouched (Z re-zeroed only if I changed the tool)</label></div>" +
      "<div style='border: 2px solid #16a085; padding: 8px; margin-bottom: 8px;'><b>Step 3 — Find the line from the piece.</b> Recorded stop point wrong or missing? Move the carriage by hand (or jog) until the tool sits where the cut visibly stopped on the piece, then let the program find the line for that spot — the line it finds fills in the pickup line in Step 4:" + findSourceNote + "<br/>" +
      "<button type='button' onclick='resumeFindLineFromPosition()'>Find line from current position</button>" +
      "<div id='resumeFindResults' style='margin-top: 6px;'></div></div>" +
      "<div style='border: 2px solid #27ae60; padding: 8px;'><b>Step 4 — Pickup line.</b><br/>" +
      "<label for='resumeLineInput'>Pick up from line:</label> " +
      "<input type='number' id='resumeLineInput' value='" + executed + "' min='1' step='1' style='width: 110px;' oninput='resumeGuidedLineChanged(" + executed + ")' /> " +
      "<small>(the recorded stop line — the job restarts <b>10 lines earlier</b> than the number entered, so the tool re-cuts a short overlap instead of leaving a gap at the seam; type a lower number to back up further)</small>" +
      "<p id='resumeOverrideBlock' style='display: none; border: 2px solid #e67e22; padding: 8px;'><b>&#9888; That line is past the recorded stop point (" + executed + ").</b> The tool has not cut there yet — starting there would skip uncut material.<br/>" +
      "<input type='checkbox' id='resumeOverrideCheck' /> <label for='resumeOverrideCheck'><b>I understand — start at my line anyway</b></label></p></div>" +
      "<div style='border: 2px solid #8e44ad; padding: 8px; margin-top: 8px;'><b>Step 5 — Stopping point \u2014 check the pickup against the piece.</b><br/>" +
      "Approx. tool position at the line above: <b id='resumePointText'>\u2026</b><br/>" +
      "<button type='button' id='resumePointMoveBtn' onclick='resumeMoveToPoint()'>Lift Z, move X/Y to this point</button> " +
      "<small>Lifts Z to the file's safe height first, then moves <b>X, then Y</b> \u2014 axis by axis. Z is never lowered, so you can see whether this line matches where the cut stopped.</small></div>" +
      "<p>On resume, the tool re-enters at the <b>last safe retract</b> at or before the pickup line: spindle and feed are restored, Z lifts to the file's safe height, then it moves <b>X, then Y, then Z down</b> — axis by axis — and the program continues from there. If the pass ran a long way without lifting the tool, there may be no retract near the pickup; then it re-enters <b>the groove it already cut</b> at the pickup line instead, feeding Z down into the open groove rather than re-cutting the whole pass.</p>" +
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
          if (isNaN(typed)) {
            typed = executed;
          }
          var overrideOn = false;
          if (!err && typed > executed) {
            var overrideBox = document.getElementById('resumeOverrideCheck');
            if (!overrideBox || !overrideBox.checked) {
              err = 'That pickup line is past the recorded stop point — tick "I understand — start at my line anyway", or lower the line.';
            } else {
              overrideOn = true;
            }
          }
          if (err) {
            // No js-dialog-close on this action: the dialog stays open
            // and the problem is spelled out inline instead.
            $('#resumeGuidedError').text(err);
            return;
          }
          // Dennis's spec (Dec 7 2026): subtract 10 lines from the
          // entered pickup line before planning the resume, so the
          // restart re-cuts a short overlap. The backend then still
          // drops back to the last safe retract at or before that line.
          // An override sends the typed line as-is: the operator chose
          // that exact line on purpose, and the backend honors it.
          var pickup = overrideOn ? typed : Math.max(1, Math.min(typed, executed) - 10);
          // Start the job clock for this resumed run segment, exactly as
          // runJobFile() in main.js does for a fresh job. Without this the
          // Elapsed box (and the ETA pace calibration) never populate on a
          // resumed job: both read the page-global lastJobStartTime, which
          // only the fresh-job path was setting. (Fix, Dec 8 2026.)
          lastJobStartTime = new Date().getTime();
          if (typeof sblViewerJobStarted === 'function') { sblViewerJobStarted(); }
          socket.emit('resumeLastJob', {
            lineNumber: pickup,
            override: overrideOn,
            // Per-file banks (websocket-v14): pass the loaded file's
            // identity so a legacy keyless bank adopts it on resume.
            fileName: (typeof loadedFileName !== 'undefined') ? loadedFileName : '',
            fileSize: (typeof loadedFileSize !== 'undefined') ? loadedFileSize : 0
          });
          Metro.dialog.close(guidedDialog);
        }
      },
      {
        caption: "Cancel",
        cls: "js-dialog-close",
        onclick: function() {
          //
        }
      }
    ]
  });
  resumeGuidedDialogEl = guidedDialog;
  setTimeout(function() {
    resumePointLineChanged();
  }, 50);
}

// Guided-resume helpers (websocket-v16).
function resumeGuidedHome() {
  sendGcode('$H');
  var homeBox = document.getElementById('resumeStepHome');
  if (homeBox) {
    // Homing takes a few seconds; tick the box for the operator once
    // the command is on its way — they still watch it complete.
    setTimeout(function() {
      homeBox.checked = true;
    }, 500);
  }
}

function resumeGuidedLineChanged(executed) {
  resumePointLineChanged();
  var typed = parseInt($('#resumeLineInput').val(), 10);
  var block = document.getElementById('resumeOverrideBlock');
  if (!block) {
    return;
  }
  if (!isNaN(typed) && typed > executed) {
    block.style.display = 'block';
  } else {
    block.style.display = 'none';
    var overrideBox = document.getElementById('resumeOverrideCheck');
    if (overrideBox) {
      overrideBox.checked = false;
    }
  }
}

// --- Stopping point + reverse lookup (websocket-v18, Dec 11 2026) ----
// v2.0.2: the Resume dialog shows the approximate tool position for
// the pickup line and can drive the carriage there (Z lifted, X then
// Y, Z never lowered) so the operator can match the line to the
// visible cut boundary. The reverse lookup takes the live work
// position and asks the server which line(s) of the banked queue end
// there — for when the recorded stop point is wrong or missing.
var resumeDialogExecuted = 0;
var resumeDialogSource = 'bank'; // 'bank' = recorded queue; 'manual' = loaded file prepared for a no-record resume (v2.0.4)
var resumeManualMeta = null;
var resumeManualPreparing = false;
var resumePointLast = null;
var resumePointTimer = null;

function resumePointFmt(v) {
  return (typeof v === 'number') ? String(Math.round(v * 10000) / 10000) : '?';
}

function resumePointLineChanged() {
  if (resumePointTimer) {
    clearTimeout(resumePointTimer);
  }
  resumePointTimer = setTimeout(function() {
    var input = document.getElementById('resumeLineInput');
    if (!input) {
      return;
    }
    var typed = parseInt(input.value, 10);
    if (isNaN(typed)) {
      return;
    }
    socket.emit('resumePointAtLine', {
      line: typed,
      source: resumeDialogSource
    });
  }, 250);
}

function resumePointUpdateMoveBtn() {
  var btn = document.getElementById('resumePointMoveBtn');
  if (!btn) {
    return;
  }
  var comms = (typeof laststatus !== 'undefined' && laststatus && laststatus.comms) ? laststatus.comms : {};
  var okToMove = !!(resumePointLast && !resumePointLast.error && comms.connectionStatus >= 1 && comms.connectionStatus != 3);
  btn.disabled = !okToMove;
}

function resumeMoveToPoint() {
  var pt = resumePointLast;
  if (!pt || pt.error) {
    return;
  }
  var comms = (typeof laststatus !== 'undefined' && laststatus && laststatus.comms) ? laststatus.comms : {};
  if (!(comms.connectionStatus >= 1) || comms.connectionStatus == 3) {
    printLog("<span class='fg-red'>[ Stopping Point ]</span><span class='fg-darkGray'> Not moving: the machine must be connected and no job running.</span>");
    return;
  }
  if (pt.safeZ === null || pt.safeZ === undefined) {
    Metro.dialog.create({
      title: "<i class='fas fa-exclamation-triangle'></i> No safe height known",
      content: "<p>The file shows no retract height at or before line <b>" + pt.line + "</b>, so there is no proven-safe Z to lift to. <b>Not moving.</b> Pick a later line, or move the carriage by hand.</p>",
      actions: [{
        caption: "Close",
        cls: "js-dialog-close",
        onclick: function() {}
      }]
    });
    return;
  }
  var unitWord = (pt.units === 20) ? 'inch' : 'mm';
  Metro.dialog.create({
    title: "<i class='fas fa-crosshairs'></i> Move to the stopping point?",
    content: "<p>Lift Z to <b>" + resumePointFmt(pt.safeZ) + "</b>, then move <b>X to " + resumePointFmt(pt.x) + "</b>, then <b>Y to " + resumePointFmt(pt.y) + "</b> (" + unitWord + ", work coordinates, line " + pt.line + ").</p><p>Z will <b>not</b> be lowered — the tool stays at safe height so you can compare the spot with the cut on the piece.</p>",
    actions: [{
        caption: "Move",
        cls: "alert",
        onclick: function() {
          var g = (pt.units === 20 ? 'G20' : 'G21') + "\n" +
            "G90\n" +
            "G0 Z" + resumePointFmt(pt.safeZ) + "\n" +
            "G0 X" + resumePointFmt(pt.x) + "\n" +
            "G0 Y" + resumePointFmt(pt.y);
          sendGcode(g);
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

function resumeFindLineFromPosition() {
  var results = document.getElementById('resumeFindResults');
  var pos = (typeof laststatus !== 'undefined' && laststatus && laststatus.machine && laststatus.machine.position) ? laststatus.machine.position.work : null;
  if (!pos) {
    if (results) {
      results.innerHTML = 'No live position yet — connect to the machine first.';
    }
    return;
  }
  if (results) {
    results.innerHTML = (resumeDialogSource === 'manual' ? "Searching the loaded file's lines" + ((resumeManualMeta && resumeManualMeta.fileName) ? " (" + resumeManualMeta.fileName + ")" : "") : "Searching the recorded run's lines (not the file in the editor)") + ' for work position X ' + pos.x.toFixed(2) + ' &nbsp;Y ' + pos.y.toFixed(2) + ' &nbsp;Z ' + pos.z.toFixed(2) + ' (mm) &hellip;';
  }
  socket.emit('resumeFindLine', {
    x: pos.x,
    y: pos.y,
    z: pos.z,
    source: resumeDialogSource
  });
}

function resumePickFoundLine(line) {
  var input = document.getElementById('resumeLineInput');
  if (!input) {
    return;
  }
  input.value = line;
  resumeGuidedLineChanged(resumeDialogExecuted);
  resumePointLineChanged();
}

// --- Startup recovery prompt (websocket-v16, Restart Redesign) -------
// Dennis's design, Dec 9 2026: "The program should ask, and the program
// should remember." When the app connects and an unfinished job exists
// (server publishes it as status.comms.resumeRecovery), the program
// asks first — no file hunting, no line numbers to remember.
var resumePromptShown = false;
var resumePromptDismissed = false; // "Not now" — this page session only
var resumeGuidedPendingKey = null; // shelved bank promoted from the prompt

var resumeGuardBypass = false; // set by the wrong-file warning's "resume anyway"
var resumeGuidedDialogEl = null; // the open guided dialog (amend 21), so the loaded-file search can close it first

// Amend 21 (v3.6.0): the guided dialog's "Search the
// loaded file" door. The editor holds a file that is
// NOT the recorded run's (a different name, or the
// same name re-saved at a different size): prepare
// that loaded copy and continue in the manual
// dialog, whose find searches the LOADED file's
// lines and whose pickup is built from the line
// found there. The guided dialog closes first --
// the two dialogs share element ids (resumeLineInput
// and friends), and the manual one must own them.
function resumeSearchLoadedFile() {
  var name = '';
  try {
    name = (typeof loadedFileName !== 'undefined' && loadedFileName) ? String(loadedFileName) : '';
  } catch (loadedNameErr2) {}
  if (resumeGuidedDialogEl) {
    try {
      Metro.dialog.close(resumeGuidedDialogEl);
    } catch (closeErr) {}
    resumeGuidedDialogEl = null;
  }
  prepareManualResume(name);
}

// Warning 1: Resume Job opened but the program has NO recorded stop
// (Dennis, Dec 9 2026: "hey we didn't record this — are you sure this
// is the file?"). There is nothing to resume from; offer the recorded
// jobs picker if any exist, else just say so plainly.
function showNoRecordedStopWarning(loadedNow, comms) {
  var fileBit = loadedNow ? " for <b>" + loadedNow + "</b>" : "";
  var hasList = comms && comms.resumeRecoveryList && comms.resumeRecoveryList.length > 0;
  var actions = [];
  if (loadedNow) {
    actions.push({
      caption: "Yes \u2014 use this file",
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
      "<p><b>Are you sure this is the file you meant?</b> If it is, choose <b>Yes \u2014 use this file</b>: the program prepares the loaded copy and walks you through a manual pickup \u2014 home the machine, keep your work zeros, then choose the pickup line or find it from where the cut stopped. Nothing runs until you confirm the pickup.</p>",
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
  printLog("<span class='fg-orange'>[ Manual Resume ]</span><span class='fg-darkGray'> Preparing the loaded file for a manual pickup\u2026</span>");
}

function showManualResumeDialog() {
  resumeDialogSource = 'manual';
  var meta = resumeManualMeta || {};
  var fileName = meta.fileName || 'the loaded file';
  var total = meta.total || 0;
  resumeDialogExecuted = total; // no recorded stop: any line up to the end of the file may be chosen
  var manualDialog = Metro.dialog.create({
    clsDialog: 'dark',
    title: "<i class='fas fa-history'></i> Manual resume \u2014 no recorded stop",
    content: "<p><b>" + fileName + "</b> has no recorded stop on this computer. You confirmed this is the file. The program prepared <b>" + total + "</b> executable lines from the loaded copy \u2014 <b>nothing has run yet</b>.</p>" +
      "<div style='border: 2px solid #c0392b; padding: 8px; margin-bottom: 8px;'><b>Step 1 \u2014 Re-home the machine.</b> After a stop, reset or power loss the controller has lost its position. <button type='button' onclick='resumeGuidedHome()'>Home the machine now</button><br/>" +
      "<input type='checkbox' id='resumeStepHome' /> <label for='resumeStepHome'>The machine has been homed since the stop</label></div>" +
      "<div style='border: 2px solid #2980b9; padding: 8px; margin-bottom: 8px;'><b>Step 2 \u2014 Work zeros.</b> Your work zeros are saved in the controller \u2014 <b>do NOT re-zero</b>. Re-zero Z only if you changed the tool, and leave XY exactly as it was.<br/>" +
      "<input type='checkbox' id='resumeStepZeros' /> <label for='resumeStepZeros'>Understood \u2014 zeros untouched (Z re-zeroed only if I changed the tool)</label></div>" +
      "<div style='border: 2px solid #16a085; padding: 8px; margin-bottom: 8px;'><b>Step 3 \u2014 Find the line from the piece.</b> Move the carriage by hand (or jog) until the tool sits where the cut visibly stopped, then let the program find the line for that spot \u2014 the line it finds fills in the pickup line in Step 4:<br/><small>This search runs over the <b>loaded file</b> \u2014 the lines prepared from the copy you just confirmed.</small><br/>" +
      "<button type='button' onclick='resumeFindLineFromPosition()'>Find line from current position</button>" +
      "<div id='resumeFindResults' style='margin-top: 6px;'></div></div>" +
      "<div style='border: 2px solid #27ae60; padding: 8px;'><b>Step 4 \u2014 Pickup line.</b> Type the line where the cut stopped, or use the line found in Step 3.<br/>" +
      "<label for='resumeLineInput'>Pick up from line:</label> " +
      "<input type='number' id='resumeLineInput' min='1' step='1' style='width: 110px;' oninput='resumeManualLineChanged()' /> " +
      "<small>(the job restarts <b>10 lines earlier</b> than the number entered, so the tool re-cuts a short overlap instead of leaving a gap at the seam)</small></div>" +
      "<div style='border: 2px solid #8e44ad; padding: 8px; margin-top: 8px;'><b>Step 5 \u2014 Stopping point \u2014 check the pickup against the piece.</b><br/>" +
      "Approx. tool position at the line above: <b id='resumePointText'>choose a line first</b><br/>" +
      "<button type='button' id='resumePointMoveBtn' onclick='resumeMoveToPoint()'>Lift Z, move X/Y to this point</button> " +
      "<small>Lifts Z to the file's safe height first, then moves <b>X, then Y</b> \u2014 axis by axis. Z is never lowered, so you can see whether this line matches where the cut stopped.</small></div>" +
      "<p>On resume, the tool re-enters at the <b>last safe retract</b> at or before the pickup line: spindle and feed are restored, Z lifts to the file's safe height, then it moves <b>X, then Y, then Z down</b> \u2014 axis by axis \u2014 and the program continues from there. If the pass ran a long way without lifting the tool, it re-enters <b>the groove it already cut</b> at the pickup line instead.</p>" +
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
            err = 'Step 4: enter the pickup line, or use "Find line from current position" in Step 3 and click a match.';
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
          if (typeof sblViewerJobStarted === 'function') { sblViewerJobStarted(); }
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
}

// Warning 2: a stop IS recorded, but for a different file than the
// one loaded now (Dennis, Dec 9 2026: "are you sure this is the file
// and this is the line?").
function showWrongFileWarning(loadedNow, bankName, executed, total, comms) {
  var wrongFileDialog = Metro.dialog.create({
    clsDialog: 'dark',
    title: "<i class='fas fa-exclamation-triangle'></i> Different file",
    content: "<p style='font-size: 1.1em;'>The recorded stop belongs to <b>" + bankName + "</b> — stopped at line <b>" + executed + "</b> of <b>" + total + "</b>.</p>" +
      "<p>The file loaded now is <b>" + loadedNow + "</b>, and we have no recorded stop for it.</p>" +
      "<p><b>Are you sure this is the file, and that is the line?</b> Resuming the recorded job will run " + bankName + ", not the file on screen. Or use the loaded file instead: the program prepares <b>" + loadedNow + "</b>, you jog to where the cut stopped in it, and the pickup is found in that file and built from the line found there.</p>",
    actions: [{
        caption: "Resume the recorded job anyway",
        cls: "alert",
        onclick: function() {
          resumeGuardBypass = true;
          resumeInterruptedJob();
        }
      },
      {
        // Amend 21 (v3.6.0): the loaded file is a
        // first-class resume source -- a position
        // is a position, whatever file is loaded.
        // Prepare the loaded copy and continue in
        // the manual dialog, whose find searches
        // ITS lines.
        caption: "Use the loaded file instead",
        cls: "success",
        onclick: function() {
          Metro.dialog.close(wrongFileDialog);
          prepareManualResume(loadedNow);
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

function maybeShowResumeRecovery(status) {
  if (!status || !status.comms) {
    return;
  }
  var comms = status.comms;
  // A bank promoted from the prompt becomes the active offer: open the
  // guided dialog for it as soon as it lands.
  if (resumeGuidedPendingKey && comms.resumeAvailable && comms.connectionStatus != 3 && comms.connectionStatus >= 1) {
    resumeGuidedPendingKey = null;
    resumeInterruptedJob();
    return;
  }
  if (resumePromptShown || resumePromptDismissed) {
    return;
  }
  if (comms.connectionStatus < 1 || comms.connectionStatus == 3) {
    return; // wait until connected, and never interrupt a running job
  }
  var cand = comms.resumeRecovery;
  if (!cand) {
    return;
  }
  var cands = (comms.resumeRecoveryList && comms.resumeRecoveryList.length) ? comms.resumeRecoveryList : [cand];
  resumePromptShown = true;
  showResumeRecoveryPrompt(cands, comms.resumeRecovered);
}

// SBL v3.0: say which line numbers a recovery candidate carries,
// and whether the banked job belongs to a Project step.
function resumeRecoveryDomainNote(cand) {
  if (cand && cand.lineDomain === 'queue') {
    return "<br/><small>Line numbers count the resumed run's queue" + (cand.originFileName ? " (original file: " + cand.originFileName + ")" : "") + " \u2014 not the original file's lines.</small>";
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

function showResumeRecoveryPrompt(cands, recoveredNote) {
  if (!Array.isArray(cands)) {
    cands = [cands];
  }
  var note = recoveredNote ? "<p><i class='fas fa-medkit'></i> " + recoveredNote + "</p>" : "";
  // Dennis, Dec 9 2026: pick the job from a dropdown. One job = the
  // simple layout; several = a select listing each job with its stop
  // point, and the detail line follows the selection.
  var picker = "";
  if (cands.length > 1) {
    var opts = "";
    for (var i = 0; i < cands.length; i++) {
      var c = cands[i];
      opts += "<option value='" + i + "'>" + c.fileName + " — stopped at line " + c.executed + " of " + c.total + " (" + (c.pct || 0) + "% done)</option>";
    }
    picker = "<p><select id='resumeRecoverySelect' class='input' style='width: 100%;'>" + opts + "</select></p>";
  }
  var first = cands[0];
  var promptDialog = Metro.dialog.create({
    clsDialog: 'dark',
    title: "<i class='fas fa-history'></i> Unfinished job",
    content: "<p style='font-size: 1.15em;'>You have " + (cands.length > 1 ? "<b>" + cands.length + " unfinished jobs</b>." : "an unfinished job — <b>" + first.fileName + "</b>.") + "</p>" +
      picker +
      "<p id='resumeRecoveryDetail'>It stopped at line <b>" + first.executed + "</b> of <b>" + first.total + "</b> (" + (first.pct || 0) + "% done).</p>" +
      resumeRecoveryDomainNote(first) +
      resumeRecoveryProjectNote() +
      note +
      "<p><b>Do you wish to resume a job?</b></p>",
    actions: [{
        caption: "Yes — resume this job",
        cls: "alert",
        onclick: function() {
          var cand = selectedRecoveryCandidate(cands);
          Metro.dialog.close(promptDialog);
          if (cand.source === 'shelved') {
            // Promote the shelved bank to the active bank; the status
            // loop opens the guided dialog when it lands.
            resumeGuidedPendingKey = cand.fileKey;
            socket.emit('resumeSelectBank', {
              fileName: cand.fileName,
              fileSize: cand.fileSize || 0
            });
          } else {
            resumeInterruptedJob();
          }
        }
      },
      {
        caption: "Not now",
        cls: "js-dialog-close",
        onclick: function() {
          resumePromptDismissed = true;
        }
      },
      {
        caption: "Discard job",
        cls: "",
        onclick: function() {
          var cand = selectedRecoveryCandidate(cands);
          Metro.dialog.close(promptDialog);
          confirmDiscardRecovery(cand);
        }
      }
    ]
  });
  var sel = document.getElementById('resumeRecoverySelect');
  if (sel) {
    sel.onchange = function() {
      var cand = cands[parseInt(sel.value, 10) || 0];
      var detail = document.getElementById('resumeRecoveryDetail');
      if (cand && detail) {
        detail.innerHTML = "It stopped at line <b>" + cand.executed + "</b> of <b>" + cand.total + "</b> (" + (cand.pct || 0) + "% done)." + resumeRecoveryDomainNote(cand);
      }
    };
  }
}

function selectedRecoveryCandidate(cands) {
  var sel = document.getElementById('resumeRecoverySelect');
  var idx = sel ? (parseInt(sel.value, 10) || 0) : 0;
  return cands[idx] || cands[0];
}

function confirmDiscardRecovery(cand) {
  Metro.dialog.create({
    clsDialog: 'dark',
    title: "<i class='fas fa-trash'></i> Discard this job?",
    content: "<p>Throw away the saved position for <b>" + cand.fileName + "</b> (stopped at line " + cand.executed + " of " + cand.total + ")?</p>" +
      "<p>It will not be offered again.</p>",
    actions: [{
        caption: "Discard it",
        cls: "js-dialog-close alert",
        onclick: function() {
          resumePromptDismissed = true;
          if (typeof laststatus !== 'undefined' && laststatus && laststatus.comms) {
            laststatus.comms.resumeRecovery = null;
          }
          if (cand.source === 'shelved') {
            socket.emit('resumeDiscardBankByKey', {
              fileKey: cand.fileKey
            });
          } else {
            socket.emit('resumeDiscardBank');
            if (typeof laststatus !== 'undefined' && laststatus && laststatus.comms) {
              laststatus.comms.resumeAvailable = false;
            }
          }
        }
      },
      {
        caption: "Keep it",
        cls: "js-dialog-close",
        onclick: function() {
          //
        }
      }
    ]
  });
}
// --- end startup recovery prompt (websocket-v16) -----------------------

// Helpers for the "This bank belongs to:" control in the dialog above
// (websocket-v15). The picked file is only READ for its name + size
// (browser File object) - it is NOT loaded into the editor and NOT run.
// The size read here is the same File.size the load path keys banks on,
// so the assigned key matches the return-offer when the file is loaded
// for real later.
var resumeAssignPicked = null;

function resumeAssignBrowse() {
  var picker = document.getElementById('resumeAssignFile');
  if (picker) {
    picker.click();
  }
}

function resumeAssignFileChosen(input) {
  if (input && input.files && input.files.length > 0) {
    var pickedFile = input.files[0];
    resumeAssignPicked = {
      name: pickedFile.name,
      size: pickedFile.size
    };
    var nameBox = document.getElementById('resumeAssignName');
    if (nameBox) {
      nameBox.value = pickedFile.name;
    }
    var msg = document.getElementById('resumeAssignMsg');
    if (msg) {
      msg.innerHTML = "Selected <b>" + pickedFile.name + "</b> (" + pickedFile.size + " bytes) - press <b>Assign</b> to save the bank under this file.";
    }
  }
}

function resumeAssignConfirm() {
  var nameBox = document.getElementById('resumeAssignName');
  var msg = document.getElementById('resumeAssignMsg');
  var name = nameBox ? nameBox.value.replace(/^\s+|\s+$/g, '') : '';
  var size = 0;
  if (resumeAssignPicked && resumeAssignPicked.name === name) {
    size = resumeAssignPicked.size || 0;
  }
  if (!name) {
    if (msg) {
      msg.innerHTML = "<span style='color: #c0392b;'><b>Type a file name or Browse to one first.</b></span>";
    }
    return;
  }
  socket.emit('resumeAssignBank', {
    fileName: name,
    fileSize: size
  });
  // Optimistic local update so the identity is usable at once; the next
  // status broadcast from the server confirms the same values.
  if (typeof laststatus !== 'undefined' && laststatus && laststatus.comms) {
    laststatus.comms.resumeFileName = name;
    laststatus.comms.resumeFileSize = size > 0 ? size : null;
    laststatus.comms.resumeFileKey = name + '|' + (size > 0 ? String(Math.floor(size)) : 'nosize');
  }
  if (msg) {
    msg.innerHTML = "<span style='color: #27ae60;'><b>Bank assigned to " + name + "</b>" + (size > 0 ? " (" + size + " bytes)" : "") + ". You can close this dialog, run other files, and come back to this job by loading that file.</span>";
  }
  resumeAssignPicked = null;
}
