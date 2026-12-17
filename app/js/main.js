var gcode;
var loadedFileName = "";
var loadedFileSize = 0; // bytes, when the load path knows it (per-file resume banks, main-v5)
var editor;
var isJogWidget = false;
var lastJobStartTime = false;

// Disable global Right-click menu, so we can implement UI right click menus
document.addEventListener("contextmenu", function(e) {
  e.preventDefault();
}, false);

// SBL build label (Dec 8 2026): persistent header identity for Dennis's
// build. Upstream setWindowTitle() overwrote the header span with the
// stock driver version (" v1.0.390 / connected to COM5"), wiping the
// rebrand from the static HTML at runtime. The label is now a constant
// that leads every composed title.
var SBL_BUILD_LABEL = "SBL Mission Control v3.6.2";

// --- Loaded-file line count (main-v9, Dec 9 2026) BEGIN --------------
// Pure line counter for the loaded-file "Lines:" readout, which is now
// surfaced at LOAD time (bottom of the DRO panel, under the job-time
// boxes) so the operator can verify the job size before running.
// Semantics match a text editor / ReadLine loop: every '\n' ends a
// line, and a final line without a trailing newline still counts.
function countGcodeLines(text) {
  if (!text) {
    return 0;
  }
  var n = 0;
  var idx = 0;
  while ((idx = text.indexOf('\n', idx)) !== -1) {
    n++;
    idx++;
  }
  if (text.charCodeAt(text.length - 1) !== 10) {
    n++;
  }
  return n;
}
// --- Loaded-file line count (main-v9, Dec 9 2026) END ----------------

function updateLoadedFileLines(text) {
  var n = countGcodeLines(text || '');
  $('.linesBox').html('Lines: ' + n.toLocaleString('en-US'));
}

function setWindowTitle(status) {

  var string = SBL_BUILD_LABEL

  if (loadedFileName.length > 0) {
    string += " / " + loadedFileName
  }

  if (!nostatusyet && laststatus.comms.interfaces.activePort) {
    string += " / Connected to " + laststatus.comms.interfaces.activePort
  }

  $('#windowtitle').html(string)
  document.title = string

}


function getReleaseStats() {
  var url = "https://api.github.com/repos/OpenBuilds/OpenBuilds-CONTROL/releases/latest";
  $.getJSON(url, function(data) {
    console.log(data)
    var assets = data.assets;
    var downloadCount = 0
    for (i = 0; i < assets.length; i++) {
      if (assets[i].name.indexOf("exe") != -1) {
        downloadCount = downloadCount + assets[i].download_count;
      }
      if (assets[i].name.indexOf("dmg") != -1) {
        downloadCount = downloadCount + assets[i].download_count;
      }
      if (assets[i].name.indexOf("zip") != -1) {
        downloadCount = downloadCount + assets[i].download_count;
      }
      if (assets[i].name.indexOf("AppImage") != -1) {
        downloadCount = downloadCount + assets[i].download_count;
      }
    }
    console.log("Latest version has already been installed " + downloadCount + " times")
    $("#releaseStats").html(downloadCount)
    $("#releaseDate").html(data.published_at.split("T")[0])
  });

}


function getChangelog() {

  // Splash Screen Begin

  $("#changelog").empty()
  var template2 = `<ul>`
  $.get("https://raw.githubusercontent.com/OpenBuilds/OpenBuilds-CONTROL/master/CHANGELOG.txt?date=" + new Date().getTime(), function(data) {
    var lines = data.split('\n');
    if (lines.length < 12) {
      var count = lines.length - 1
    } else {
      var count = 12
    }
    for (var line = 0; line < count - 1; line++) {
      template2 += '<li>' + lines[line] + '</li>'
    }
    template2 += `</ul>`
    $("#changelog").html(template2);

    // Update Dialog
    var template3 = `<h6>Changelog:</h6> <hr> <ul>`
    for (var line = 0; line < 5; line++) {
      template3 += '<li>' + lines[line] + '</li>'
    }
    template3 += `</ul>`

    $("#changelogupdate").html(template3);


  });
}

$(document).ready(function() {

  $('#openbuildslogosplash').fadeIn(100);
  // SBL (main-v7, Dec 8 2026): animated splash timing. When the
  // logo video (app-index-v21) plays, the splash stays up for the
  // animation and fades out on the video's 'ended' event (plus the
  // usual 500 ms fade). Three safety nets keep the splash from ever
  // hanging the app: clicking it skips immediately; a 10 s hard
  // timeout fades it no matter what; and if the video errors or
  // cannot play, the static logo takes over with the main-v4 timing
  // (100 ms fade-in, 2000 ms hold, 500 ms fade-out at 2100 ms).
  // SBL (main-v21, v3.1.5, Dec 12 2026): the intro lasts as long
  // as the thunder (Dennis's rule) -- see the thunder block
  // below. Whenever the sound is present, the thunder-driven
  // dismissal supersedes both the video's 'ended' hold and the
  // 2100 ms static fallback.
  var splashDismissed = false;
  var splashFallbackTimer = null;
  var splashHardTimer = null;
  var splashVideo = document.getElementById('sblsplashvideo');
  var splashImg = document.getElementById('sblsplashimg');

  // SBL (main-v18, v3.1.2, Dec 12 2026): lightning crack on the
  // splash intro -- Dennis's order, and his volume ruling is
  // "hit it hard". It plays ONCE, as the splash appears: the jog
  // window is created with autoplayPolicy
  // 'no-user-gesture-required' (index-v29), so no click is
  // needed. Playback is fire-and-forget end to end -- the Audio
  // construction, the play() promise, and the dismiss-time pause
  // below are each guarded, so a missing audio device or a
  // blocked play can never delay or block the splash dismissal
  // or app startup.
  // SBL (main-v21, v3.1.5, Dec 12 2026): the sound is now a REAL
  // recording -- a close strike with a rolling rumble, public
  // domain (stephan via PDSounds / Wikimedia Commons; see
  // src/sbl-thunder-credits.txt) -- replacing the synthesized
  // strike (gen-thunder.py, retired) that Dennis rejected as
  // "a snare drum for 1 second". It is mastered with headroom
  // (peak -3 dB), not hot. And per Dennis's rule the SPLASH
  // INTRO LASTS AS LONG AS THE THUNDER: the dismissal is
  // scheduled from the file's own length (SBL_THUNDER_INTRO_MS,
  // refined from the Audio element's duration when its metadata
  // lands), so the splash never cuts the sound off and never
  // lingers past it. Dennis's sync rule (18:56 EST): the
  // lightning strike VISUAL hits at the exact moment the
  // thunder CRACKS -- the flash overlay (#sblboltflash in the
  // splash markup) fires SBL_THUNDER_CRACK_MS after the sound
  // starts, the measured crack onset of the shipped recording,
  // so sight and sound land together.
  // SBL (main-v23, v3.1.6, Dec 12 2026): the recording is now
  // Dennis's own pick from three auditions -- candidate 3, the
  // "classic tearing crackle" ("R30-30-Classic Thunder Clap"
  // by craigsmith, Freesound #486275, CC0; see
  // src/sbl-thunder-credits.txt). The v3.1.5 stephan recording
  // was "kinda lame" -- too much rain wash, not hard enough.
  // The new clip is 6.00 s, so the splash lasts 6.00 s, and
  // its crack lands 270 ms in, so the flash fires at 270 ms.
  // (Prepared from Freesound's HQ preview stream: the
  // original WAV download is login-gated.)
  var splashThunder = null;
  var splashThunderPlayed = false;
  var splashThunderTimer = null;
  var splashBoltTimer = null;
  // Measured length of the shipped sbl-thunder.wav. The
  // loadedmetadata refinement in armThunderDismiss replaces it
  // with the Audio element's own duration when that lands.
  var SBL_THUNDER_INTRO_MS = 6000;
  // SBL (main-v34, v3.1.17, Dec 13 2026): Dennis's ruling --
  // once the audio stops, the splash holds another two
  // seconds, then goes into the program. Dismissal is keyed
  // to the audio's own 'ended' event (below); the
  // duration-based timer remains as a backstop at
  // duration + linger in case 'ended' never fires.
  var SBL_THUNDER_LINGER_MS = 2000;
  var splashThunderEnded = false;
  // Measured crack onset of the shipped sbl-thunder.wav: the
  // first sample reaching half the strike's peak lands 270 ms
  // in -- the abrupt crack of the vintage clap Dennis picked,
  // tearing into seconds of crackle behind it. The flash
  // fires there.
  var SBL_THUNDER_CRACK_MS = 270;
  try {
    splashThunder = new Audio('/img/sbl-thunder.wav');
    splashThunder.preload = 'auto';
    splashThunder.volume = 1.0;
  } catch (e) {
    splashThunder = null;
  }

  function fireBoltFlash() {
    // The strike, seen: a hard white flash the instant the
    // thunder cracks, decaying fast, with the short second
    // pulse of a real lightning strobe. Fully guarded -- a
    // missing overlay can never disturb the splash, and a
    // splash already dismissed (click-skip) never flashes.
    if (splashDismissed) {
      return;
    }
    var boltFlash = document.getElementById('sblboltflash');
    if (!boltFlash) {
      return;
    }
    try {
      boltFlash.style.transition = 'none';
      boltFlash.style.opacity = '0.85';
      void boltFlash.offsetWidth;
      boltFlash.style.transition = 'opacity 180ms ease-out';
      boltFlash.style.opacity = '0';
      setTimeout(function() {
        if (splashDismissed) {
          return;
        }
        try {
          boltFlash.style.transition = 'none';
          boltFlash.style.opacity = '0.45';
          void boltFlash.offsetWidth;
          boltFlash.style.transition = 'opacity 140ms ease-out';
          boltFlash.style.opacity = '0';
        } catch (e) {}
      }, 150);
    } catch (e) {}
  }

  function playSplashThunder() {
    if (splashThunderPlayed || !splashThunder) {
      return;
    }
    splashThunderPlayed = true;
    try {
      splashBoltTimer = setTimeout(fireBoltFlash, SBL_THUNDER_CRACK_MS);
    } catch (e) {}
    try {
      var thunderPromise = splashThunder.play();
      if (thunderPromise && typeof thunderPromise.catch === 'function') {
        thunderPromise.catch(function() {});
      }
    } catch (e) {}
  }

  playSplashThunder();

  function armThunderDismiss() {
    // Dennis's rule (v3.1.5): the splash intro lasts as long as
    // the thunder. Schedule the dismissal from the sound's own
    // length -- the Audio element's duration when its metadata
    // has landed, otherwise the measured length of the shipped
    // file. The thunder timer supersedes the 2100 ms static
    // fallback, which would cut a 5 s strike off mid-roll; if
    // the sound is missing entirely this never arms and the
    // old safety nets govern, exactly as before.
    if (splashThunderTimer || splashDismissed) {
      return;
    }
    var holdMs = SBL_THUNDER_INTRO_MS + SBL_THUNDER_LINGER_MS;
    if (splashThunder && isFinite(splashThunder.duration) && splashThunder.duration > 0) {
      holdMs = Math.round(splashThunder.duration * 1000) + SBL_THUNDER_LINGER_MS;
    }
    splashThunderTimer = setTimeout(dismissSplash, holdMs);
    if (splashFallbackTimer) {
      clearTimeout(splashFallbackTimer);
      splashFallbackTimer = null;
    }
  }

  if (splashThunder) {
    try {
      splashThunder.addEventListener('loadedmetadata', armThunderDismiss);
      splashThunder.addEventListener('ended', function() {
        // Dennis's v3.1.17 rule, keyed to the sound itself:
        // two seconds after the audio stops, into the program.
        splashThunderEnded = true;
        setTimeout(dismissSplash, SBL_THUNDER_LINGER_MS);
      });
    } catch (e) {}
    if (splashThunder.readyState >= 1) {
      armThunderDismiss();
    } else {
      setTimeout(armThunderDismiss, 300);
    }
  }

  function dismissSplash() {
    if (splashDismissed) {
      return;
    }
    splashDismissed = true;
    if (splashFallbackTimer) {
      clearTimeout(splashFallbackTimer);
      splashFallbackTimer = null;
    }
    if (splashHardTimer) {
      clearTimeout(splashHardTimer);
      splashHardTimer = null;
    }
    if (splashThunderTimer) {
      clearTimeout(splashThunderTimer);
      splashThunderTimer = null;
    }
    if (splashBoltTimer) {
      clearTimeout(splashBoltTimer);
      splashBoltTimer = null;
    }
    if (splashVideo) {
      try {
        splashVideo.pause();
      } catch (e) {}
    }
    if (splashThunder) {
      try {
        splashThunder.pause();
      } catch (e) {}
    }
    $('#splash').fadeOut(500);
  }

  function armStaticSplashFallback() {
    if (!splashFallbackTimer && !splashDismissed && !splashThunderTimer) {
      splashFallbackTimer = setTimeout(dismissSplash, 2100);
    }
  }

  function useVideoSplash() {
    if (splashDismissed) {
      return;
    }
    if (splashFallbackTimer) {
      clearTimeout(splashFallbackTimer);
      splashFallbackTimer = null;
    }
    if (splashVideo) {
      splashVideo.style.display = 'block';
    }
    if (splashImg) {
      splashImg.style.display = 'none';
    }
  }

  function useStaticSplash() {
    if (splashDismissed) {
      return;
    }
    if (splashVideo) {
      splashVideo.style.display = 'none';
    }
    if (splashImg) {
      splashImg.style.display = 'block';
    }
    armStaticSplashFallback();
  }

  armStaticSplashFallback();
  splashHardTimer = setTimeout(dismissSplash, 10000);
  $('#splash').on('click', dismissSplash);

  if (splashVideo) {
    splashVideo.addEventListener('playing', useVideoSplash);
    splashVideo.addEventListener('canplay', useVideoSplash);
    splashVideo.addEventListener('ended', function() {
      // SBL (main-v12, v2.0.5, Dec 11 2026): hold the finished logo
      // ~2 s before fading -- Dennis reported the splash was not
      // pausing on the logo at the end of the animation.
      // SBL (main-v34, v3.1.17, Dec 13 2026): when the thunder
      // sound is present, its 'ended' event governs dismissal
      // (audio end + 2 s) -- the video finishing must never
      // cut the splash short the way Dennis saw (~3 s).
      if (splashThunder && !splashThunderEnded) {
        return;
      }
      setTimeout(dismissSplash, 2000);
    });
    splashVideo.addEventListener('error', useStaticSplash, true);
    var splashSource = splashVideo.getElementsByTagName('source')[0];
    if (splashSource) {
      splashSource.addEventListener('error', useStaticSplash);
    }
    if (splashVideo.ended) {
      dismissSplash();
    } else if (splashVideo.error || splashVideo.networkState === 3) {
      useStaticSplash();
    } else if (splashVideo.readyState >= 3) {
      useVideoSplash();
    }
    if (!splashDismissed && !splashVideo.ended) {
      var splashPlayPromise = null;
      try {
        splashPlayPromise = splashVideo.play();
      } catch (e) {
        useStaticSplash();
      }
      if (splashPlayPromise && typeof splashPlayPromise.catch === 'function') {
        splashPlayPromise.catch(function() {
          useStaticSplash();
        });
      }
    }
  }

  initDiagnostics(); // run second time to ensure checkboxes are ticked

  if (!isJogWidget) {
    init3D();
  }

  // File Open Button compatible with Node 19+ dialogs

  if (navigator.userAgent.indexOf('Electron') >= 0) {
    console.log("Native Dialog Button Enabled")
    $("#openGcodeBtn").hide()
    $("#openGcodeBtnElectron19").show()
  } else {
    console.log("Native Dialog Button Disabled")
    $("#openGcodeBtn").show()
    $("#openGcodeBtnElectron19").hide()
  }



  if (typeof ace !== 'undefined') {
    editor = ace.edit("editor");
    editor.$blockScrolling = Infinity;
    editor.session.setMode("ace/mode/cncpro");
    editor.setTheme('ace/theme/sqlserver')
    // editor.setOption('printMarginColumn', 0)
    editor.setAutoScrollEditorIntoView(true);
    editor.session.setValue('; No GCODE yet - please Load a GCODE file from the Open GCODE button'); // from samplefile.js
    editor.setShowPrintMargin(false);
    editor.getSession().on('change', function() {
      // parseGcodeInWebWorker(editor.getValue())
    });

  }


  function setposition(e) {
    var bodyOffsets = document.body.getBoundingClientRect();
    tempX = e.pageX //- bodyOffsets.left;
    tempY = e.pageY;
    // console.log(tempX);
    var offset = $("#editorContextMenu").offset();
    $("#editorContextMenu").css({
      display: 'block',
      left: e.pageX,
      top: e.pageY
    });
  }

  if (editor) {
    editor.container.addEventListener("contextmenu", function(e) {
      setposition(e);
      e.preventDefault();
      $('.linenumber').html((editor.getSelectionRange().start.row + 1));
      // alert('success! - rightclicked line ' + (editor.getSelectionRange().start.row + 1));
    }, false);
  }


  var fileOpen = document.getElementById('file');
  if (fileOpen) {
    fileOpen.addEventListener('change', readFile, false);
  }


  $.get("/gcode").done(function(data) {
    // console.log(data.length)
    if (data.length > 2) {
      if (data.length > 10000000) {
        gcode = this.result
        editor.session.setValue("GCODE is too large (" + (data.length / 1024).toFixed(0) + "kB) to load into the GCODE Editor. \nIf you need to edit it inside CONTROL, please use a standalone text editing application and reload it ");
      } else {
        editor.session.setValue(data);
        gcode = false;
      }
      parseGcodeInWebWorker(data)
      updateLoadedFileLines(data);
      $('#controlTab').click()
      if (!webgl) {
        $('#gcodeviewertab').click();
      } else {
        $('#gcodeeditortab').click()
      }
      jobNeedsHoming();
    }

  });

  getChangelog()

  setInterval(function() {
    setWindowTitle();
  }, 1000)

  const element = new Image();
  Object.defineProperty(element, 'id', {
    get: function() {
      /* Call callback function here */
      socket.emit("maximize", true)
      console.log('%cSBL Mission Control Devtools', 'font-weight: bold; font-size: 20px;color: rgb(50,80,188); text-shadow: 1px 1px 0 rgb(0,00,39)');
      console.log('%c', 'font-weight: bold; font-size: 12px;color: black; ');
      console.log('%cGeneral: Check for any errors, messages as requested by our support team', 'font-weight: bold; font-size: 12px;color: black; ');
      console.log('%c', 'font-weight: bold; font-size: 12px;color: black; ');
      console.log('%cConsole Commands:', 'font-weight: bold; font-size: 12px;color: black; ');
      console.log('%cAccess the last received feedback data (positions', 'font-weight: bold; font-size: 12px;color: black; ');
      console.log('%coffsets, probes, comms, queues, etc )', 'font-weight: bold; font-size: 12px;color: black; ');
      console.log('%claststatus', 'font-weight: regular; font-size: 12px;color: black; ');
      console.log('%cAccess the Grbl Settings on the controller', 'font-weight: bold; font-size: 12px;color: black; ');
      console.log('%cgrblParams', 'font-weight: regular; font-size: 12px;color: black; ');
      console.log('%c; Clears the console screen', 'font-weight: bold; font-size: 12px;color: black; ');
      console.log('%cconsole.clear()', 'font-weight: regular; font-size: 12px;color: black; ');
      console.log('%c; Print a log entry/message to the Serial Log', 'font-weight: bold; font-size: 12px;color: black; ');
      console.log('%cprintLog("string")', 'font-weight: regular; font-size: 12px;color: black; ');
      console.log('%cAccess the running/last ran gcode via API', 'font-weight: bold; font-size: 12px;color: black; ');
      console.log('%c$.get("/gcode", function(data) { //do something with gcode data });', 'font-weight: regular; font-size: 12px;color: black; ');
      console.log('%c;  Send a job, ideal for macros, jobs. Can display a message when complete.', 'font-weight: bold; font-size: 12px;color: black; ');
      console.log('%c;  Set isJob to store for access via GET /gcode if needed', 'font-weight: bold; font-size: 12px;color: black; ');

      console.log('%csocket.emit("runJob", {', 'font-weight: regular; font-size: 12px;color: black; ');
      console.log('%c  data: gcode-commands,', 'font-weight: regular; font-size: 12px;color: black; ');
      console.log('%c  isJob: false,', 'font-weight: regular; font-size: 12px;color: black; ');
      console.log('%c  completedMsg: "message displayed upon completion ",', 'font-weight: regular; font-size: 12px;color: black; ');
      console.log('%c});', 'font-weight: regular; font-size: 12px;color: black; ');
      console.log('%c; Send the GCODE string to the controller, ideal for single commands', 'font-weight: bold; font-size: 12px;color: black; ');
      console.log('%csendGcode("gcode-string")', 'font-weight: regular; font-size: 12px;color: black; ');
    }
  });
  console.log('%c', element);

});

function runJobFile() {
  // SBL (v3.6.0 amend 14): a run with the backend down
  // posted into the void and still printed "sent to
  // backend" (audit A-BUG-3). Refuse out loud and send
  // nothing -- the gate stands BEFORE the viewer
  // suspends, so a refused run changes nothing on
  // screen either. Every caller (Run button, the
  // wizard's generated run, Projects, the Queue) is
  // covered by this one gate.
  if (typeof sblSocketUp === 'function' && !sblSocketUp()) {
    printLog("<span class=\"fg-red\">[ GCODE Parser ]</span><span class='fg-red'> Not connected - the job was NOT sent. Connect first, then run the job.</span>");
    return;
  }
  // SBL v3.0 (design section 6.1): streaming suspends 3D rendering
  // until the job ends (websocket.js restores it on jobComplete).
  // This also covers the surfacing wizard's generated run, which
  // enters through here; probing/jog/wizard setup moves never do.
  if (typeof sblViewerJobStarted === 'function') {
    sblViewerJobStarted();
  }
  if (gcode) {
    var formData = new FormData();
    var blob = new Blob([gcode], {
      type: 'text/plain'
    });

    var fileOfBlob = new File([blob], 'upload.gcode');
    formData.append("file", fileOfBlob);
    // Per-file resume banks (main-v5): tell the backend which real file
    // this job is, so its bank is keyed by name + size. /runjob used to
    // drop this and every bank was captured as "job".
    formData.append("fileName", loadedFileName || "");
    formData.append("fileSize", String(blob.size || loadedFileSize || 0));
    var xhr = new XMLHttpRequest();
    xhr.onload = function() {
      if (xhr.status == 200) {
        console.log(xhr.response)
      }
    };
    // Add any event handlers here...
    xhr.open('POST', '/runjob', true);
    xhr.send(formData);
    printLog(`<span class="fg-red">[ GCODE Parser ]</span><span class='fg-darkGray'> GCODE File (from memory) sent to backend </span>`);

  } else {
    // v1.0.329 Removed as a test for random issue with Websocket Disconnects on some files, using http post for both
    // socket.emit('runJob', {
    //   data: editor.getValue(),
    //   isJob: true,
    //   fileName: loadedFileName
    // });
    var formData = new FormData();
    var blob = new Blob([editor.getValue()], {
      type: 'text/plain'
    });

    var fileOfBlob = new File([blob], 'upload.gcode');
    formData.append("file", fileOfBlob);
    formData.append("fileName", loadedFileName || "");
    formData.append("fileSize", String(blob.size || loadedFileSize || 0));
    var xhr = new XMLHttpRequest();
    xhr.onload = function() {
      if (xhr.status == 200) {
        console.log(xhr.response)
      }
    };
    // Add any event handlers here...
    xhr.open('POST', '/runjob', true);
    xhr.send(formData);
    printLog(`<span class="fg-red">[ GCODE Parser ]</span><span class='fg-darkGray'> GCODE File (from gcode editor) sent to backend </span>`);

  }

  lastJobStartTime = new Date().getTime()

}

function readFile(evt) {
  console.group("New FileOpen Event:");
  console.log(evt);
  console.groupEnd();
  // Close the menu
  $("#drop1").dropdown("toggle");

  // Files
  var files = evt.target.files || evt.dataTransfer.files;

  // SBL PER-FILE BANKS (main-v5, Dennis's ruling Dec 8 2026, supersedes
  // the main-v2 discard prompt): resume banks are per-file now. Loading a
  // file NEVER prompts and NEVER discards a bank:
  // - the banked file itself: say so; its resume point is untouched.
  // - a file with a SHELVED bank: ask the backend to promote that bank to
  //   the active bank, so the normal Resume Job offer points at this file.
  // - any other file: the banked job stays saved; when this file RUNS,
  //   the backend shelves the previous bank automatically.
  var commsNow = (typeof laststatus !== "undefined" && laststatus && laststatus.comms) ? laststatus.comms : {};
  var bankKeyFor = function(name, size) {
    return (name || "job") + "|" + ((typeof size === "number" && size > 0) ? String(Math.floor(size)) : "nosize");
  };
  for (var bf = 0; bf < files.length; bf++) {
    var bfKey = bankKeyFor(files[bf].name, files[bf].size);
    if (commsNow.resumeAvailable && commsNow.resumeFileKey === bfKey) {
      printLog("<span class='fg-darkGreen'>[ Resume Bank ]</span><span class='fg-darkGray'> This is the banked interrupted job (" + (commsNow.resumeFileName || files[bf].name) + ") - loading it does not discard the resume point. Use <b>Resume Job</b> to pick up where it stopped.</span>");
      continue;
    }
    var shelfHit = null;
    var shelf = commsNow.resumeBanks || [];
    for (var bs = 0; bs < shelf.length; bs++) {
      if (shelf[bs].fileKey === bfKey) {
        shelfHit = shelf[bs];
        break;
      }
    }
    if (shelfHit) {
      socket.emit('resumeSelectBank', {
        fileName: files[bf].name,
        fileSize: files[bf].size || 0
      });
      printLog("<span class='fg-darkGreen'>[ Resume Bank ]</span><span class='fg-darkGray'> A banked resume point for <b>" + files[bf].name + "</b> was restored (stopped at line " + shelfHit.executed + " of " + shelfHit.total + "). Use <b>Resume Job</b> to pick up where it stopped.</span>");
    } else if (commsNow.resumeAvailable) {
      if (!commsNow.resumeFileKey || commsNow.resumeFileKey.indexOf("job|") === 0 || commsNow.resumeFileKey.indexOf("job (resumed)") === 0) {
        printLog("<span class='fg-darkGreen'>[ Resume Bank ]</span><span class='fg-darkGray'> A banked interrupted job is waiting (recorded before banks carried file names). If it belongs to this file, open <b>Resume Job</b> and use <b>This bank belongs to</b> to assign it to <b>" + files[bf].name + "</b>.</span>");
      } else {
        printLog("<span class='fg-darkGreen'>[ Resume Bank ]</span><span class='fg-darkGray'> The banked job (" + (commsNow.resumeFileName || "interrupted job") + ") stays saved - running this file shelves its resume point automatically, and you can come back to it later by loading that file again.</span>");
      }
    }
  }

  for (var i = 0; i < files.length; i++) {
    loadFile(files[i]);
  }
  document.getElementById('file').value = '';
}

// load file
function loadFile(f) {
  // Filereader
  if (f) {
    var r = new FileReader();
    // if (f.name.match(/.gcode$/i)) {
    r.readAsText(f);
    r.onload = function(event) {
      // Already-loaded warning (main-v9): the backend is the hard
      // guard against running a file twice; this is the early
      // heads-up in the log. Re-loading replaces the editor copy -
      // by itself it never queues anything.
      if (f.size > 0 && loadedFileName === f.name && loadedFileSize === f.size) {
        printLog("<span class='fg-orange'>[ Already Loaded ]</span><span class='fg-darkGray'> <b>" + f.name + "</b> is already the loaded file - loading it again just replaces the editor copy. If it is currently running, the backend will refuse a second run submission.</span>");
      }
      if (this.result.length > (20 * 1024 * 1024)) {
        gcode = this.result
        editor.session.setValue("File " + f.name + " is too large (" + (this.result.length / 1024).toFixed(0) + "kB) to load into the GCODE Editor. \nIf you need to edit it inside CONTROL, please use a standalone text editing application and reload it ");
      } else {
        editor.session.setValue(this.result);
        gcode = false;
      }
      loadedFileName = f.name;
      loadedFileSize = (typeof f.size === "number") ? f.size : 0;
      setWindowTitle()
      if (webgl) {
        printLog(`<span class="fg-red">[ GCODE Parser ]</span><span class='fg-darkGray'> GCODE File Loaded, please wait while we render a preview... </span>`);
      } else {
        printLog(`<span class="fg-red">[ GCODE Parser ]</span><span class='fg-darkGray'> GCODE File Loaded </span>`);
      }
      parseGcodeInWebWorker(this.result)
      updateLoadedFileLines(this.result);
      jobNeedsHoming();
    };
    // }
  }
}

function jobNeedsHoming() {

  if (editor.getValue().lastIndexOf("G53") != -1 || editor.getValue().lastIndexOf("g53") != -1) {
    if (laststatus !== undefined) {
      if (laststatus.machine.modals.homedRecently == false) {
        var dialog = Metro.dialog.create({
          clsDialog: 'dark',
          title: "<i class='fas fa-exclamation-triangle'></i> Job uses Machine Coordinates:",
          content: "<i class='fas fa-exclamation-triangle fg-darkRed'></i> Tip: The GCODE file you loaded contains G53 commands. Please make sure to HOME the machine to establish the Machine Coordinate (G53) System properly to prevent crashes.",
          actions: [{
            caption: "Close",
            cls: "js-dialog-close",
            onclick: function() {
              //
            }
          }]
        });
      }
    }
  }
}

function versionCompare(v1, v2, options) {
  var lexicographical = options && options.lexicographical,
    zeroExtend = options && options.zeroExtend,
    v1parts = v1.split('.'),
    v2parts = v2.split('.');

  function isValidPart(x) {
    return (lexicographical ? /^\d+[A-Za-z]*$/ : /^\d+$/).test(x);
  }

  if (!v1parts.every(isValidPart) || !v2parts.every(isValidPart)) {
    return NaN;
  }

  if (zeroExtend) {
    while (v1parts.length < v2parts.length) v1parts.push("0");
    while (v2parts.length < v1parts.length) v2parts.push("0");
  }

  if (!lexicographical) {
    v1parts = v1parts.map(Number);
    v2parts = v2parts.map(Number);
  }

  for (var i = 0; i < v1parts.length; ++i) {
    if (v2parts.length == i) {
      return 1;
    }

    if (v1parts[i] == v2parts[i]) {
      continue;
    } else if (v1parts[i] > v2parts[i]) {
      return 1;
    } else {
      return -1;
    }
  }

  if (v1parts.length != v2parts.length) {
    return -1;
  }

  return 0;
}



function isWebGLAvailable() {

  try {

    const canvas = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')));

  } catch (e) {

    return false;

  }

}

function isWebGL2Available() {

  try {

    const canvas = document.createElement('canvas');
    return !!(window.WebGL2RenderingContext && canvas.getContext('webgl2'));

  } catch (e) {

    return false;

  }

}

function getWebGLErrorMessage() {

  return getErrorMessage(1);

}

function getWebGL2ErrorMessage() {

  return getErrorMessage(2);

}

function getErrorMessage(version) {

  const names = {
    1: 'WebGL',
    2: 'WebGL 2'
  };

  const contexts = {
    1: window.WebGLRenderingContext,
    2: window.WebGL2RenderingContext
  };

  let message = 'Your $0 does not seem to support $1: See http://khronos.org/webgl/wiki/Getting_a_WebGL_Implementation to learn more';

  if (contexts[version]) {

    message = message.replace('$0', 'graphics card');

  } else {

    message = message.replace('$0', 'browser');

  }

  message = message.replace('$1', names[version]);



  return message;

}



var webgl = (function() {
  if (disable3Dviewer) {
    return false;
  } else if (screen.availHeight < 650) {
    // On screens thats not tall enough, disable 3D view - it just doesn't fit
    return false;
  } else {
    // console.log("Testing WebGL")
    try {
      if (isWebGLAvailable() || isWebGL2Available()) {
        return true
      };
    } catch (e) {
      return false;
    }
  }

})();

function saveGcode() {
  var blob = new Blob([editor.getValue()], {
    type: "plain/text"
  });
  invokeSaveAsDialog(blob, 'edited-gcode.gcode');
}

function invokeSaveAsDialog(file, fileName) {
  if (!file) {
    throw 'Blob object is required.';
  }

  if (!file.type) {
    file.type = 'text/plain';
  }

  var fileExtension = file.type.split('/')[1];

  if (fileName && fileName.indexOf('.') !== -1) {
    var splitted = fileName.split('.');
    fileName = splitted[0];
    fileExtension = splitted[1];
  }

  var fileFullName = (fileName || (Math.round(Math.random() * 9999999999) + 888888888)) + '.' + fileExtension;

  if (typeof navigator.msSaveOrOpenBlob !== 'undefined') {
    return navigator.msSaveOrOpenBlob(file, fileFullName);
  } else if (typeof navigator.msSaveBlob !== 'undefined') {
    return navigator.msSaveBlob(file, fileFullName);
  }

  var hyperlink = document.createElement('a');
  hyperlink.href = URL.createObjectURL(file);
  // hyperlink.target = '_blank';
  hyperlink.download = fileFullName;

  if (!!navigator.mozGetUserMedia) {
    hyperlink.onclick = function() {
      (document.body || document.documentElement).removeChild(hyperlink);
    };
    (document.body || document.documentElement).appendChild(hyperlink);
  }

  var evt = new MouseEvent('click', {
    view: window,
    bubbles: true,
    cancelable: true
  });

  hyperlink.dispatchEvent(evt);

  if (!navigator.mozGetUserMedia) {
    URL.revokeObjectURL(hyperlink.href);
  }
}

Date.prototype.yyyymmdd = function() {
  var mm = this.getMonth() + 1; // getMonth() is zero-based
  var dd = this.getDate();

  return [this.getFullYear(),
    (mm > 9 ? '' : '0') + mm,
    (dd > 9 ? '' : '0') + dd
  ].join('-');
};

function timeConvert(n) {
  var num = n;
  var hours = (num / 60);
  var rhours = Math.floor(hours);
  var minutes = (hours - rhours) * 60;
  var rminutes = Math.round(minutes);
  //return num + " minutes = " + rhours + " hour(s) and " + rminutes + " minute(s).";
  if (rhours < 10) {
    rhours = "0" + rhours
  }
  if (rminutes < 10) {
    rminutes = "0" + rminutes
  }
  return rhours + "h:" + rminutes + "m";
}

function toTitleCase(str) {
  return str.replace(/(?:^|\s)\w/g, function(match) {
    return match.toUpperCase();
  });
}

// --- SBL Mini DRO toggle (main-v14, v3.0, Dec 11 2026) BEGIN -------
// The Mini DRO is a separate small always-on-top window owned by the
// Electron main process (index.js); this button just asks for it.
// Design section 6.2: X/Y/Z position + feed slider, nothing else.
function toggleMiniDro() {
  if (typeof socket !== 'undefined' && socket) {
    socket.emit('toggleMiniDro');
  }
}
// --- SBL Mini DRO toggle (main-v14, v3.0, Dec 11 2026) END ---------

// --- SBL Updater badge (main-v36, v3.2.0, Dec 13 2026) BEGIN --------
// The server broadcasts 'sblUpdState' while the in-program updater
// works. When a downloaded update is READY, show the ribbon badge
// (app-index: #sblUpdReadyBtn) so the update is visible from the
// main window even if the updater window was closed; the badge's
// own click emits 'sblUpdOpen' (inline in app-index). Any other
// phase hides it again.
var sblUpdBadgeTries = 0;
function sblUpdWireBadge() {
  var btn = (typeof document !== 'undefined') ? document.getElementById('sblUpdReadyBtn') : null;
  if (typeof socket === 'undefined' || !socket || typeof socket.on !== 'function' || !btn) {
    sblUpdBadgeTries++;
    if (sblUpdBadgeTries < 40) {
      setTimeout(sblUpdWireBadge, 700);
    }
    return;
  }
  socket.on('sblUpdState', function(st) {
    try {
      btn.style.display = (st && st.phase === 'ready') ? '' : 'none';
    } catch (sblUpdBadgeErr) {}
  });
}
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  setTimeout(sblUpdWireBadge, 0);
}
// --- SBL Updater badge (main-v36, v3.2.0, Dec 13 2026) END ----------

// --- SBL Startup wizard jump (main-v37, v3.2.1, Dec 13 2026) BEGIN ---
// Dennis (Dec 13 2026 ~12:59 EST): "when the program starts have
// it jump right to the flattening and dimensioning page." Once
// the program is up -- splash gone, status flowing from the
// server -- the Surfacing / Flattening Wizard opens by itself
// at its normal entry: the same populateSurfaceToolForm() the
// ribbon menu calls (Stage 1; the zero gate follows on Proceed,
// as always). Nothing about the wizard itself changes.
//
// The startup RECOVERY prompt keeps precedence (Dennis
// confirmed ~13:00 EST, "indeed"): if an unfinished job is
// banked, the prompt gets its turn first. The jump waits until
// the prompt has been shown and closed, or dismissed outright;
// while any dialog is open the jump keeps waiting, and if a
// job is running or paused the jump stands down entirely. If
// the prompt never appears (the machine was never connected,
// so it is not due yet), the jump proceeds after a grace
// period -- the prompt machinery (websocket.js) is untouched
// and still fires on connect, over the wizard exactly as it
// would over the main screen. Any failure -- wizard
// unavailable, status never arriving, dialogs that never
// settle -- degrades to the ordinary main screen, exactly as
// before this build. The jump fires at most once per run.
var SBL_START_JUMP_POLL_MS = 400;
var SBL_START_JUMP_DEADLINE_MS = 90000;
var SBL_START_JUMP_PROMPT_GRACE_MS = 12000;
var sblStartJumpState = 'waiting'; // waiting -> fired | down
var sblStartJumpStartedAt = 0;
var sblStartJumpCandidateAt = 0;

function sblStartJumpSplashGone() {
  var sp = null;
  try {
    sp = document.getElementById('splash');
  } catch (sblJumpSplashErr) {
    return true; // no splash element to wait for
  }
  if (!sp) {
    return true;
  }
  if (sp.style && sp.style.display === 'none') {
    return true;
  }
  try {
    if (typeof window !== 'undefined' && window.getComputedStyle) {
      return window.getComputedStyle(sp).display === 'none';
    }
  } catch (sblJumpCssErr) {}
  return false;
}

function sblStartJumpDialogOpen() {
  var els = null;
  try {
    els = document.querySelectorAll('.dialog');
  } catch (sblJumpDlgErr) {
    return false;
  }
  if (!els) {
    return false;
  }
  for (var i = 0; i < els.length; i++) {
    var el = els[i];
    if (!el || !el.style) {
      continue;
    }
    if (el.style.display === 'none' || el.style.visibility === 'hidden') {
      continue;
    }
    return true;
  }
  return false;
}

function sblStartJumpLog(msg) {
  try {
    if (typeof printLog === 'function') {
      printLog("<span class='fg-darkGreen'>[ Start ]</span><span class='fg-darkGray'> " + msg + "</span>");
    }
  } catch (sblJumpLogErr) {}
}

function sblStartJumpPoll() {
  if (sblStartJumpState !== 'waiting') {
    return;
  }
  var now = Date.now();
  if (!sblStartJumpStartedAt) {
    sblStartJumpStartedAt = now;
  }
  var again = function() {
    setTimeout(sblStartJumpPoll, SBL_START_JUMP_POLL_MS);
  };
  var st = null;
  try {
    st = (typeof laststatus !== 'undefined') ? laststatus : null;
  } catch (sblJumpStatusErr) {
    st = null;
  }
  if (!st || !st.comms) {
    // SBL (v3.5.0, Dec 13 2026): the 90-second deadline now
    // guards ONLY this -- status never arriving at all.
    // Once status flows, the poll waits on the machine
    // gate below for as long as the session runs (Dennis's
    // rule, Item G: after unlock and home, THEN the
    // flattener opens -- and if he never homes, it never
    // auto-opens).
    if (now - sblStartJumpStartedAt > SBL_START_JUMP_DEADLINE_MS) {
      sblStartJumpState = 'down';
      return; // status never arrived: stay on the main screen, as before
    }
    again();
    return; // status has not started flowing yet
  }
  var comms = st.comms;
  if (comms.connectionStatus === 3 || comms.connectionStatus === 4) {
    // A job is running or paused: the wizard is not the front
    // door now. Stand down for this run.
    sblStartJumpState = 'down';
    return;
  }
  if (!sblStartJumpSplashGone()) {
    again();
    return;
  }
  if (sblStartJumpDialogOpen()) {
    again();
    return; // a dialog (the recovery prompt, the resume flow,
    // or anything the operator opened) owns the screen now
  }
  // Recovery precedence: a banked unfinished job means the
  // prompt is due. It counts as settled when it was dismissed,
  // or shown and since closed (the dialog check above has
  // passed), or when it had its grace period to appear and
  // never did.
  var hasCandidate = !!comms.resumeRecovery || !!(comms.resumeRecoveryList && comms.resumeRecoveryList.length);
  if (hasCandidate) {
    if (!sblStartJumpCandidateAt) {
      sblStartJumpCandidateAt = now;
    }
    var dismissed = false;
    var shown = false;
    try {
      dismissed = (typeof resumePromptDismissed !== 'undefined') && !!resumePromptDismissed;
      shown = (typeof resumePromptShown !== 'undefined') && !!resumePromptShown;
    } catch (sblJumpPromptErr) {}
    var settled = dismissed || shown || (now - sblStartJumpCandidateAt > SBL_START_JUMP_PROMPT_GRACE_MS);
    if (!settled) {
      again();
      return;
    }
  }
  // SBL (v3.5.0, Dec 13 2026, Item G -- Dennis, ~15:48 EST,
  // on his 14:54 video: the wizard was already open at 0:40
  // with "Port: Not Connected", before he had connected,
  // unlocked, or homed): "After unlock and home, then slab
  // flattener opens." The jump waits for the machine
  // itself, on the signals the app already tracks -- no
  // new state channel: the controller CONNECTED and out of
  // Alarm (connectionStatus 2 is connected-and-idle; 5 is
  // Alarm) AND a homing cycle run this session -- the
  // server's own homedRecently flag, the same
  // laststatus.machine.modals.homedRecently the G53 tip
  // reads (set when $H goes out, cleared on disconnect).
  // If he never homes in a session, the wizard never
  // auto-opens; Wizards & Tools opens it by hand, as
  // always. The recovery prompt above keeps its
  // precedence: it settles first, this gate after.
  var machineReady = false;
  try {
    machineReady = comms.connectionStatus === 2 && !!st.machine && !!st.machine.modals && st.machine.modals.homedRecently === true;
  } catch (sblJumpGateErr) { machineReady = false; }
  if (!machineReady) {
    again();
    return;
  }
  sblStartJumpFire();
}

function sblStartJumpFire() {
  if (sblStartJumpState !== 'waiting') {
    return;
  }
  sblStartJumpState = 'fired';
  try {
    if (typeof surfOpenFlattener !== 'function' && typeof populateSurfaceToolForm !== 'function') {
      sblStartJumpLog('The flattening wizard is not available this run -- staying on the main screen.');
      return;
    }
    // SBL (v3.6.0 amend 6): the jump opens the
    // SURFACING entry through its own opener, so
    // the mode is set by the entry, not inherited
    // -- the same route the ribbon button takes.
    if (typeof surfOpenFlattener === 'function') {
      surfOpenFlattener();
    } else {
      populateSurfaceToolForm();
    }
  } catch (sblJumpFireErr) {
    // The wizard could not open: stay on the main screen.
    sblStartJumpLog('The flattening wizard could not be opened -- staying on the main screen.');
  }
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  setTimeout(sblStartJumpPoll, SBL_START_JUMP_POLL_MS);
}
// --- SBL Startup wizard jump (main-v37, v3.2.1, Dec 13 2026) END -----

// --- SBL Draggable dialogs (main-v37, v3.2.1, Dec 13 2026) BEGIN ----
// Dennis (Dec 13 2026 ~13:38 EST): "The dialog boxes that pop
// up i would like to be able to move." Every Metro dialog in
// the program -- wizard dialogues, prompts, confirms -- can
// now be pulled aside by its title bar, so the DRO, the slab
// diagram, or the machine view behind it can be seen. One
// delegated pointer handler set on the document covers every
// dialog, created now or later, from any part of the program:
// there are no per-dialog hooks to keep up.
//
// The drag rewrites the dialog left/top -- and, since
// v3.5.5, pins its width/height ONCE at drag start to the
// size it already has, so the drag itself can never resize
// it (the video fix in sblDragOnDown below). The fit-content
// sizing (the v3.1.14 sbl-dialog-fit class), its buttons and
// inputs are never touched, and the
// drop position is clamped so the dialog can never be lost
// off-screen: the top can never go above the top edge, and at
// least SBL_DRAG_KEEP_PX of the dialog always stays inside
// the viewport on the other three sides, so the title bar
// always keeps a grabbable strip on screen. Position is
// per-open: Metro re-centres each dialog as it opens, exactly
// as before.
var SBL_DRAG_KEEP_PX = 64;
var sblDrag = null; // {el, dx, dy, w, h} while a drag is live

function sblDragClamp(left, top, w, h, vw, vh) {
  var minLeft = -(w - SBL_DRAG_KEEP_PX);
  var maxLeft = vw - SBL_DRAG_KEEP_PX;
  var maxTop = vh - SBL_DRAG_KEEP_PX;
  if (maxLeft < minLeft) {
    maxLeft = minLeft;
  }
  if (maxTop < 0) {
    maxTop = 0;
  }
  if (left < minLeft) {
    left = minLeft;
  }
  if (left > maxLeft) {
    left = maxLeft;
  }
  if (top < 0) {
    top = 0;
  }
  if (top > maxTop) {
    top = maxTop;
  }
  return { left: left, top: top };
}

function sblDragHasClass(el, cls) {
  return !!(el && el.classList && typeof el.classList.contains === 'function' && el.classList.contains(cls));
}

function sblDragTitleOf(node) {
  var n = node;
  while (n && n !== document) {
    if (sblDragHasClass(n, 'dialog-title')) {
      return n;
    }
    if (sblDragHasClass(n, 'dialog')) {
      return null; // inside a dialog, but not on its title
    }
    n = n.parentNode;
  }
  return null;
}

function sblDragDialogOf(title) {
  var n = title;
  while (n && n !== document) {
    if (sblDragHasClass(n, 'dialog')) {
      return n;
    }
    n = n.parentNode;
  }
  return null;
}

function sblDragInteractive(node, title, dlg) {
  // A press that lands on a control inside the title (a link,
  // a button, a form field) belongs to that control, not to
  // the drag. ONE exception (v3.5.5): the dialog's minimize
  // button. Dennis (Dec 13 2026 ~17:56 EST): "When I tried to
  // drag one of the dialogue windows it would auto minimize
  // the program" -- a press landing on the minimize button
  // started no drag (a button is a control), the pull moved
  // nothing, and the release click minimized the dialog out
  // from under him. Now a press on the minimize button starts
  // the drag like any other title press; an UNMOVED press
  // still clicks through and minimizes (the drag leaves its
  // click alive below), and a MOVED press has its click
  // swallowed by the capture guard further down, so a drag
  // can never minimize anything.
  var n = node;
  while (n && n !== title) {
    if (dlg && dlg.__sblMinBtn && n === dlg.__sblMinBtn) {
      return false;
    }
    var tag = (n.tagName || '').toUpperCase();
    if (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || sblDragHasClass(n, 'closer')) {
      return true;
    }
    n = n.parentNode;
  }
  return false;
}

function sblDragOnDown(e) {
  if (sblDrag) {
    return;
  }
  if (!e || (typeof e.button === 'number' && e.button !== 0)) {
    return; // primary button / touch contact only
  }
  var title = sblDragTitleOf(e.target);
  if (!title) {
    return;
  }
  var dlg = sblDragDialogOf(title);
  if (!dlg || typeof dlg.getBoundingClientRect !== 'function') {
    return;
  }
  if (sblDragInteractive(e.target, title, dlg)) {
    return;
  }
  var onMinBtn = false;
  if (dlg.__sblMinBtn) {
    var nb = e.target;
    while (nb && nb !== title) {
      if (nb === dlg.__sblMinBtn) { onMinBtn = true; break; }
      nb = nb.parentNode;
    }
  }
  if (dlg.classList && typeof dlg.classList.contains === 'function' && dlg.classList.contains('sbl-minimized')) {
    return; // SBL (v3.4.1): a docked (minimized) dialog is not draggable -- restore it first.
  }
  var rect = dlg.getBoundingClientRect();
  sblDrag = {
    el: dlg,
    dx: e.clientX - rect.left,
    dy: e.clientY - rect.top,
    w: dlg.offsetWidth || rect.width || 0,
    h: dlg.offsetHeight || rect.height || 0
  };
  dlg.style.left = rect.left + 'px';
  dlg.style.top = rect.top + 'px';
  // SBL v3.5.5 VIDEO FIX (session video 2026-12-13_17-37-50,
  // ~1:02 in): "It's not supposed to resize when I move it."
  // The wizard dialog's size was CSS-driven (it filled the
  // screen); the moment a drag rewrote left/top in px, its
  // used size collapsed to the content width (~1010 px in
  // the video). Pin the size the dialog has at drag start,
  // so a drag changes its place and NOTHING else. The
  // minimize save/restore already carries the inline width,
  // so a later minimize/restore round-trips the pinned size.
  // SBL (v3.6.0 amend 4, Dec 15 2026): the pin is written
  // from the FRACTIONAL rect, not the integer offset
  // size -- offsetWidth rounds, so the first drag used
  // to keep or lose up to half a pixel (789.89 in the
  // rig became 790). The pinned size is now the true
  // rendered size, so a drag leaves the size exactly
  // what it was. (sblDrag.w/h above still carry the
  // integer sizes -- the clamp only ever needed those.)
  dlg.style.width = (rect.width || sblDrag.w || 0) + 'px';
  dlg.style.height = (rect.height || sblDrag.h || 0) + 'px';
  if (!onMinBtn && typeof e.preventDefault === 'function') {
    e.preventDefault();
  }
}

function sblDragOnMove(e) {
  if (!sblDrag || !e) {
    return;
  }
  var vw = (typeof window !== 'undefined' && window.innerWidth) || 1024;
  var vh = (typeof window !== 'undefined' && window.innerHeight) || 768;
  var pos = sblDragClamp(e.clientX - sblDrag.dx, e.clientY - sblDrag.dy, sblDrag.w, sblDrag.h, vw, vh);
  sblDrag.el.style.left = pos.left + 'px';
  sblDrag.el.style.top = pos.top + 'px';
  if (typeof e.preventDefault === 'function') {
    e.preventDefault();
  }
}

function sblDragOnUp() {
  sblDrag = null;
}

// SBL v3.5.5: the click-after-drag guard. A press that
// TRAVELS is a drag, not a click -- whatever it lands on.
// These capture-phase listeners watch every press in the
// program: if the pointer moved more than a few pixels
// between press and release, the click the browser fires on
// release is swallowed at the capture phase, before any
// control's own click handler (the minimize button, the
// closer, a docked title bar) can act on it. A dialog drag
// is thereby structurally unable to minimize, close, or
// restore anything; only a press that stays put clicks.
var sblPressTrack = null; // {x, y} of the press in progress
var sblSwallowClickUntil = 0; // swallow clicks until this time

function sblDragPressDown(e) {
  if (e && typeof e.clientX == 'number' && typeof e.clientY == 'number') {
    sblPressTrack = { x: e.clientX, y: e.clientY };
  }
}

function sblDragPressUp(e) {
  if (sblPressTrack && e && typeof e.clientX == 'number' && typeof e.clientY == 'number') {
    var dx = e.clientX - sblPressTrack.x;
    var dy = e.clientY - sblPressTrack.y;
    if ((dx * dx) + (dy * dy) > 36) {
      sblSwallowClickUntil = Date.now() + 1000;
    }
  }
  sblPressTrack = null;
}

function sblDragSwallowClick(e) {
  if (Date.now() <= sblSwallowClickUntil) {
    sblSwallowClickUntil = 0;
    if (e) {
      if (typeof e.stopPropagation == 'function') { e.stopPropagation(); }
      if (typeof e.stopImmediatePropagation == 'function') { e.stopImmediatePropagation(); }
      if (typeof e.preventDefault == 'function') { e.preventDefault(); }
    }
    return false;
  }
}

if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  document.addEventListener('pointerdown', sblDragPressDown, true);
  document.addEventListener('pointerup', sblDragPressUp, true);
  document.addEventListener('click', sblDragSwallowClick, true);
  document.addEventListener('pointerdown', sblDragOnDown);
  document.addEventListener('pointermove', sblDragOnMove);
  document.addEventListener('pointerup', sblDragOnUp);
  document.addEventListener('pointercancel', sblDragOnUp);
  try {
    var sblDragStyle = document.createElement('style');
    sblDragStyle.textContent = '.dialog .dialog-title { cursor: move; touch-action: none; }';
    (document.head || document.documentElement).appendChild(sblDragStyle);
  } catch (sblDragStyleErr) {}
}
// --- SBL Draggable dialogs (main-v37, v3.2.1, Dec 13 2026) END ------


// --- SBL Machine profile + bit & wood library (main-v39, v3.3.0, Dec 13 2026) BEGIN ---
// "This Is My Machine" + the Bit & Wood Library (Dennis's design,
// Dec 13 2026 -- dimensioning-and-machine-design.md). The profile
// says what the machine IS: X/Y max travel, max Z height, the
// router-or-spindle (a selectable list, DeWalt 611 first), and
// the drive type (belt / lead screw / servo). The library says
// what the bits and woods need. Its feed rate is DERIVED, never
// stored per combination (Dennis, Dec 13 2026):
//   feed (in/min) = actual RPM x chip load x flutes
// The chip load is set by the bit and the wood's hardness
// (Janka, carried in the data under the hood -- the answers the
// program speaks are dial settings, RPM and feed rates, never
// hardness numbers). The actual RPM comes from the profile's
// router or spindle through its own dial/RPM table. The drive
// type caps the advised feed: a belt machine is not advised
// like a lead screw or a servo. Everything below is editable
// data, persisted with the verified-save pattern (write, read
// back, compare) the rest of the program uses.
var SBL_MACHINE_KEY = "sblMachineProfile";
var SBL_LIBRARY_KEY = "sblBitWoodLibrary";
var SBL_SETUP_KEY = "sblToolSetupPick";

function sblStoreSave(key, obj) {
  try {
    var s = JSON.stringify(obj);
    localStorage.setItem(key, s);
    return localStorage.getItem(key) === s;
  } catch (e) { return false; }
}
function sblStoreLoad(key) {
  try {
    var s = localStorage.getItem(key);
    return s ? JSON.parse(s) : null;
  } catch (e) { return null; }
}
function sblById(list, id) {
  if (!list) { return null; }
  for (var i = 0; i < list.length; i++) { if (list[i].id === id) { return list[i]; } }
  return null;
}
function sblFmtNum(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
function sblLibSeed() {
  // Routers and spindles. The DeWalt DWP611 dial table is
  // FACTORY -- DeWalt's manual, Speed Selection Chart:
  // 1=16,000  2=18,200  3=20,400  4=22,600  5=24,800  6=27,000.
  // The Makita RT0701C (10,000-30,000), Bosch Colt PR20EVS
  // (16,000-35,000) and DeWalt DW618 (8,000-24,000) figures are
  // the manufacturers' published RPM ranges; no dial table is
  // published with them, so the answer for those is an RPM
  // figure. The spindles are editable defaults (0-24,000).
  var routers = [
    { id: "dewalt-611", name: "DeWalt 611 (DWP611)", kind: "router", rpmMin: 16000, rpmMax: 27000, dial: [[1, 16000], [2, 18200], [3, 20400], [4, 22600], [5, 24800], [6, 27000]], src: "factory" },
    { id: "makita-rt0701c", name: "Makita RT0701C", kind: "router", rpmMin: 10000, rpmMax: 30000, dial: null, src: "maker range" },
    { id: "bosch-colt", name: "Bosch Colt (PR20EVS)", kind: "router", rpmMin: 16000, rpmMax: 35000, dial: null, src: "maker range" },
    { id: "dewalt-618", name: "DeWalt 618 (DW618)", kind: "router", rpmMin: 8000, rpmMax: 24000, dial: null, src: "maker range" },
    { id: "spindle-65", name: "65mm spindle (VFD)", kind: "spindle", rpmMin: 0, rpmMax: 24000, dial: null, src: "default" },
    { id: "spindle-80", name: "80mm spindle 1.5-2.2kW (VFD)", kind: "spindle", rpmMin: 0, rpmMax: 24000, dial: null, src: "default" }
  ];
  // Bits. chipRef = chip load (inches per tooth) in the
  // reference wood (red oak); rpmTarget = the speed the bit
  // wants before the machine's own table has its say.
  var bits = [
    { id: "upcut-250", name: "1/4 in upcut spiral", diaMm: 6.35, flutes: 2, chipRef: 0.002, rpmTarget: 20000 },
    { id: "downcut-125", name: "1/8 in downcut spiral", diaMm: 3.175, flutes: 2, chipRef: 0.001, rpmTarget: 22000 },
    { id: "surface-1250", name: "1-1/4 in surfacing bit", diaMm: 31.75, flutes: 2, chipRef: 0.004, rpmTarget: 14000 },
    { id: "vbit-90", name: "90 degree V-bit", diaMm: 12.7, flutes: 2, chipRef: 0.0015, rpmTarget: 18000 }
  ];
  // Woods. janka = published Janka side hardness (USDA Forest
  // Products Laboratory, Wood Handbook FPL-GTR-282, at 12%
  // moisture) -- the reason the woods feed differently. It
  // stays under the hood: nothing the program shows quotes it.
  var woods = [
    { id: "red-oak", name: "Red Oak", janka: 1290 },
    { id: "hard-maple", name: "Hard Maple", janka: 1450 },
    { id: "white-oak", name: "White Oak", janka: 1360 },
    { id: "black-walnut", name: "Black Walnut", janka: 1010 },
    { id: "black-cherry", name: "Black Cherry", janka: 950 },
    { id: "poplar", name: "Poplar", janka: 540 },
    { id: "white-pine", name: "Eastern White Pine", janka: 380 },
    // SBL (v3.5.0, Dec 13 2026): twenty more woods (Dennis) --
    // Purple Heart, African Bubinga and Mahogany, then a
    // North American native set. Published Janka side
    // hardness at 12% moisture, under the hood like every
    // other wood. Tulipwood at 540 is deliberate: North
    // American tulipwood is tulip poplar, the same
    // published value as the Poplar entry above -- both
    // stay in the list.
    { id: "purple-heart", name: "Purple Heart", janka: 2520 },
    { id: "african-bubinga", name: "African Bubinga", janka: 1980 },
    { id: "mahogany", name: "Mahogany", janka: 800 },
    { id: "osage-orange", name: "Osage Orange", janka: 2620 },
    { id: "honey-mesquite", name: "Honey Mesquite", janka: 2340 },
    { id: "american-persimmon", name: "American Persimmon", janka: 2300 },
    { id: "shagbark-hickory", name: "Shagbark Hickory", janka: 1820 },
    { id: "black-locust", name: "Black Locust", janka: 1700 },
    { id: "honey-locust", name: "Honey Locust", janka: 1580 },
    { id: "white-ash", name: "White Ash", janka: 1320 },
    { id: "hackberry", name: "Hackberry", janka: 880 },
    { id: "sweetgum", name: "Sweetgum", janka: 850 },
    { id: "american-elm", name: "American Elm", janka: 830 },
    { id: "sycamore", name: "Sycamore", janka: 770 },
    { id: "douglas-fir", name: "Douglas-Fir", janka: 660 },
    { id: "sassafras", name: "Sassafras", janka: 630 },
    { id: "tulipwood", name: "Tulipwood", janka: 540 },
    { id: "butternut", name: "Butternut", janka: 490 },
    { id: "basswood", name: "Basswood", janka: 410 },
    { id: "western-red-cedar", name: "Western Red Cedar", janka: 350 }
  ];
  return {
    version: 1,
    routers: routers, bits: bits, woods: woods,
    chipHardnessRef: 1290, chipHardnessExp: 0.5,
    driveCaps: { belt: 120, leadscrew: 200, servo: 300 },
    driveDepth: { belt: 0.8, leadscrew: 1, servo: 1.15 },
    passes: {
      roughing: { chipFactor: 1, depthDiaFactor: 0.5 },
      finishing: { chipFactor: 0.6, stepoverPct: 10 }
    }
  };
}
function sblLibLoad() {
  var lib = sblStoreLoad(SBL_LIBRARY_KEY);
  if (!lib || !lib.routers || !lib.bits || !lib.woods || !lib.driveCaps) {
    lib = sblLibSeed();
    sblStoreSave(SBL_LIBRARY_KEY, lib);
    return lib;
  }
  // SBL (v3.5.0, Dec 13 2026): SEED-MERGE -- routers, bits
  // and woods added to the seed in later builds (the
  // v3.5.0 twenty woods first among them) reach installs
  // that already hold a library: any seeded entry whose
  // id is missing from the stored library is appended to
  // it, and the merged library is saved back. Stored
  // entries and the user's own edits always win -- nothing
  // stored is overwritten or reordered.
  var seedLib = sblLibSeed();
  var mergedAny = false;
  [["routers", seedLib.routers], ["bits", seedLib.bits], ["woods", seedLib.woods]].forEach(function(pair) {
    var have = {};
    lib[pair[0]].forEach(function(e) { have[e.id] = true; });
    pair[1].forEach(function(e) {
      if (!have[e.id]) { lib[pair[0]].push(e); mergedAny = true; }
    });
  });
  if (mergedAny) { sblStoreSave(SBL_LIBRARY_KEY, lib); }
  return lib;
}
function sblLibSave(lib) { return sblStoreSave(SBL_LIBRARY_KEY, lib); }
function sblMachineLoad() { return sblStoreLoad(SBL_MACHINE_KEY); }
function sblMachineSave(profile) { return sblStoreSave(SBL_MACHINE_KEY, profile); }
// The user's saved setup: the last bit / wood / drive picked in
// the Tool Setup, remembered (verified save) so their setup is
// still their setup next time they open it.
function sblSetupPickLoad() { return sblStoreLoad(SBL_SETUP_KEY); }
function sblSetupPickSave(pick) { return sblStoreSave(SBL_SETUP_KEY, pick); }
function sblLibDialFor(router, rpm) {
  if (!router || !router.dial || !router.dial.length) { return null; }
  var best = null, bestD = null;
  for (var i = 0; i < router.dial.length; i++) {
    var d = Math.abs(router.dial[i][1] - rpm);
    if (bestD === null || d < bestD) { bestD = d; best = router.dial[i][0]; }
  }
  return best;
}
function sblLibHardnessFactor(lib, wood) {
  var ref = lib.chipHardnessRef || 1290;
  var exp = (typeof lib.chipHardnessExp === "number") ? lib.chipHardnessExp : 0.5;
  var j = (wood && wood.janka > 0) ? wood.janka : ref;
  return Math.pow(ref / j, exp);
}
function sblLibChipLoad(lib, bit, wood) {
  return bit.chipRef * sblLibHardnessFactor(lib, wood);
}
function sblLibAdvice(profile, lib, bitId, woodId, flutesOverride) {
  if (!profile || !lib) { return null; }
  var bit = sblById(lib.bits, bitId);
  var wood = sblById(lib.woods, woodId);
  var router = sblById(lib.routers, profile.cutter);
  if (!bit || !wood || !router) { return null; }
  var dial = sblLibDialFor(router, bit.rpmTarget);
  var rpm = null, i;
  if (dial !== null) {
    for (i = 0; i < router.dial.length; i++) { if (router.dial[i][0] === dial) { rpm = router.dial[i][1]; } }
  } else {
    rpm = Math.max(router.rpmMin || 0, Math.min(router.rpmMax || bit.rpmTarget, bit.rpmTarget));
  }
  var chip = sblLibChipLoad(lib, bit, wood);
  // SBL (v3.6.0): FLUTES AT SELECTION -- the flute count
  // picked at selection time (O-flute counts as 1; the
  // pick caps at 4) drives the feed math in place of the
  // bit's library count when one is handed in: feed =
  // RPM x chip load x flutes, so the same bit at 3
  // flutes feeds half again as fast as at 2 (Dennis's
  // 120 in/min vs the 80 the 2-flute default gave him).
  var flutesEff = (typeof flutesOverride === "number" && isFinite(flutesOverride) && flutesOverride >= 1) ? Math.min(4, Math.floor(flutesOverride)) : (bit.flutes || 1);
  var cap = (lib.driveCaps && lib.driveCaps[profile.drive]) || 0;
  var pf = lib.passes || { roughing: { chipFactor: 1, depthDiaFactor: 0.5 }, finishing: { chipFactor: 0.6, stepoverPct: 10 } };
  var depthFactor = (lib.driveDepth && lib.driveDepth[profile.drive]) || 1;
  var depthMm = (bit.diaMm || 0) * (pf.roughing.depthDiaFactor || 0.5) * sblLibHardnessFactor(lib, wood) * depthFactor;
  var depthIn = depthMm / 25.4;
  function passFeed(factor) {
    var f = Math.round((rpm * chip * factor * flutesEff) / 5) * 5;
    if (cap > 0 && f > cap) { f = cap; }
    if (f < 5) { f = 5; }
    return f;
  }
  var roughRaw = Math.round((rpm * chip * (pf.roughing.chipFactor || 1) * flutesEff) / 5) * 5;
  var capped = cap > 0 && roughRaw > cap;
  var feed = passFeed(pf.roughing.chipFactor || 1);
  var finFeed = passFeed(pf.finishing.chipFactor || 0.6);
  var driveWord = profile.drive === "belt" ? "belt driven" : (profile.drive === "leadscrew" ? "lead screw" : (profile.drive === "servo" ? "servo" : String(profile.drive || "")));
  var head = "Hey - your " + driveWord + " machine, " + router.name + ", " + bit.name + " in " + wood.name + ": ";
  var tail;
  if (dial !== null) { tail = "your dial setting at " + dial + " and your feed rate at " + feed + " in/min."; }
  else if (router.kind === "spindle") { tail = "set " + sblFmtNum(rpm) + " RPM and your feed rate at " + feed + " in/min."; }
  else { tail = "set it to about " + sblFmtNum(rpm) + " RPM and your feed rate at " + feed + " in/min."; }
  if (capped) { tail += " (That is all a " + driveWord + " machine should be asked for on this pick.)"; }
  var speedLine = dial !== null ? ("dial setting " + dial + " (" + sblFmtNum(rpm) + " RPM)") : (router.kind === "spindle" ? (sblFmtNum(rpm) + " RPM") : ("about " + sblFmtNum(rpm) + " RPM"));
  var sheet =
    "TOOL SETUP - take this into your CAM program (Aspire / VCarve / Carveco)\n" +
    "Machine: " + driveWord + ", " + router.name + "\n" +
    "Bit: " + bit.name + " (" + (bit.diaMm || 0) + " mm, " + flutesEff + " flutes)\n" +
    "Wood: " + wood.name + "\n\n" +
    "3D ROUGHING PASS\n" +
    "  Speed: " + speedLine + "\n" +
    "  Feed rate: " + feed + " in/min\n" +
    "  Depth per pass: " + depthIn.toFixed(3) + " in (" + (Math.round(depthMm * 10) / 10) + " mm)\n\n" +
    "3D FINISHING PASS\n" +
    "  Speed: " + speedLine + "\n" +
    "  Feed rate: " + finFeed + " in/min\n" +
    "  Stepover: " + (pf.finishing.stepoverPct || 10) + "% of bit diameter\n\n" +
    "Enter these when you generate the roughing and finishing toolpaths in your CAM program.";
  return {
    rpm: rpm, dial: dial, feedIpm: feed, chipLoad: chip, capped: capped, flutes: flutesEff, text: head + tail,
    passes: {
      roughing: { feedIpm: feed, depthMm: depthMm, depthIn: depthIn },
      finishing: { feedIpm: finFeed, stepoverPct: pf.finishing.stepoverPct || 10 }
    },
    sheet: sheet
  };
}
function sblOptionsHtml(list, selId, labelFn) {
  var s = "";
  for (var i = 0; i < list.length; i++) {
    s += "<option value='" + list[i].id + "'" + (list[i].id === selId ? " selected" : "") + ">" + labelFn(list[i]) + "</option>";
  }
  return s;
}
function sblFieldStr(id) { var el = document.getElementById(id); return el ? String(el.value || "") : ""; }
function sblFieldNum(id) { var el = document.getElementById(id); var v = el ? parseFloat(el.value) : NaN; return isNaN(v) ? 0 : v; }
function sblSetField(id, v) { var el = document.getElementById(id); if (el) { el.value = v; } }
function sblSetHtml(id, h) { var el = document.getElementById(id); if (el) { el.innerHTML = h; } }
function sblMachineOpen() {
  var lib = sblLibLoad();
  var prof = sblMachineLoad() || { travelX: 0, travelY: 0, travelZ: 0, cutter: "dewalt-611", drive: "belt" };
  // SBL (v3.4.1, Dec 13 2026): Dennis's first-run video --
  // the travel fields opened EMPTY and he had to leave
  // the program and look his machine's travel up. The
  // connected controller already knows its own travels
  // (GRBL $130/$131/$132, read into grblParams by the
  // status channel): when a field has nothing on record,
  // offer the controller's own numbers, plainly labelled
  // as its numbers -- he checks them, then Saves.
  var sblMchFromCtl = [];
  try {
    if (typeof grblParams !== "undefined" && grblParams) {
      var sblCtlMap = [["travelX", "$130"], ["travelY", "$131"], ["travelZ", "$132"]];
      for (var sblCi = 0; sblCi < sblCtlMap.length; sblCi++) {
        var sblKey = sblCtlMap[sblCi][0];
        if (!prof[sblKey]) {
          var sblCv = parseFloat(grblParams[sblCtlMap[sblCi][1]]);
          if (isFinite(sblCv) && sblCv > 0) { prof[sblKey] = sblCv; sblMchFromCtl.push(sblKey); }
        }
      }
    }
  } catch (e) { sblMchFromCtl = []; }
  function inch(mm) { return mm ? String(Math.round((mm / 25.4) * 100) / 100) : ""; }
  var cutterOpts = sblOptionsHtml(lib.routers, prof.cutter, function(r) { return r.name; });
  cutterOpts += "<option value='custom-new'>+ Add my own router / spindle...</option>";
  var drives = [{ id: "belt", name: "Belt" }, { id: "leadscrew", name: "Lead screw" }, { id: "servo", name: "Servo" }];
  var html =
    "<p>Tell the program what your machine is, once. From then on the Tool Setup speaks to THIS machine - its router or spindle, its drive.</p>" +
    (sblMchFromCtl.length ? "<p class='fg-cyan'>The travel numbers below came from your controller's own settings - check them, then Save my machine.</p>" : "") +
    "<div class='row mb-2'><label class='cell-sm-6'>X max travel (inches)</label><div class='cell-sm-6'><input type='number' step='any' id='sblMchTravelX' value='" + inch(prof.travelX) + "'></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Y max travel (inches)</label><div class='cell-sm-6'><input type='number' step='any' id='sblMchTravelY' value='" + inch(prof.travelY) + "'></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Max Z height (inches)</label><div class='cell-sm-6'><input type='number' step='any' id='sblMchTravelZ' value='" + inch(prof.travelZ) + "'></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Router or spindle</label><div class='cell-sm-6'><select id='sblMchCutter' onchange='sblMachineCutterChanged()'>" + cutterOpts + "</select></div></div>" +
    "<div id='sblMchCustomRow' style='display:none; border:1px solid #555; padding:8px; margin-bottom:8px;'>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Its name</label><div class='cell-sm-6'><input type='text' id='sblMchCustomName'></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Kind</label><div class='cell-sm-6'><select id='sblMchCustomKind'><option value='router'>Router</option><option value='spindle'>Spindle</option></select></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Lowest RPM</label><div class='cell-sm-6'><input type='number' step='any' id='sblMchCustomMin' value='0'></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Highest RPM</label><div class='cell-sm-6'><input type='number' step='any' id='sblMchCustomMax' value='24000'></div></div>" +
    "</div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Drive type</label><div class='cell-sm-6'><select id='sblMchDrive'>" + sblOptionsHtml(drives, prof.drive, function(d) { return d.name; }) + "</select></div></div>" +
    "<p id='sblMchMsg' class='fg-red'></p>" +
    "<p><button class='button success' onclick='sblMachineSaveFromDialog()'>Save my machine</button> <button class='button js-dialog-close'>Cancel</button></p>";
  Metro.dialog.create({ title: "<i class='fas fa-cog'></i> This Is My Machine", content: html, toTop: true, width: 560, clsDialog: "dark" });
  sblMachineCutterChanged();
}
function sblMachineCutterChanged() {
  var sel = document.getElementById("sblMchCutter");
  var row = document.getElementById("sblMchCustomRow");
  if (sel && row && row.style) { row.style.display = sel.value === "custom-new" ? "" : "none"; }
}
function sblMachineSaveFromDialog() {
  var lib = sblLibLoad();
  var cutter = sblFieldStr("sblMchCutter");
  if (cutter === "custom-new") {
    var rtr = {
      id: "custom-" + new Date().getTime(),
      name: sblFieldStr("sblMchCustomName") || "My router / spindle",
      kind: sblFieldStr("sblMchCustomKind") || "router",
      rpmMin: sblFieldNum("sblMchCustomMin") || 0,
      rpmMax: sblFieldNum("sblMchCustomMax") || 24000,
      dial: null, src: "custom"
    };
    lib.routers.push(rtr);
    if (!sblLibSave(lib)) { sblSetHtml("sblMchMsg", "The new router could not be saved - storage refused the write."); return; }
    cutter = rtr.id;
  }
  var prof = {
    travelX: sblFieldNum("sblMchTravelX") * 25.4,
    travelY: sblFieldNum("sblMchTravelY") * 25.4,
    travelZ: sblFieldNum("sblMchTravelZ") * 25.4,
    cutter: cutter,
    drive: sblFieldStr("sblMchDrive") || "belt"
  };
  if (!sblMachineSave(prof)) { sblSetHtml("sblMchMsg", "The profile could not be saved - storage refused the write."); return; }
  // SBL (v3.4.1, Dec 13 2026): the video Dennis sent back
  // showed him clicking Save and saying "nothing's
  // happening" -- the old code called Metro.dialog.close()
  // with no target and set no message, so a good save
  // looked exactly like a dead button. Now the save SPEAKS
  // (a green line on the dialog's own message row), and
  // the dialog closes by its own element -- the pattern
  // the wizard's Stage closes already use -- after a
  // moment, so he sees the confirmation land.
  var sblMchMsgEl = document.getElementById("sblMchMsg");
  if (sblMchMsgEl) { sblMchMsgEl.className = "fg-green"; sblMchMsgEl.innerHTML = "Saved - your machine is on record."; }
  var sblMchClose = function() {
    try {
      var el = document.getElementById("sblMchMsg");
      var d = (el && el.closest) ? el.closest(".dialog") : null;
      if (d && typeof Metro !== "undefined" && Metro.dialog && Metro.dialog.close) { Metro.dialog.close(d); }
    } catch (e) {}
  };
  if (typeof setTimeout === "function") { setTimeout(sblMchClose, 1200); } else { sblMchClose(); }
}
function sblToolSetupOpen() {
  var lib = sblLibLoad();
  var prof = sblMachineLoad();
  var pick = sblSetupPickLoad() || {};
  var bitSel = (pick.bitId && sblById(lib.bits, pick.bitId)) ? pick.bitId : (lib.bits.length ? lib.bits[0].id : "");
  var woodSel = (pick.woodId && sblById(lib.woods, pick.woodId)) ? pick.woodId : (lib.woods.length ? lib.woods[0].id : "");
  var drive = pick.drive || (prof ? prof.drive : "belt");
  var drives = [{ id: "belt", name: "Belt" }, { id: "leadscrew", name: "Lead screw" }, { id: "servo", name: "Servo" }];
  var html =
    "<p>Set up your tool here - bit, wood, and YOUR machine - and the program writes the tool sheet: the numbers you carry into your CAM program (Aspire, VCarve, Carveco) when you generate the 3D roughing and 3D finishing passes. The feed follows the bit, the wood, and the speed your machine will actually run.</p>" +
    (prof ? "" : "<p class='fg-amber'>No machine profile yet - set one under This Is My Machine so the sheet speaks to your machine.</p>") +
    "<div class='row mb-2'><label class='cell-sm-6'>Bit</label><div class='cell-sm-6'><select id='sblLibBitSel' onchange='sblLibraryRefresh()'>" + sblOptionsHtml(lib.bits, bitSel, function(b) { return b.name; }) + "</select></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Flutes</label><div class='cell-sm-6'><select id='sblLibFlutesSel' onchange='sblLibraryRefresh()'><option value='O'>O-flute</option><option value='1'>1 flute</option><option value='2'>2 flutes</option><option value='3'>3 flutes</option><option value='4'>4 flutes</option></select> <small>The count for THIS pick - the sheet below recomputes the moment it changes (feed = speed x chip load x flutes). O-flute is the letter O: a single cutting edge, and it counts as 1.</small></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Wood</label><div class='cell-sm-6'><select id='sblLibWoodSel' onchange='sblLibraryRefresh()'>" + sblOptionsHtml(lib.woods, woodSel, function(w) { return w.name; }) + "</select></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Drive</label><div class='cell-sm-6'><select id='sblLibDriveSel' onchange='sblLibraryRefresh()'>" + sblOptionsHtml(drives, drive, function(d) { return d.name; }) + "</select></div></div>" +
    "<textarea id='sblLibSheet' readonly rows='15' style='width:100%; font-family:monospace; margin:8px 0;'></textarea>" +
    "<fieldset style='border:1px solid #555; padding:8px; margin-bottom:8px;'><legend>The setup data underneath - your numbers, make them your own</legend>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Chip load (in per tooth)</label><div class='cell-sm-6'><input type='number' step='any' id='sblLibChipIn'></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Speed the bit wants (RPM)</label><div class='cell-sm-6'><input type='number' step='any' id='sblLibRpmTargetIn'></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Flutes (the bit's own count)</label><div class='cell-sm-6'><select id='sblLibFlutesIn'><option value='O'>O-flute</option><option value='1'>1 flute</option><option value='2'>2 flutes</option><option value='3'>3 flutes</option><option value='4'>4 flutes</option></select></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Diameter (mm)</label><div class='cell-sm-6'><input type='number' step='any' id='sblLibDiaIn'></div></div>" +
    "</fieldset>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Feed limit for the drive above (in/min)</label><div class='cell-sm-6'><input type='number' step='any' id='sblLibCapIn'></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Add a bit</label><div class='cell-sm-6'><input type='text' id='sblLibNewBitName' placeholder='Name'> <input type='number' step='any' id='sblLibNewBitDia' placeholder='Dia (mm)' style='width:90px;'> <button class='button small' onclick='sblLibraryAddBit()'>Add bit</button></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Add a wood</label><div class='cell-sm-6'><input type='text' id='sblLibNewWoodName' placeholder='Name'> <select id='sblLibNewWoodClass'><option value='hard'>Hard, like oak</option><option value='medium'>Medium, like walnut</option><option value='soft'>Soft, like pine</option></select> <button class='button small' onclick='sblLibraryAddWood()'>Add wood</button></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>My wood is not listed here</label><div class='cell-sm-6'><input type='text' id='sblLibWoodReqName' placeholder='Name of the wood'> <button class='button small' onclick='sblLibraryRequestWood()'>Ask for it to be added</button></div></div>" +
    "<p id='sblLibMsg' class='fg-red'></p>" +
    "<p><button class='button success' onclick='sblLibrarySave()'>Save the setup data</button> <button class='button primary' onclick='sblToolSetupSheet()'>Make my tool sheet</button> <button class='button js-dialog-close'>Close</button></p>";
  Metro.dialog.create({ title: "<i class='fas fa-wrench'></i> Tool Setup", content: html, toTop: true, width: 600, clsDialog: "dark" });
  sblLibraryRefresh();
}
var sblLibLastBitId = "";
function sblFlutesPickValue(bit) { return bit ? (bit.fluteO ? "O" : String(bit.flutes || 2)) : "2"; }
function sblFlutesPickCount(v) {
  if (v == "O") { return 1; }
  var n = parseInt(v, 10);
  return (isFinite(n) && n >= 1 && n <= 4) ? n : null;
}
function sblLibraryRefresh() {
  var lib = sblLibLoad();
  var bit = sblById(lib.bits, sblFieldStr("sblLibBitSel"));
  var wood = sblById(lib.woods, sblFieldStr("sblLibWoodSel"));
  var drive = sblFieldStr("sblLibDriveSel") || "belt";
  if (bit) {
    sblSetField("sblLibChipIn", bit.chipRef);
    sblSetField("sblLibRpmTargetIn", bit.rpmTarget);
    sblSetField("sblLibFlutesIn", sblFlutesPickValue(bit));
    sblSetField("sblLibDiaIn", bit.diaMm);
    // A different bit resets the at-selection pick to
    // the new bit's own count; the same bit keeps the
    // count the user picked for this run.
    if (bit.id !== sblLibLastBitId) {
      sblLibLastBitId = bit.id;
      sblSetField("sblLibFlutesSel", sblFlutesPickValue(bit));
    }
  }
  sblSetupPickSave({ bitId: bit ? bit.id : "", woodId: wood ? wood.id : "", drive: drive });
  if (lib.driveCaps && lib.driveCaps[drive]) { sblSetField("sblLibCapIn", lib.driveCaps[drive]); }
  var prof = sblMachineLoad();
  if (!prof) { sblSetField("sblLibSheet", "Set up This Is My Machine first - then the tool sheet for your machine shows here."); return; }
  var p2 = { travelX: prof.travelX, travelY: prof.travelY, travelZ: prof.travelZ, cutter: prof.cutter, drive: drive };
  var adv = sblLibAdvice(p2, lib, bit ? bit.id : "", wood ? wood.id : "", sblFlutesPickCount(sblFieldStr("sblLibFlutesSel")));
  sblSetField("sblLibSheet", adv ? adv.sheet : "No sheet for that pick yet.");
}
function sblLibrarySave() {
  var lib = sblLibLoad();
  var bit = sblById(lib.bits, sblFieldStr("sblLibBitSel"));
  if (bit) {
    var chip = parseFloat(sblFieldStr("sblLibChipIn"));
    if (chip > 0) { bit.chipRef = chip; }
    var rt = parseFloat(sblFieldStr("sblLibRpmTargetIn"));
    if (rt > 0) { bit.rpmTarget = rt; }
    var flRaw = sblFieldStr("sblLibFlutesIn");
    if (flRaw == "O") { bit.flutes = 1; bit.fluteO = true; }
    else { var fl = parseInt(flRaw, 10); if (fl >= 1 && fl <= 4) { bit.flutes = fl; bit.fluteO = false; } }
    var dia = parseFloat(sblFieldStr("sblLibDiaIn"));
    if (dia > 0) { bit.diaMm = dia; }
  }
  var drive = sblFieldStr("sblLibDriveSel") || "belt";
  var cap = parseFloat(sblFieldStr("sblLibCapIn"));
  if (cap > 0 && lib.driveCaps) { lib.driveCaps[drive] = cap; }
  if (!sblLibSave(lib)) { sblSetHtml("sblLibMsg", "The library could not be saved - storage refused the write."); return; }
  sblSetHtml("sblLibMsg", "");
  sblLibraryRefresh();
}
function sblLibraryAddBit() {
  var lib = sblLibLoad();
  var name = sblFieldStr("sblLibNewBitName");
  if (!name) { sblSetHtml("sblLibMsg", "Give the bit a name first."); return; }
  var nb = { id: "bit-" + new Date().getTime(), name: name, diaMm: sblFieldNum("sblLibNewBitDia") || 6.35, flutes: 2, chipRef: 0.002, rpmTarget: 20000 };
  lib.bits.push(nb);
  if (!sblLibSave(lib)) { sblSetHtml("sblLibMsg", "The bit could not be saved - storage refused the write."); return; }
  var sel = document.getElementById("sblLibBitSel");
  if (sel) { sel.innerHTML = sblOptionsHtml(lib.bits, nb.id, function(b) { return b.name; }); sel.value = nb.id; }
  sblSetHtml("sblLibMsg", "");
  sblLibraryRefresh();
}
function sblLibraryAddWood() {
  var lib = sblLibLoad();
  var name = sblFieldStr("sblLibNewWoodName");
  if (!name) { sblSetHtml("sblLibMsg", "Give the wood a name first."); return; }
  var cls = sblFieldStr("sblLibNewWoodClass") || "medium";
  var janka = cls === "hard" ? 1290 : (cls === "soft" ? 450 : 1000);
  var nw = { id: "wood-" + new Date().getTime(), name: name, janka: janka };
  lib.woods.push(nw);
  if (!sblLibSave(lib)) { sblSetHtml("sblLibMsg", "The wood could not be saved - storage refused the write."); return; }
  var sel = document.getElementById("sblLibWoodSel");
  if (sel) { sel.innerHTML = sblOptionsHtml(lib.woods, nw.id, function(w) { return w.name; }); sel.value = nw.id; }
  sblSetHtml("sblLibMsg", "");
  sblLibraryRefresh();
}
function sblLibraryRequestWood() {
  // SBL (v3.5.0, Dec 13 2026): "My wood is not listed
  // here" (Dennis, ~15:45 EST) -- the request goes to the
  // same place the program's Feedback button goes: the
  // fork's GitHub issues page, pre-filled with the wood's
  // name. The user is never asked for a Janka value --
  // Dennis adds the wood with its published number in a
  // later build, and the seed-merge in sblLibLoad is what
  // delivers it to installs. An empty name opens nothing:
  // the dialog asks for the name instead.
  var name = sblFieldStr("sblLibWoodReqName");
  if (!name) { sblSetHtml("sblLibMsg", "Type the name of the wood first - then Ask, and the request goes out with its name on it."); return; }
  var url = "https://github.com/struckbylightningpa-creator/OpenBuilds-CONTROL/issues/new?title=" + encodeURIComponent("Wood request: " + name) + "&body=" + encodeURIComponent("Please add this wood to the Tool Setup wood database.\n\nWood: " + name + "\n\nRequested from the Tool Setup dialog in SBL Mission Control. The published Janka hardness is filled in with the build that adds the wood - the requester is never asked for it.");
  try { window.open(url, "_blank"); } catch (eReq) {}
  sblSetHtml("sblLibMsg", "");
}
// --- SBL Machine profile + bit & wood library (main-v39, v3.3.0, Dec 13 2026) END -----
// --- SBL Shop Overhead (main-v53, v3.6.0, Dec 15 2026) BEGIN ---
// SHOP OVERHEAD COSTING, in the program (Dennis's Dec 14
// 2026 ruling; the figures are his own meter readings,
// ~/workspace/overhead-program/loads.md): electricity at
// $0.20/kWh; the CNC stack while carving is the laptop
// (420 W) + the DeWalt DWP611 router (840 W) + the
// X-Controller (399.6 W) + the dust collector (960 W) =
// 2,619.6 W ($0.52/h); the standing overhead is lights
// (288 W) + TV (45 W) + the AT&T gateway (12 W) = 345 W
// (~$0.07/h) plus internet at $30.25/mo ($1.01/day); the
// pellet stove draws ~150 W and burns a $7.50 40 lb bag
// in ~8 stove-hours (~$0.94/stove-hour) when it runs.
// The rate table is editable in Settings (Wizards &
// Tools -> Shop Overhead) and lives on the SERVER too
// (it is the server's copy that prices each finished
// job into its job record); this frontend mirror seeds
// from the same figures and syncs both ways over the
// socket ('sblOverheadGet' / 'sblOverheadSet' /
// 'sblOverhead'). The cost math below is the twin of
// the server's sblOverheadCostFor -- the harness proves
// the two agree to the cent.
var SBL_OVERHEAD_KEY = "sblOverheadRates";
function sblOverheadSeed() {
  return {
    ratePerKwh: 0.20,
    stackW: { laptop: 420, router: 840, controller: 399.6, dust: 960 },
    standingW: { lights: 288, tv: 45, gateway: 12 },
    internetMonthly: 30.25,
    stoveW: 150, stoveBagUsd: 7.50, stoveBagHours: 8, stoveOn: false
  };
}
function sblOverheadLoad() {
  var r = sblStoreLoad(SBL_OVERHEAD_KEY);
  if (!r || typeof r.ratePerKwh != "number" || !r.stackW || !r.standingW) { return sblOverheadSeed(); }
  return r;
}
function sblOverheadSave(r) { return sblStoreSave(SBL_OVERHEAD_KEY, r); }
function sblOverheadStackW(r) { return (r.stackW.laptop || 0) + (r.stackW.router || 0) + (r.stackW.controller || 0) + (r.stackW.dust || 0); }
function sblOverheadStandingW(r) { return (r.standingW.lights || 0) + (r.standingW.tv || 0) + (r.standingW.gateway || 0); }
function sblOverheadCost(ms, r) {
  // The electric cost of a run: its hours at the carving
  // stack's rate, plus the standing overhead's share for
  // those same hours, plus the internet's per-day share;
  // the stove adds its draw and its fuel when it is on.
  if (!(ms > 0)) { return { usd: 0, kwh: 0 }; }
  r = r || sblOverheadLoad();
  var hours = ms / 3600000;
  var kwh = ((sblOverheadStackW(r) + sblOverheadStandingW(r)) / 1000) * hours;
  var usd = kwh * r.ratePerKwh + (hours / 24) * (r.internetMonthly / 30);
  if (r.stoveOn) {
    usd += hours * (r.stoveW / 1000) * r.ratePerKwh + hours * (r.stoveBagUsd / r.stoveBagHours);
  }
  return { usd: Math.round(usd * 100) / 100, kwh: Math.round(kwh * 1000) / 1000 };
}
function sblOverheadReceive(r) {
  // The server's table arrived (websocket.js forwards
  // the 'sblOverhead' broadcast here): it is the copy
  // that prices jobs, so the mirror follows it, and an
  // open settings dialog re-fills from it.
  if (r && typeof r.ratePerKwh == "number" && r.stackW && r.standingW) {
    sblOverheadSave(r);
    sblOverheadFill();
  }
}
function sblOverheadFill() {
  var r = sblOverheadLoad();
  if (!document.getElementById("sblOhRate")) { return; }
  sblSetField("sblOhRate", r.ratePerKwh);
  sblSetField("sblOhLaptop", r.stackW.laptop);
  sblSetField("sblOhRouter", r.stackW.router);
  sblSetField("sblOhController", r.stackW.controller);
  sblSetField("sblOhDust", r.stackW.dust);
  sblSetField("sblOhLights", r.standingW.lights);
  sblSetField("sblOhTv", r.standingW.tv);
  sblSetField("sblOhGateway", r.standingW.gateway);
  sblSetField("sblOhInternet", r.internetMonthly);
  sblSetField("sblOhStoveW", r.stoveW);
  sblSetField("sblOhBagUsd", r.stoveBagUsd);
  sblSetField("sblOhBagHours", r.stoveBagHours);
  var stoveEl = document.getElementById("sblOhStoveOn");
  if (stoveEl) { stoveEl.checked = !!r.stoveOn; }
  var stackEl = document.getElementById("sblOhStackLine");
  if (stackEl) {
    var perHour = ((sblOverheadStackW(r) + sblOverheadStandingW(r)) / 1000) * r.ratePerKwh + (r.internetMonthly / 30) / 24;
    stackEl.innerHTML = "Carving stack: <b>" + sblOverheadStackW(r).toLocaleString() + " W</b> &middot; standing: <b>" + sblOverheadStandingW(r) + " W</b> &middot; all-in while carving: <b>$" + perHour.toFixed(2) + "/h</b> at these rates.";
  }
}
function sblOverheadOpen() {
  var html =
    "<p>What the shop costs while it carves - the rates the program prices every finished job with. Seeded from your own meter readings; make them your own and Save, and the server prices jobs at your numbers from then on.</p>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Electricity ($ per kWh)</label><div class='cell-sm-6'><input type='number' step='any' id='sblOhRate'></div></div>" +
    "<fieldset style='border:1px solid #555; padding:8px; margin-bottom:8px;'><legend>The CNC stack while carving (watts)</legend>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Laptop</label><div class='cell-sm-6'><input type='number' step='any' id='sblOhLaptop'></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Router (DeWalt DWP611)</label><div class='cell-sm-6'><input type='number' step='any' id='sblOhRouter'></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>X-Controller</label><div class='cell-sm-6'><input type='number' step='any' id='sblOhController'></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Dust collector</label><div class='cell-sm-6'><input type='number' step='any' id='sblOhDust'></div></div></fieldset>" +
    "<fieldset style='border:1px solid #555; padding:8px; margin-bottom:8px;'><legend>Standing overhead (watts)</legend>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Lights</label><div class='cell-sm-6'><input type='number' step='any' id='sblOhLights'></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>TV</label><div class='cell-sm-6'><input type='number' step='any' id='sblOhTv'></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>AT&amp;T gateway</label><div class='cell-sm-6'><input type='number' step='any' id='sblOhGateway'></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Internet ($ per month)</label><div class='cell-sm-6'><input type='number' step='any' id='sblOhInternet'></div></div></fieldset>" +
    "<fieldset style='border:1px solid #555; padding:8px; margin-bottom:8px;'><legend>Pellet stove</legend>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Draw (watts)</label><div class='cell-sm-6'><input type='number' step='any' id='sblOhStoveW'></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Bag price ($ per 40 lb bag)</label><div class='cell-sm-6'><input type='number' step='any' id='sblOhBagUsd'></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Hours per bag</label><div class='cell-sm-6'><input type='number' step='any' id='sblOhBagHours'></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>The stove is running</label><div class='cell-sm-6'><input type='checkbox' id='sblOhStoveOn'> (its draw and fuel join the job cost while it is on)</div></div></fieldset>" +
    "<p id='sblOhStackLine'></p>" +
    "<p id='sblOhMsg' class='fg-red'></p>" +
    "<p><button class='button success' onclick='sblOverheadSaveFromDialog()'>Save the rates</button> <button class='button js-dialog-close'>Close</button></p>";
  Metro.dialog.create({ title: "<i class='fas fa-bolt'></i> Shop Overhead", content: html, toTop: true, width: 620, clsDialog: "dark" });
  sblOverheadFill();
  try { if (typeof socket != "undefined" && socket && socket.emit) { socket.emit('sblOverheadGet'); } } catch (eOhGet) {}
}
function sblOverheadSaveFromDialog() {
  function num(id, fallback) { var v = parseFloat(sblFieldStr(id)); return isFinite(v) && v >= 0 ? v : fallback; }
  var old = sblOverheadLoad();
  var r = {
    ratePerKwh: num("sblOhRate", old.ratePerKwh),
    stackW: { laptop: num("sblOhLaptop", old.stackW.laptop), router: num("sblOhRouter", old.stackW.router), controller: num("sblOhController", old.stackW.controller), dust: num("sblOhDust", old.stackW.dust) },
    standingW: { lights: num("sblOhLights", old.standingW.lights), tv: num("sblOhTv", old.standingW.tv), gateway: num("sblOhGateway", old.standingW.gateway) },
    internetMonthly: num("sblOhInternet", old.internetMonthly),
    stoveW: num("sblOhStoveW", old.stoveW), stoveBagUsd: num("sblOhBagUsd", old.stoveBagUsd), stoveBagHours: num("sblOhBagHours", old.stoveBagHours) || old.stoveBagHours,
    stoveOn: !!(document.getElementById("sblOhStoveOn") && document.getElementById("sblOhStoveOn").checked)
  };
  if (!sblOverheadSave(r)) { sblSetHtml("sblOhMsg", "The rates could not be saved - storage refused the write."); return; }
  try { if (typeof socket != "undefined" && socket && socket.emit) { socket.emit('sblOverheadSet', r); } } catch (eOhSet) {}
  sblSetHtml("sblOhMsg", "");
  sblOverheadFill();
}
function sblOnJobComplete(data) {
  // SBL (v3.6.0): the frontend's one landing for a job's
  // end (websocket.js calls it on every jobComplete that
  // is not an alarm interruption): the finished job's
  // electric cost -- computed by the server from the
  // Shop Overhead rates and carried on the completion
  // itself -- goes on the log with the job, and the
  // Auto-Run Queue hears that the job ended.
  try {
    if (data && !data.failed && data.electricCost && typeof data.electricCost.usd == "number" && typeof printLog == "function") {
      printLog("<span class='fg-darkGreen'>[ SHOP OVERHEAD ]</span><span class='fg-darkGray'> This job's electric cost: </span><b>$" + data.electricCost.usd.toFixed(2) + "</b><span class='fg-darkGray'> (" + data.electricCost.kwh + " kWh at the shop's rates)</span>");
    }
  } catch (eCost) {}
  try { if (typeof sblQueueOnJobComplete == "function") { sblQueueOnJobComplete(data); } } catch (eQ) {}
  try { if (typeof sblBrushRequest == "function") { sblBrushRequest(true); } } catch (eBrushDone) {}
}
// --- SBL Shop Overhead (main-v53, v3.6.0, Dec 15 2026) END -----
// --- SBL Brush Maintenance (main-v53, v3.6.0, Dec 15 2026) BEGIN ---
// BRUSH MAINTENANCE (Dennis, Dec 15 2026 ~18:40-18:45
// EST): Operations logs the router's carbon brush
// changes, and the program watches the carve hours
// since the last one. The state lives on the SERVER
// (sbl-brush.json beside the banks -- it is the server
// that sums the hours, from the job log); this mirror
// keeps the last answer for the dialog's first paint
// and syncs both ways over the socket ('sblBrushGet'
// / 'sblBrushLogChange' / 'sblBrushSetLimit', answered
// and broadcast as 'sblBrush' -- websocket.js forwards
// it here). The limit starts at 100 hours (DeWalt's
// DWP611 book: check the brushes at about 100 hours of
// use). Past it, the warning speaks in Dennis's own
// words, at program start and at job completion -- and
// it does not nag: once shown for a last-change +
// limit state it stays quiet until a change is logged,
// the limit moves, or 10 more carve hours pass. His
// purpose, in his words: "Keeps operators on their A
// game. No more stopped router in middle of carving."
var SBL_BRUSH_KEY = "sblBrushMirror";
var SBL_BRUSH_WARN_KEY = "sblBrushWarned";
var sblBrushStatusCache = null;
function sblBrushSeedStatus() {
  return { limitHours: 100, changes: [], lastChangeAt: null, hasBaseline: false, carveMsSince: 0, carveHoursSince: 0, overLimit: false };
}
function sblBrushMirrorSave(st) {
  sblStoreSave(SBL_BRUSH_KEY, {
    limitHours: st.limitHours, changes: st.changes, lastChangeAt: st.lastChangeAt,
    hasBaseline: st.hasBaseline, carveMsSince: st.carveMsSince,
    carveHoursSince: st.carveHoursSince, overLimit: st.overLimit
  });
}
function sblBrushStatus() {
  if (sblBrushStatusCache) { return sblBrushStatusCache; }
  var m = sblStoreLoad(SBL_BRUSH_KEY);
  if (m && typeof m.limitHours == "number" && typeof m.carveHoursSince == "number" && Array.isArray(m.changes)) {
    sblBrushStatusCache = m;
    return m;
  }
  return sblBrushSeedStatus();
}
function sblBrushEmit(ev, arg) {
  try { if (typeof socket != "undefined" && socket && socket.emit) { socket.emit(ev, arg); } } catch (eBrushEmit) {}
}
function sblBrushRequest(check) { sblBrushEmit('sblBrushGet', { check: !!check }); }
function sblBrushHoursText(h) { return (Math.round(h * 10) / 10).toString(); }
function sblBrushDateText(iso) {
  var d = new Date(iso);
  if (isNaN(d.getTime())) { return String(iso || ""); }
  return d.toLocaleDateString() + ", " + d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
function sblBrushWarnText(st) {
  // Dennis's sentence, in his form. With no change on
  // record the sentence says that instead -- the hours
  // then count from the start of the job log.
  var h = sblBrushHoursText(st.carveHoursSince);
  if (st.hasBaseline) {
    return "Check your brushes \u2014 it's been " + h + " hours since the last change and you may need to change them.";
  }
  return "Check your brushes \u2014 the job log already holds " + h + " hours of carving and no brush change has been recorded yet. If the brushes are old, change them and log the change.";
}
function sblBrushReceive(st) {
  // The server's brush state arrived (websocket.js
  // forwards the 'sblBrush' answer here): mirror it,
  // refill an open Brush dialog from it, and -- only
  // when this answer was asked for as a check (program
  // start, job completion) -- run the warning.
  if (!st || typeof st.limitHours != "number" || typeof st.carveHoursSince != "number" || !Array.isArray(st.changes)) { return; }
  sblBrushStatusCache = st;
  sblBrushMirrorSave(st);
  sblBrushFill();
  if (st.check && st.overLimit) { sblBrushMaybeWarn(st); }
}
function sblBrushWarnKey(st) { return (st.lastChangeAt || "none") + "|" + st.limitHours; }
function sblBrushMarkWarned(st) {
  sblStoreSave(SBL_BRUSH_WARN_KEY, { key: sblBrushWarnKey(st), hours: st.carveHoursSince });
}
function sblBrushMaybeWarn(st) {
  // The anti-nag rule, in one place: the warning shows
  // once for a given last-change + limit state, and
  // speaks again only when a change is logged, the
  // limit moves, or 10 more carve hours have passed
  // since it last showed. An operator looking at the
  // Brush dialog itself is looking at the numbers, so
  // that counts as seeing the state -- no box stacks
  // on top of the dialog.
  if (document.getElementById("sblBrushLimit")) { sblBrushMarkWarned(st); return; }
  var w = sblStoreLoad(SBL_BRUSH_WARN_KEY);
  if (w && w.key === sblBrushWarnKey(st) && typeof w.hours == "number" && st.carveHoursSince < w.hours + 10) { return; }
  sblBrushMarkWarned(st);
  Metro.dialog.create({
    title: "<i class='fas fa-exclamation-triangle'></i> Check your brushes",
    content: "<p style='font-size: 1.1em;'>" + sblBrushWarnText(st) + "</p>" +
      "<p>The warning limit is <b>" + sblBrushHoursText(st.limitHours) + " hours</b>. Less than 1/8 inch of carbon left before the copper reaches the end of the brush slot means roughly 3 hours of life left - that is change-now territory.</p>" +
      "<p>If you change them now, log the change and the hours count starts over.</p>",
    toTop: true, width: 560, clsDialog: "dark",
    actions: [
      { caption: "I changed them - log it", cls: "js-dialog-close", onclick: function() { sblBrushLogChange(); } },
      { caption: "Close", cls: "js-dialog-close", onclick: function() {} }
    ]
  });
}
function sblBrushFill() {
  var st = sblBrushStatus();
  var statusEl = document.getElementById("sblBrushStatus");
  if (!statusEl) { return; }
  var hours = "<b>" + sblBrushHoursText(st.carveHoursSince) + " hours</b> carved since the last change";
  var line;
  if (st.hasBaseline) {
    line = "Last brush change: <b>" + sblBrushDateText(st.lastChangeAt) + "</b><br>" + hours + " (limit: " + sblBrushHoursText(st.limitHours) + " hours).";
  } else {
    line = "<b>No brush change recorded yet</b> - the hours are counted from the start of the job log.<br>" + hours + " (limit: " + sblBrushHoursText(st.limitHours) + " hours).";
  }
  if (st.overLimit) {
    line += "<br><span class='fg-red'><b>Past the limit.</b> " + sblBrushWarnText(st) + "</span>";
  }
  statusEl.innerHTML = line;
  sblSetField("sblBrushLimit", st.limitHours);
  var listEl = document.getElementById("sblBrushList");
  if (listEl) {
    if (!st.changes.length) {
      listEl.innerHTML = "<i>No brush changes recorded yet.</i>";
    } else {
      var rows = "";
      for (var i = st.changes.length - 1; i >= 0; i--) {
        rows += "<div>Brush change - " + sblBrushDateText(st.changes[i].at) + "</div>";
      }
      listEl.innerHTML = rows;
    }
  }
  var todayEl = document.getElementById("sblBrushToday");
  if (todayEl) { todayEl.innerHTML = "The change is stamped with today's date: <b>" + sblBrushDateText(new Date().toISOString()) + "</b>."; }
}
function sblBrushOpen() {
  var html =
    "<p>Brush Maintenance keeps the router's carbon brushes on a clock: log each change, and the program counts the carve hours since it, and warns you before worn brushes can stop a carve cold.</p>" +
    "<p id='sblBrushStatus'></p>" +
    "<fieldset style='border:1px solid #555; padding:8px; margin-bottom:8px;'><legend>The brush change log</legend>" +
    "<div id='sblBrushList' style='max-height:120px; overflow-y:auto; margin-bottom:8px;'></div>" +
    "<p id='sblBrushToday'></p>" +
    "<p><button class='button success' onclick='sblBrushLogChange()'>Log brush change</button></p></fieldset>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Warn me at (carve hours since a change)</label><div class='cell-sm-6'><input type='number' step='any' id='sblBrushLimit'></div></div>" +
    "<p><button class='button' onclick='sblBrushSaveLimit()'>Save the limit</button></p>" +
    "<p>DeWalt's own book for the DWP611 says to check the brushes at about 100 hours of use, so the limit starts at 100. And looking good and being good are two different animals: the real check is the carbon left. Less than 1/8 inch of carbon before the copper reaches the end of the brush slot means roughly 3 hours of life left - change-now territory, not check-soon.</p>" +
    "<p id='sblBrushMsg' class='fg-red'></p>" +
    "<p><button class='button js-dialog-close'>Close</button></p>";
  Metro.dialog.create({ title: "<i class='fas fa-brush'></i> Brush Maintenance", content: html, toTop: true, width: 620, clsDialog: "dark" });
  sblBrushFill();
  sblBrushRequest(false);
}
function sblBrushLogChange() {
  // The server stamps the date and broadcasts the new
  // state; sblBrushReceive refills the box from it, so
  // what is on screen is the saved truth.
  sblBrushEmit('sblBrushLogChange');
  sblSetHtml("sblBrushMsg", "");
}
function sblBrushSaveLimit() {
  var v = parseFloat(sblFieldStr("sblBrushLimit"));
  if (!isFinite(v) || !(v > 0)) { sblSetHtml("sblBrushMsg", "Type the limit as a number of hours above zero."); return; }
  sblSetHtml("sblBrushMsg", "");
  sblBrushEmit('sblBrushSetLimit', { limitHours: v });
}
// --- SBL Brush Maintenance (main-v53, v3.6.0, Dec 15 2026) END -----


// --- SBL Tool Sheet (main-v40, v3.4.0, Dec 13 2026) BEGIN ---
// THE TOOL SHEET (Dennis, Dec 13 2026 ~14:20-14:31 EST).
// After a tool setup -- wood + bit + the user's own machine
// profile -- the program writes the sheet: a plain-language
// document in Dennis's pattern ("hey with this wood ... and
// using your belt fed machine with a Dewalt Router you need
// a speed of this and your dial setting at this"), carrying
// the setup for BOTH the 3D roughing pass and the 3D
// finishing pass, to be entered in the user's own CAM
// program (Aspire / VCarve / Carveco) when they generate
// their toolpaths. The numbers come from the tool setup's
// own math (sblLibAdvice): feed derived from the wood's
// hardness and the machine's actual RPM by chip load,
// flutes counted, depth per pass and stepover carried too
// (Dennis, ~14:30 EST). The hardness itself stays under
// the hood -- it is never printed (Dennis, ~14:25 EST:
// "They don't even need it to tell him the Janka
// hardness"). When the wizard holds a measured, dimensioned
// piece, the sheet carries the piece too -- measured true
// size, finished size, the stored 0,0, finished height --
// and the DXF export (surfToolSheetDxf, in the surfacing
// wizard's file, where the geometry lives) draws it.
// Everything is read off stored data; nothing is re-typed.
function sblTsIn(mm, dp) { return (mm / 25.4).toFixed(typeof dp === "number" ? dp : 2); }
function sblTsMm(mm) { return (Math.round(mm * 10) / 10).toFixed(1); }
function sblTsEsc(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function sblToolSheetPiece() {
  if (typeof surfToolSheetPieceData !== "function") { return { ok: false, reason: "The Flattening & Dimensioning wizard's data is not available in this window." }; }
  try { return surfToolSheetPieceData(); } catch (e) { return { ok: false, reason: "The measured piece could not be read." }; }
}
function sblToolSheetText() {
  var lib = sblLibLoad();
  var prof = sblMachineLoad();
  var pick = sblSetupPickLoad() || {};
  var bit = (pick.bitId && sblById(lib.bits, pick.bitId)) || (lib.bits && lib.bits.length ? lib.bits[0] : null);
  var wood = (pick.woodId && sblById(lib.woods, pick.woodId)) || (lib.woods && lib.woods.length ? lib.woods[0] : null);
  var adv = null, router = null;
  if (prof) {
    router = sblById(lib.routers, prof.cutter);
    if (bit && wood) {
      adv = sblLibAdvice({ travelX: prof.travelX, travelY: prof.travelY, travelZ: prof.travelZ, cutter: prof.cutter, drive: pick.drive || prof.drive }, lib, bit.id, wood.id);
    }
  }
  var driveWord = prof ? (prof.drive === "belt" ? "belt driven" : (prof.drive === "leadscrew" ? "lead screw" : (prof.drive === "servo" ? "servo" : String(prof.drive || "")))) : "";
  var L = [];
  L.push("SBL MISSION CONTROL - TOOL SHEET");
  L.push("Take this into your CAM program (Aspire / VCarve / Carveco): these are the numbers to enter when you generate the 3D roughing and 3D finishing toolpaths.");
  L.push("");
  if (adv) { L.push(adv.text); L.push(""); }
  L.push("MACHINE");
  if (prof) {
    L.push("  Drive: " + driveWord);
    if (router) { L.push("  " + (router.kind === "spindle" ? "Spindle: " : "Router: ") + router.name); }
  } else {
    L.push("  No machine profile yet - set one under This Is My Machine, and this sheet will speak to your machine.");
  }
  L.push("");
  L.push("TOOL SETUP");
  if (bit) { L.push("  Bit: " + bit.name + " - " + bit.diaMm + " mm (" + sblTsIn(bit.diaMm, 3) + " in), " + (bit.flutes || 1) + " flutes"); }
  if (wood) { L.push("  Wood: " + wood.name); }
  L.push("");
  if (adv) {
    var speedLine = adv.dial !== null ? ("dial setting " + adv.dial + " (" + sblFmtNum(adv.rpm) + " RPM)") : (router && router.kind === "spindle" ? (sblFmtNum(adv.rpm) + " RPM") : ("about " + sblFmtNum(adv.rpm) + " RPM"));
    L.push("3D ROUGHING PASS");
    L.push("  Speed: " + speedLine);
    L.push("  Feed rate: " + adv.passes.roughing.feedIpm + " in/min");
    L.push("  Depth per pass: " + adv.passes.roughing.depthIn.toFixed(3) + " in (" + sblTsMm(adv.passes.roughing.depthMm) + " mm)");
    L.push("");
    L.push("3D FINISHING PASS");
    L.push("  Speed: " + speedLine);
    L.push("  Feed rate: " + adv.passes.finishing.feedIpm + " in/min");
    var soIn = bit ? (bit.diaMm * (adv.passes.finishing.stepoverPct || 0) / 100) / 25.4 : 0;
    L.push("  Stepover: " + adv.passes.finishing.stepoverPct + "% of bit diameter (" + soIn.toFixed(3) + " in)");
    L.push("");
  } else {
    L.push("Once your machine is set up (This Is My Machine) and a tool is picked (Tool Setup), this sheet carries the speed, the dial setting or RPM, the feed rate, the depth per pass and the stepover for both passes.");
    L.push("");
  }
  L.push("THE PIECE (from the Flattening & Dimensioning wizard)");
  var pd = sblToolSheetPiece();
  if (pd && pd.ok) {
    if (pd.depths && pd.depths.length === 2 && Math.abs(pd.depths[1] - pd.depths[0]) > 0.5) {
      L.push("  Measured true size: " + sblTsIn(pd.measW) + " in wide, " + sblTsIn(pd.depths[0]) + " in deep at one end and " + sblTsIn(pd.depths[1]) + " in at the other (" + sblTsMm(pd.measW) + " mm wide)");
    } else {
      L.push("  Measured true size: " + sblTsIn(pd.measW) + " in wide x " + sblTsIn(pd.measL) + " in deep (" + sblTsMm(pd.measW) + " x " + sblTsMm(pd.measL) + " mm)");
    }
    if (pd.targetSet) {
      L.push("  Finished size: " + sblTsIn(pd.finW) + " in wide x " + sblTsIn(pd.finL) + " in deep (" + sblTsMm(pd.finW) + " x " + sblTsMm(pd.finL) + " mm)");
    } else {
      L.push("  Finished size: the measured size (no finished size was set in the wizard)");
    }
    L.push("  This piece's 0,0: X " + sblTsMm(pd.origin.x) + ", Y " + sblTsMm(pd.origin.y) + " in machine coordinates - stored with the piece");
    if (pd.finishMm > 0) { L.push("  Finished height: " + sblTsIn(pd.finishMm, 3) + " in (" + sblTsMm(pd.finishMm) + " mm)"); }
    L.push("  The DXF export draws this piece's true outline" + (pd.targetSet ? " and its finished rectangle" : "") + " at real size, with the drawing's origin on this 0,0 - import it into your CAM program and the shape lands true-sized with its corner at the origin.");
  } else {
    L.push("  " + (pd ? pd.reason : "No measured piece is on record."));
  }
  return L.join("\n");
}
function sblToolSheetOpen() {
  var pd = sblToolSheetPiece();
  var dxfBtn = (pd && pd.ok)
    ? "<button class='button primary' onclick='sblToolSheetSaveDxf()'>Save DXF (.dxf)</button>"
    : "<button class='button primary' disabled>Save DXF (.dxf)</button>";
  var dxfNote = (pd && pd.ok)
    ? "<p>The DXF carries the piece's true outline" + (pd.targetSet ? " and its finished rectangle" : "") + " at real size, with the drawing's origin on the piece's 0,0 - import it into Aspire, VCarve or Carveco.</p>"
    : "<p class='fg-amber'>No DXF yet: " + sblTsEsc(pd ? pd.reason : "") + "</p>";
  var html =
    "<p>Your tool setup, written out plain - the numbers to carry into your CAM program - with your measured piece when there is one.</p>" +
    "<textarea id='sblTsText' readonly rows='18' style='width:100%; font-family:monospace; margin:8px 0;'></textarea>" +
    dxfNote +
    "<p id='sblTsMsg' class='fg-red'></p>" +
    "<p><button class='button success' onclick='sblToolSheetSaveText()'>Save sheet (.txt)</button> " + dxfBtn + " <button class='button' onclick='sblToolSheetPrint()'>Print</button> <button class='button js-dialog-close'>Close</button></p>";
  Metro.dialog.create({ title: "<i class='fas fa-file-alt'></i> Tool Sheet", content: html, toTop: true, width: 640, clsDialog: "dark" });
  var ta = document.getElementById("sblTsText");
  if (ta) { ta.value = sblToolSheetText(); }
}
function sblToolSetupSheet() {
  // From the Tool Setup dialog: the sheet is made for the
  // setup on screen right now -- the pick is stored first
  // (the verified save), then the sheet opens on it.
  var bitId = sblFieldStr("sblLibBitSel");
  var woodId = sblFieldStr("sblLibWoodSel");
  var drive = sblFieldStr("sblLibDriveSel");
  if (bitId || woodId) { sblSetupPickSave({ bitId: bitId, woodId: woodId, drive: drive || "belt" }); }
  sblToolSheetOpen();
}
function sblToolSheetMsg(t) { sblSetHtml("sblTsMsg", t); }
function sblToolSheetSaveText() {
  var ta = document.getElementById("sblTsText");
  var text = ta ? ta.value : sblToolSheetText();
  invokeSaveAsDialog(new Blob([text], { type: "text/plain" }), "tool-sheet.txt");
}
function sblToolSheetSaveDxf() {
  if (typeof surfToolSheetDxf !== "function") { sblToolSheetMsg("The DXF export is not available in this window."); return; }
  var r = null;
  try { r = surfToolSheetDxf(); } catch (e) { r = null; }
  if (!r || !r.ok) { sblToolSheetMsg(r ? r.reason : "The DXF could not be drawn."); return; }
  invokeSaveAsDialog(new Blob([r.dxf], { type: "application/dxf" }), "tool-sheet.dxf");
}
function sblToolSheetPrint() {
  var ta = document.getElementById("sblTsText");
  var text = ta ? ta.value : sblToolSheetText();
  var w = null;
  try { w = window.open("", "_blank"); } catch (e) { w = null; }
  if (!w) { sblToolSheetMsg("The print window was blocked - save the sheet as a file instead."); return; }
  w.document.write("<html><head><title>SBL Mission Control - Tool Sheet</title></head><body><pre style=\"font-family:monospace; font-size:13px;\">" + sblTsEsc(text) + "</pre></body></html>");
  w.document.close();
  try { w.focus(); w.print(); } catch (e) {}
}
// --- SBL Tool Sheet (main-v40, v3.4.0, Dec 13 2026) END -----

// --- SBL Minimizable dialogs (main-v41, v3.4.1, Dec 13 2026) BEGIN ---
// MINIMIZABLE DIALOGS (Dennis, Dec 13 2026 ~15:20 EST: "I'd
// like to be able to minimize those dialog boxes" -- and
// ~15:21 EST, the placement ruled by him: the title bar
// DOCKS AT THE BOTTOM OF THE SCREEN). In his v3.4.0 video
// the wizard dialog covered the DRO while he set an edge
// and there was no way to tuck it aside. Now every Metro
// pop-up carries a minimize button on its title bar.
// Minimized: the dialog's body (content + actions) hides,
// its width narrows to a dock strip, and the title bar sits
// on the bottom edge of the screen -- several minimized
// dialogs line up side by side, none over another. Click
// the docked title bar (or its button again) and the dialog
// comes back at the size and place it left, with everything
// typed into it untouched: minimizing hides, it never
// closes. Central, like the v3.2.1 drag: one observer +
// one delegated click handler cover every dialog, created
// now or later, from any part of the program. The drag
// handler already refuses presses on title-bar buttons, so
// the minimize button never starts a drag, and a minimized
// dialog is not draggable (the drag handler checks the
// sbl-minimized class) until it is restored. Per-open state
// only: a reopened dialog starts unminimized, as before.
// SBL (v3.6.0 amend 13): the docked strip's width,
// named once -- sblMinSet narrows a minimized dialog
// to it and the dock layout steps by it. The value is
// the 264 the feature has always used; only the
// naming is new.
var SBL_DOCK_WIDTH = 264;

var sblDockedDialogs = []; // minimized dialogs, in dock order

function sblMinHasClass(el, cls) {
  return !!(el && el.classList && typeof el.classList.contains === 'function' && el.classList.contains(cls));
}

function sblMinTitleOf(dlg) {
  if (!dlg || !dlg.children) { return null; }
  for (var i = 0; i < dlg.children.length; i++) {
    if (sblMinHasClass(dlg.children[i], 'dialog-title')) { return dlg.children[i]; }
  }
  return null;
}

function sblMinDialogOf(node) {
  var n = node;
  while (n && n !== document) {
    if (sblMinHasClass(n, 'dialog')) { return n; }
    n = n.parentNode;
  }
  return null;
}

function sblMinLayoutDock() {
  var x = 8;
  for (var i = 0; i < sblDockedDialogs.length; i++) {
    var el = sblDockedDialogs[i];
    el.style.left = x + 'px';
    el.style.top = 'auto';
    el.style.bottom = '0px';
    x += (el.offsetWidth || SBL_DOCK_WIDTH) + 8;
  }
}

function sblMinHideOverlay(dlg, hide) {
  // Metro parks the dialog's overlay right before it in
  // the DOM. While the dialog is docked the overlay goes
  // too -- a dimmed, blocked screen behind a tucked-away
  // title bar would defeat the whole point (Dennis needs
  // the DRO and the machine controls back). Best-effort:
  // only a sibling that is plainly an overlay is touched.
  try {
    var sib = dlg.previousElementSibling;
    if (sib && String(sib.className || '').indexOf('overlay') >= 0) {
      if (hide) {
        if (typeof sib.__sblMinDisplay === 'undefined') { sib.__sblMinDisplay = sib.style.display || ''; }
        sib.style.display = 'none';
      } else if (typeof sib.__sblMinDisplay !== 'undefined') {
        sib.style.display = sib.__sblMinDisplay;
        delete sib.__sblMinDisplay;
      }
    }
  } catch (e) {}
}

function sblMinSet(dlg, minimize) {
  if (!dlg) { return; }
  var isMin = sblMinHasClass(dlg, 'sbl-minimized');
  if (minimize === isMin) { return; }
  var i;
  if (minimize) {
    var st = {
      left: dlg.style.left || '', top: dlg.style.top || '', bottom: dlg.style.bottom || '',
      width: dlg.style.width || '', height: dlg.style.height || '', hidden: []
    };
    for (i = 0; i < dlg.children.length; i++) {
      var ch = dlg.children[i];
      if (!sblMinHasClass(ch, 'dialog-title')) {
        st.hidden.push({ el: ch, display: ch.style.display || '' });
        ch.style.display = 'none';
      }
    }
    dlg.__sblMinState = st;
    if (dlg.classList && typeof dlg.classList.add === 'function') { dlg.classList.add('sbl-minimized'); }
    dlg.style.position = 'fixed';
    dlg.style.width = SBL_DOCK_WIDTH + 'px';
    // SBL (v3.6.0 amend 4, Dec 15 2026): the HEIGHT is
    // saved above and let go here. Until now nothing
    // saved or cleared it, and the press that opened
    // this path had just pinned the FULL height inline
    // (the drag's size pin), so the "minimized" dialog
    // stayed a 264 x full-height box floating where its
    // bottom edge landed -- measured in the rig at
    // 264 x 790, its title bar mid-screen -- instead of
    // the title strip docked on the bottom edge this
    // feature was built to be. With the height released
    // to 'auto', the docked box wraps the one child
    // still showing -- the title bar -- and bottom: 0
    // in the dock layout puts that strip on the bottom
    // edge, where a docked dialog belongs.
    dlg.style.height = 'auto';
    sblDockedDialogs.push(dlg);
    sblMinHideOverlay(dlg, true);
    sblMinLayoutDock();
  } else {
    var idx = sblDockedDialogs.indexOf(dlg);
    if (idx >= 0) { sblDockedDialogs.splice(idx, 1); }
    var st2 = dlg.__sblMinState || { left: '', top: '', bottom: '', width: '', height: '', hidden: [] };
    for (i = 0; i < st2.hidden.length; i++) { st2.hidden[i].el.style.display = st2.hidden[i].display; }
    dlg.style.left = st2.left;
    dlg.style.top = st2.top;
    dlg.style.bottom = st2.bottom;
    dlg.style.width = st2.width;
    dlg.style.height = st2.height || ''; // SBL amend 4: the saved height comes back with the rest
    if (dlg.classList && typeof dlg.classList.remove === 'function') { dlg.classList.remove('sbl-minimized'); }
    delete dlg.__sblMinState;
    sblMinHideOverlay(dlg, false);
    sblMinLayoutDock();
  }
  var btn = dlg.__sblMinBtn;
  if (btn) { btn.textContent = minimize ? '+' : '\u2013'; btn.title = minimize ? 'Restore this dialog' : 'Minimize this dialog'; }
}

function sblMinToggle(dlg) { sblMinSet(dlg, !sblMinHasClass(dlg, 'sbl-minimized')); }

function sblMinDecorate(dlg) {
  if (!dlg || dlg.__sblMinDecorated) { return; }
  var title = sblMinTitleOf(dlg);
  if (!title || typeof document === 'undefined' || typeof document.createElement !== 'function') { return; }
  var btn = document.createElement('button');
  btn.type = 'button';
  // SBL (v3.6.0 amend 16, Dec 15 2026): no Metro
  // button classes -- the filled square button
  // was the big white box on the title in
  // Dennis's photo of the New Project dialog (a
  // filled 36px
  // Metro block, flowing inline right after the
  // title words, mid-header). The button wears only
  // its own class now; the injected stylesheet
  // below stands it at the title bar's top right,
  // beside the closer -- a plain dash the closer's
  // own size, like every standard window.
  btn.className = 'sbl-dialog-min-btn';
  btn.textContent = '\u2013';
  btn.title = 'Minimize this dialog';
  btn.addEventListener('click', function(ev) {
    if (ev && ev.stopPropagation) { ev.stopPropagation(); }
    sblMinToggle(dlg);
  });
  // Ride at the front of the title bar's own controls: just
  // before the closer when there is one, else at its end.
  var closer = null;
  for (var i = 0; i < title.children.length; i++) {
    if (sblMinHasClass(title.children[i], 'closer')) { closer = title.children[i]; break; }
  }
  if (closer && title.insertBefore) { title.insertBefore(btn, closer); } else { title.appendChild(btn); }
  dlg.__sblMinDecorated = true;
  dlg.__sblMinBtn = btn;
}

function sblMinDecorateAll(root) {
  var scope = root || document;
  if (!scope || typeof scope.querySelectorAll !== 'function') { return; }
  var list = scope.querySelectorAll('.dialog');
  for (var i = 0; i < list.length; i++) { sblMinDecorate(list[i]); }
}

function sblMinOnClick(e) {
  // A click anywhere on a DOCKED title bar restores its
  // dialog (the button toggles too, through its own
  // handler, which stops this one from also firing).
  if (!e || !e.target) { return; }
  var dlg = sblMinDialogOf(e.target);
  if (!dlg || !sblMinHasClass(dlg, 'sbl-minimized')) { return; }
  var title = sblMinTitleOf(dlg);
  var n = e.target, onTitle = false;
  while (n && n !== dlg) { if (n === title) { onTitle = true; break; } n = n.parentNode; }
  if (onTitle) { sblMinSet(dlg, false); }
}

if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  document.addEventListener('click', sblMinOnClick);
  try {
    var sblMinStyle = document.createElement('style');
    // SBL (v3.6.0 amend 13, audit B-N1): the docked
    // title stays on ONE line. At the dock width the
    // long wizard titles wrapped, and the strip stood
    // two lines tall (rig-measured 264 x ~127) instead
    // of the one-line strip a docked window should be.
    // Now the title never wraps and a truly long one
    // ellipsises, and the restore button rides at the
    // strip's top right, beside the closer, instead of
    // being pushed off the end of the unwrapped line.
    // SBL (v3.6.0 amend 16, Dec 15 2026): the same
    // stylesheet now also carries the standard
    // window pair for the OPEN dialog. The minimize
    // button stands at the title bar's top right in
    // the closer's own 36px box (right: 40px, just
    // left of the closer at right: 4px) -- dash and
    // cross on one baseline -- and the title keeps
    // 76px of right padding so its words never run
    // under the pair. Metro appends a closer to
    // every dialog but hides it (its create default
    // is closeButton: false, and nothing here asks);
    // the display rules below let Metro's own closer
    // show -- except docked (the strip never had
    // one; amend 13's geometry stands) and except a
    // dialog that opted out in its markup
    // (data-close-button="false").
    sblMinStyle.textContent = '.dialog.sbl-minimized { z-index: 1050 !important; } .dialog.sbl-minimized .dialog-title { cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .dialog.sbl-minimized .dialog-title .sbl-dialog-min-btn { position: absolute; top: 4px; right: 30px; margin-right: 0; } .dialog .dialog-title { padding-right: 76px; } .dialog .dialog-title .sbl-dialog-min-btn { position: absolute; top: 4px; right: 40px; width: 36px; height: 36px; padding: 0; margin: 0; background: transparent; border: 0; box-shadow: none; -webkit-appearance: none; appearance: none; color: inherit; font-family: inherit; font-size: 20px; line-height: 36px; text-align: center; cursor: pointer; z-index: 101; } .dialog .dialog-title .sbl-dialog-min-btn:hover { background: rgba(127, 127, 127, 0.3); } .dialog .closer { display: block !important; } .dialog.sbl-minimized .closer { display: none !important; } .dialog[data-close-button="false"] .closer { display: none !important; }';
    (document.head || document.documentElement).appendChild(sblMinStyle);
  } catch (sblMinStyleErr) {}
  sblMinDecorateAll(document);
  if (typeof MutationObserver !== 'undefined' && document.body) {
    var sblMinObserver = new MutationObserver(function(muts) {
      for (var i = 0; i < muts.length; i++) {
        var added = muts[i].addedNodes || [];
        for (var j = 0; j < added.length; j++) {
          var node = added[j];
          if (!node || node.nodeType !== 1) { continue; }
          if (sblMinHasClass(node, 'dialog')) { sblMinDecorate(node); }
          else { sblMinDecorateAll(node); }
        }
      }
    });
    sblMinObserver.observe(document.body, { childList: true, subtree: true });
  }
}
// --- SBL Minimizable dialogs (main-v41, v3.4.1, Dec 13 2026) END -----



// --- SBL Built-in Help (main-v45, v3.5.3, Dec 13 2026) BEGIN ---
// THE BUILT-IN HELP SYSTEM (Dennis, Dec 13 2026
// ~16:34-16:37 EST): thorough (the whole program),
// searchable (type a word, land on the page), and
// DIALOG-BY-DIALOG -- "I press button X. Dialog pops
// up -- shows user exactly what's in the dialog and
// breaks it down so a 12 year old could understand."
// Every dialog and screen in the program has a page
// below: the page names the screen by its own title,
// then walks through everything in it -- each field,
// button and number, in the order it appears -- in
// plain words. The entry list began as the 34-entry
// inventory in hotkeys-help-audit-v352.md; v3.6.0's
// amend 9 adds the three pages that version's new
// features were missing -- the Auto-Run Queue, Shop
// Overhead, and the Dimension Wizard's own walk --
// 37 in all, none skipped. The content is data in this
// file: it ships with the build, works offline, and
// never phones home. Entry point: the ribbon's Help
// button (app-index-v61) calls sblHelpOpen(). F1 is
// unchanged -- it opens the Troubleshooting tab, as
// it always has, and that tab has its own page here.
var SBL_HELP_GROUPS = [
  "Getting started",
  "The Dimension Wizard - measuring and flattening a slab",
  "Your machine and your tools",
  "Running jobs and picking up where you left off",
  "Keys, macros and handy tools",
  "Settings",
  "When something goes wrong",
  "Updates, support and feedback"
];
var SBL_HELP_ENTRIES = [
  { id: "splash-startup", group: "Getting started", title: "Starting the program", screen: "SBL Mission Control - the opening screen",
    intro: "When you open SBL Mission Control, this is what happens, in order. Nothing here needs you to do anything - it is just so the opening never surprises you.",
    items: [
      ["The thunder opening", "The program opens with its lightning and thunder opening. It lasts a few seconds and goes away by itself. It is just a hello."],
      ["The main window", "Then the main window appears. This is where you connect to the machine and run jobs. The big button row at the top is called the ribbon."],
      ["If a job was left unfinished", "If a job stopped last time and was never finished, a box pops up first, before anything else, asking if you want to pick that job up again. That box has its own help page: Unfinished job."],
      ["The wizard opening by itself", "The Surfacing / Flattening Wizard opens on its own only after three things have happened: the machine is connected, the alarm is unlocked, and you have homed the machine this session. If it has not opened, one of those three has not happened yet. You can always open a wizard yourself - the Flattener button or the Dimension Wizard button on the ribbon."]
    ], keys: "start; opening; splash; thunder; when i open the program" },
  { id: "machine-control", group: "Getting started", title: "Machine Control - the main screen", screen: "Machine Control",
    intro: "This is the screen you live on. It connects to the machine, shows where the cutter is, moves the cutter, and runs jobs. Here is what is on it.",
    items: [
      ["Machine Connection", "Pick your controller from the list - on a USB machine it is a COM port, like COM3. Then press Connect. The button turns into Disconnect while you are connected. Scan Network looks for a controller on your Wi-Fi instead."],
      ["The position numbers (the DRO)", "The big X, Y and Z numbers show where the cutter is right now, in your work coordinates. Work coordinates are measured from the zero you set. The machine also keeps a machine position, measured from its home corner."],
      ["Set zero", "The small menus beside each axis set zero for that axis: they tell the machine 'right here is 0'. There is also a set-zero for all axes at once."],
      ["Jog buttons", "The arrow buttons move the cutter. X moves it left and right, Y moves it toward you and away from you, Z moves it up and down."],
      ["Incremental Jog and Continuous Jog", "Incremental means one press moves one step, then stops. Continuous means the cutter keeps moving while you hold the button. The step buttons pick how big a step is."],
      ["Home", "Sends every axis to its home switches, so the machine knows exactly where it is. Home the machine after you connect, and after any stop or power loss."],
      ["Probe", "Opens the Probing Wizard, which finds edges and the top of your work with a touch plate or probe. It has its own help page: Probing Wizard."],
      ["Check Size", "Runs the cutter around the outside of the loaded job without cutting, so you can see the job fits on your wood before you start."],
      ["Open GCODE", "Opens a job file from your computer. The job loads into the editor and the 3D preview draws it."],
      ["Run, Pause, Resume and Stop", "Run starts the loaded job. Pause holds it - and in this version the bit lifts a little way clear of the work while it is held. Resume first lowers the bit back to the exact depth it paused at, then starts the job again; if the program cannot be sure the bit is back at that depth, it will not resume and it tells you why. Stop ends the job."],
      ["Resume Job", "This button appears when a job was interrupted. It opens the resume helper, which walks you through picking the job up where it stopped. Help page: Resume interrupted job."],
      ["The override sliders", "While a job runs, these sliders nudge the feed rate (how fast the cutter moves through the wood), the spindle speed, and the jog speed, up or down from what the file asked for. 100% means 'just what the file says'."],
      ["The console", "The typing line and log at the bottom. The log shows everything the machine says. You can type a command on the line and press Enter to send it straight to the controller. While you are typing there, your keys are typing - they never jog the machine."],
      ["The G-code editor tab", "Shows the loaded job as text - one line per move. You can look through it and make small edits before running."],
      ["The 3D viewer", "Draws the job as a picture you can turn around, so you can see the toolpath before you cut."],
      ["The Macros tab", "Your saved macros: little recorded commands you run with one press. Help page: Macros."],
      ["Projects", "The Projects button on the ribbon opens your saved projects - jobs the program remembers, so a repeat carve is pull-up-and-run."]
    ], keys: "connect; main screen; jog; where is everything; home screen" },
  { id: "mini-dro", group: "Getting started", title: "Mini Digital Readout", screen: "Mini Digital Readout",
    intro: "A small readout window of its own, so the position numbers are never buried under another window.",
    items: [
      ["What it is", "A small window that always stays on top and shows the live X, Y and Z position, big enough to read while you stand at the machine. It has no menu bar - no File, Edit, View, Window or Help across the top."],
      ["Turning it on and off", "The Mini Digital Readout button on the ribbon is its only switch: the button opens it, and the button closes it. The X in the window's own corner never closes it - the X only minimizes it, so the readout is tucked away, never gone."],
      ["Where it opens", "The first time it opens, it lands in the lower right corner of the screen, out from under your work. If you move it, it remembers where you left it and opens there from then on."],
      ["Jogging from the Mini DRO", "The window carries its own carriage jog controls: step buttons of .1, .01 and .001 in, and continuous jog while you hold a button down. The button holds onto your pointer while you hold it, and the travel runs in short segments, so the jog stops the moment you let go - even if your pointer slips off the button. There is no Stop or Abort control on this window."],
      ["Going to a number", "Tap the X, Y or Z number itself, type the position you want, and press Enter: the machine moves that one axis to that work position, and the other axes stay where they are. The number is read in the units the readout is showing. Z is one of the axes, so check the Z number before you press Enter - the bit goes to exactly that height. If the machine is not connected, the Mini DRO says so on its message line and nothing moves."],
      ["The job line", "While a job runs, a line under the position shows the job's estimated total time, the time left, and the percent complete, so one glance tells you how far along the carve is."],
      ["When it opens by itself", "Minimize the main window and the Mini DRO pops up by itself, so the numbers stay with you while the big window is out of the way. It also opens by itself for the whole Dimension Wizard slab walk, so you can watch the numbers while you move the cutter - and when the walk ends, it goes back to how it was before the walk."],
      ["Pause and Resume", "The Mini DRO has its own Pause and Resume buttons, so you can hold a job and start it again without walking back to the main window. Pause here is the same server pause as the main panel's - and in this version the bit lifts clear of the work while the job is held. Resume starts the job again right from the Mini DRO itself."]
    ], keys: "mini dro; small window; position window; readout; jog; pause" },
  { id: "flattener-main", group: "The Dimension Wizard - measuring and flattening a slab", title: "The Dimension Wizard - first screen", screen: "Dimension Wizard / Surfacing / Flattening Wizard (the title matches the button you opened it with)",
    intro: "This wizard flattens slabs and spoilboards. The first screen is only about the tool and the cut. Fill it in, then press Proceed.",
    items: [
      ["Units", "Millimeters or Inches. Every number on this screen is read in the units you pick here."],
      ["Surfacing Bit Diameter", "The width of the surfacing bit in the spindle, across its cutting edge. Measure the bit, not the shank."],
      ["Stepover", "How far the bit steps sideways between passes, as a percent of the bit's width. A smaller stepover makes a smoother surface but takes more passes. 40% is a good everyday pick."],
      ["Feedrate", "How fast the cutter travels through the wood. The Tool Setup row below can set this for you."],
      ["Spindle RPM", "How fast the spindle turns. On a router this is the speed your dial setting gives. The Tool Setup row below can work it out for you."],
      ["Tool Setup (Use my tool setup)", "Pick your bit and your wood, pick the flutes (O, 1, 2, 3 or 4 - O is a single-edge bit and counts as 1), and press Use my tool setup. The program fills in the Bit Diameter and Spindle RPM from that pick, and the Feedrate too - unless you typed a feedrate yourself, because a number you typed is yours and is never overwritten. Changing the flutes pick works the numbers out again on the spot."],
      ["The slab's size", "There is no Width or Length to type in on this screen: the six points you capture on the slab itself measure its size for you, corner to corner, with the bit's width taken out. Every pass is planned from those measurements."],
      ["Grain Direction", "Which way the wood grain runs. The wizard plans its passes around it."],
      ["Cut Depth per Pass", "How deep each pass may cut. Shallow passes are easier on the bit and the machine."],
      ["Final Cut Depth", "The total depth the job should reach by the last pass."],
      ["The tram note", "The note on the right warns: your spindle must stand straight up and down over the bed (that is called trammed). A tilted spindle leaves ridges and pits in a flattened surface."],
      ["Proceed", "Takes you to the second screen, The Slab, where the wizard checks the zero and asks what kind of slab you have."],
      ["Cancel", "Closes the wizard. Nothing is sent to the machine."]
    ], keys: "dimension wizard; flatten a slab; surfacing; first screen; spoilboard" },
  { id: "the-slab", group: "The Dimension Wizard - measuring and flattening a slab", title: "The Dimension Wizard - The Slab (second screen)", screen: "Dimension Wizard - The Slab / Surfacing / Flattening Wizard - The Slab (the title matches the button you opened it with)",
    intro: "The second screen makes sure Z is zeroed off the wasteboard first, then asks what kind of slab you are working with.",
    items: [
      ["Has the bit been changed?", "If Z was already zeroed in this wizard, it asks this first. Same bit still in the spindle: the stored zero stands - press No - same bit, use the stored zero. You changed the bit: its length is different, so press Yes - bit changed, zero again."],
      ["Did you zero?", "Every height in this wizard is measured up from the wasteboard, so Z zero has to live on the wasteboard, not on the slab. If you already zeroed there, press I already zeroed off the wasteboard. Nothing is sent to the machine; your word is what gets recorded."],
      ["Zero Z off the wasteboard", "If you have not zeroed: jog the bit down until it just touches the wasteboard, beside the slab, not on it, then press Set Z zero here."],
      ["Slab Flattening", "The measuring way: you jog to points on the slab itself and capture each height. On the capture screen you also pick the slab's shape - flat, or cupped. The wizard works the passes out by itself, un-cupping included."],
      ["Which side", "Side 1 - flatten first face, or Side 2 - flipped, finish to height. Side 2 asks for the Finished height: how thick the slab should be when it is done."],
      ["Slab Flattening - capture the six heights", "Opens the measuring screens: the loop walk around the slab. In the Dimension Wizard the same button reads 'Dimensioning - capture the six points'. Help page: The loop walk."],
      ["Build the job", "Makes the flattening job from everything measured so far and loads it, ready to run."],
      ["Flat - build the job", "A plain surfacing pass over the slab the six captured points measure. It needs the points captured first - they are what sets the size now."],
      ["Close", "Closes this screen, and stops any jog travel still running."]
    ], keys: "second screen; the slab; zero; wasteboard; which side" },
  { id: "loop-walk", group: "The Dimension Wizard - measuring and flattening a slab", title: "The loop walk - measuring the slab in one trip", screen: "Slab Flattening - Capture The Six Heights (the walk)",
    intro: "The walk takes you once around the slab. At each stop it tells you exactly what to touch and which Set button to press. Four corners and six heights, one trip. There are no edges to set - the size of the slab comes from the points themselves.",
    items: [
      ["The picture", "The drawing shows your slab tipped toward you, the way you stand at the machine, front edge at the bottom. The six height points ride on the drawn surface - if you picked a cupped shape, the drawing is cupped too. A point's place on the drawing never moves: red means 'this is the one you are setting now', green means 'set'."],
      ["The Mini DRO", "It opens by itself for the whole walk, so you can watch the position numbers while you move the cutter."],
      ["What 'touch' means", "For an edge, bring the SIDE of the cutter until it just kisses the edge of the slab - not the middle of the bit. The program knows the bit's width and does the math. For a height, lower the bit until it just touches the top face."],
      ["Corner 1 (front-left): Y1, X1, Z1", "Y1: cutter in front of the slab, the back side of the cutter kissing the front edge - this edge is Y0. X1: cutter left of the slab, the right side of the cutter kissing the left edge. Z1: the bit touching the top of the corner."],
      ["Middle of the left end: Z2", "Slide along the left end to its middle and touch the top face."],
      ["Corner 2 (back-left): Z3, X2, Y2", "Z3 first: touch the top of the corner. Then X2 on the left edge. Then Y2 with the cutter behind the slab, its front side kissing the back edge."],
      ["Corner 3 (back-right): Y3, X3, Z4", "Y3 on the back edge. X3: cutter right of the slab, the left side of the cutter kissing the right edge - this edge is where X = 0 comes from. Z4: touch the top of the corner."],
      ["Middle of the right end: Z5", "Slide along the right end to its middle and touch the top face."],
      ["Corner 4 (front-right): X4, Y4, Z6", "X4 on the right edge, Y4 on the front edge, then Z6 on top of the corner. That is the whole loop."],
      ["The Set buttons", "Each step has one Set button, named for its point - Set Y1, Set X1, and so on. Press it when the cutter is touching. The walk moves on by itself. Each step also has a Probe button (the Capture The Six Heights page explains it, under 'Probing a reading'), a Back button if you stepped past a point, and the live position numbers at the top of the column, so you can watch the cutter's position without opening anything else."],
      ["The number boxes", "You can also type a reading into a point's box instead of jogging to it - handy if you wrote the numbers down earlier. Type the number and press Enter to save it. Typing records the same point, the same way."],
      ["Safety: every Set turns continuous jog off", "After each Set, continuous jog is switched off, so the machine can never keep travelling on its own while you read the next step. Turn it back on yourself if you want it for the next move."],
      ["Stopping the walk", "You can stop the walk and come back later. Points already set are saved the moment they land - closing the wizard never loses them."]
    ], keys: "measure the slab; walk; set points; corners; how do i measure" },
  { id: "dimension-walk", group: "The Dimension Wizard - measuring and flattening a slab", title: "The Dimension Wizard walk - six stops, three readings each", screen: "Dimensioning - measure the slab in one walk",
    intro: "The Dimension Wizard measures the flipped slab with a walk of its own. Six stops around the slab, and at every stop you set that stop's own X, Y and height. This is the Side 2 walk - the slab has been flipped onto the true face Side 1 left - and the points are captured fresh on the flipped slab: the walk takes its numbers from the slab as it lies now, not from anything measured before the flip.",
    items: [
      ["Walk me around the slab", "The walk opens with its plan and this button. The capture screen's picture shows the slab, and the column at the picture's right holds the live position numbers and the walk itself."],
      ["The six stops, in order", "1 the front-left corner. 2 the middle of the left edge. 3 the back-left corner. 4 the back-right corner. 5 the middle of the right edge. 6 the front-right corner. The line under the walk's title keeps your place: a stop already set shows green, the stop you are on is bold."],
      ["Why the middles set X and Y too", "Stops 2 and 5 are whole points, not just heights. Each middle sets its own X, Y and height, because a bowed edge is measured where it actually bows - not where a straight line between the corners would put it."],
      ["Three readings at every stop", "Each stop has three rows - X, Y and Z, named for the stop: X1, Y1 and Z1 at stop 1, up to X6, Y6 and Z6 at stop 6. A reading that has not been set yet says 'not set'."],
      ["Set (the green button)", "Jog the cutter to the spot, then press that reading's Set button: the number is taken from the machine's live position - the same numbers the Mini DRO is showing. For an X or a Y, bring the SIDE of the cutter until it just kisses the slab's edge. For a Z, lower the bit until it just touches the top face."],
      ["The Mini DRO", "It opens by itself for the whole walk, so you can watch the position numbers while you move the cutter - and the Set buttons take their numbers from that same live position. When the walk ends, the Mini DRO goes back to how it was before the walk."],
      ["Probe", "Nearly every reading also has a Probe button: foil tape on the slab's edge, the probe clip on the bit, and the machine makes the last of the approach itself and takes the reading off the touch. The spindle stays OFF for every probe, and the first probe of a session needs the touch test first. One reading has no Probe - a middle stop's Y: that one is where you point the bit along the edge, and the panel says so in words."],
      ["Set typed", "You can type a reading into a stop's box instead of jogging to it: type the number, then press Enter or the Set typed button. A box whose contents are not a number is refused out loud, and nothing is captured."],
      ["I am entering the bit's EDGE, not its centre", "Tick this when the cutter's centre cannot reach the line - at the end of the machine's travel, say - and you jog until the bit's edge is on the line instead. The stored reading is moved half a bit diameter inward, to the centre the program works from."],
      ["Back, Next stop and Stop the walk", "Next stop moves on; at stop 6 it reads Finish the walk. Back steps back one stop. Stop the walk puts the walk away - readings already set are kept, and a stop with all three readings in has already landed its point."],
      ["Safety: every Set turns continuous jog off", "After each Set, continuous jog is switched off, so the machine can never keep travelling on its own while you read the next step. Turn it back on yourself if you want it for the next move."],
      ["What the six points fix", "The four corners fix the slab's true size and its squared frame - and corner 1, the front-left corner, becomes 0,0: the corner every job on this piece starts from. When all six stops are in, the walk says so. Then the review lets you check every number before anything is built - help page: Check your points and choose the finished size."]
    ], keys: "dimension walk; dimensioning walk; six stops; capture the six points; dimension wizard measuring; middles; bowed edge" },
  { id: "cup-setup", group: "The Dimension Wizard - measuring and flattening a slab", title: "Cup Setup - Measure The Slab", screen: "Cup Setup - Measure The Slab",
    intro: "The older measuring route for a cupped slab: six heights - the two ends of the slab, with a middle height for each end. The wizard works out how cupped the slab is from the six numbers.",
    items: [
      ["First: zero Z off the wasteboard", "Same rule as everywhere in this wizard: heights are measured up from the wasteboard. Set Z zero here does it. I already zeroed off the wasteboard takes your word for it."],
      ["The six rows", "Each row names a point - an end of the slab, or the middle of an end - and shows its height. The arrow marks the point you are on."],
      ["The height boxes", "Every row has a box you can type a height into. That is the crash-recovery door: if anything ever goes wrong mid-measure, you can type the numbers back in instead of measuring again."],
      ["Done", "Saves the six heights and takes you back. Then press Build the job on the wizard's second screen."],
      ["The red NOT SAVED warning", "If a height could not be saved, this screen says so in red. Keep the window open, write the numbers down, and get help - closing the program would lose them."]
    ], keys: "cup setup; cupped slab; six heights; old way" },
  { id: "capture-heights", group: "The Dimension Wizard - measuring and flattening a slab", title: "Capture The Six Heights", screen: "Dimension Wizard - Capture The Six Points / Slab Flattening - Capture The Six Heights (the title matches the button you opened it with)",
    intro: "This is the measuring screen the loop walk runs on. It holds the slab's shape, the plan, and the six heights.",
    items: [
      ["Slab profile", "Tell the wizard the slab's shape: No cup - flat profile; Cupped - U (low middle); Cupped - n (high middle). The drawing changes to match, and the passes are planned for that shape."],
      ["The plan", "Under the drawing, the wizard spells out the passes it will make from your six heights - how deep, and where. On a cupped profile it explains the un-cupping passes instead."],
      ["Is this the same slab?", "If all six heights are on record from an earlier measuring session, the wizard asks this before using them. Same slab: they stand, and you go straight to the review. Different slab: the old heights are cleared and you measure fresh."],
      ["Clear all captured points", "Throws away the points measured so far, so you can start the measuring over. The clear is saved, like every change."],
      ["Your points are saved as you go", "Every point is written down the moment it lands. Close the wizard, close the program - the points are still there when you come back, and measuring picks up at the first missing point."],
      ["Probing a reading", "With foil tape on the slab's edge and the probe clip on the bit, each reading's Probe button lets the machine make the last of the approach itself and take the reading off the electrical touch. The spindle stays OFF for every probe. The first probe of a session needs the touch test first: the program has to see the bit touch the foil once, so it knows the circuit works, before it trusts a probe. One exception: a middle point's Y in the Dimension Wizard has no Probe - that one is simply where you point the bit along the edge."],
      ["Squaring the job, and final dimensions", "If the slab sits skewed on the machine, the wizard squares the job frame to a true rectangle: corner 1 stays the anchor, the front edge is the reference line, and the flattening passes run parallel to that edge, so the finished piece comes out with right angles at its corners. The squaring is worked out from the captured corners with the standard trig -- sine, coziness and tangent. On the review you can also type the FINAL dimensions -- width, depth and finished thickness: the job finishes the piece at exactly those numbers, and a size the measured slab cannot give is refused out loud. When the squared frame cannot seat the size asked for -- a blank with an acute corner at corner 1 is the common case -- the wizard works out the largest true rectangle the blank does give and offers it instead: the max rectangular piece you can get from this blank. Take the offer and the job runs at that size, with the rectangle corner 1 as the new true 0,0. That new 0,0 is a dimensioning (Side 2) thing - surfacing on Side 1 never moves 0,0."]
    ], keys: "capture; six heights; slab profile; cupped; same slab" },
  { id: "two-sided", group: "The Dimension Wizard - measuring and flattening a slab", title: "Flattening both sides - Side 1, flip, Side 2", screen: "Side 1 - Flatten First Face / Side 1 - Then Flip / Side 2 - Final Thickness",
    intro: "A cupped or rough slab is a two-sided job. One side is flattened first, then the slab is flipped, and the second side is flattened against the true face the first side made.",
    items: [
      ["Side 1 - Flatten First Face", "This job flattens the face that is up. It only has to make ONE true, flat face - it does not promise a thickness yet."],
      ["Side 1 - Then Flip", "When Side 1 finishes, this box tells you to flip the slab over, so the flat face sits down on the wasteboard. Now the slab cannot rock, and the second side's heights are honest."],
      ["Side 2 - Final Thickness", "This job flattens the second face down to the Finished height you typed on The Slab screen - the thickness the slab should end at. You measure the slab again first: the flip moved everything, so Side 1's points do not carry over. Capture the six points fresh on the flipped slab, then run Side 2."],
      ["The bit question, again", "If you change the bit between sides, say so when asked: a different bit has a different length, and Z must be zeroed off the wasteboard again. Same bit: the stored zero stands."]
    ], keys: "flip; two sides; side 1; side 2; thickness" },
  { id: "review-dimension", group: "The Dimension Wizard - measuring and flattening a slab", title: "Check your points and choose the finished size", screen: "The review - after the six heights",
    intro: "After the walk, the wizard shows you what it measured and lets you check every number before anything is built. This is also where you can ask for an exact finished size.",
    items: [
      ["The locked outline", "The four corners joined up: the slab's true outline, drawn the way you stand at the machine. If the outline looks wrong, one of the points is wrong."],
      ["The point boxes (X1 to Y4, Z1 to Z6)", "Every measured number sits in its own box. A corner's X and Y share the corner's number: corner 1 is front-left, then around - 2 back-left, 3 back-right, 4 front-right. You can type a correction into any box."],
      ["The dimension boxes (finished width and length)", "Type the exact size you want the finished piece to be. The wizard works out where the piece sits on the slab and stores its 0,0 - anchored at corner 1, so X1, Y1 becomes X0, Y0. Beside width and length there is a third box: Finished thickness - the thickness the piece should end at."],
      ["When the size will not fit", "The wizard says so in plain words - 'Your dimensions will not be sufficient for this piece' - and offers the biggest piece the slab CAN make: 'The best we can make this piece is...' Press Use the best size to take the offer, or change your numbers. Often the offer is the biggest true rectangle the whole blank gives: 'The max rectangular piece you can get from this blank is...' Take it, and that rectangle's corner 1 becomes the new 0,0."],
      ["The stored 0,0 line", "The review states the stored 0,0 in machine numbers. That is the corner every job on this piece will start from."],
      ["Build the job", "Makes the job from the checked points and loads it, ready to run."],
      ["Back - fix the points", "Takes you back to the capture screen, so you can fix a point that is wrong and come forward to the review again. Nothing you measured is lost."]
    ], keys: "review; check points; finished size; dimension; counter offer; best we can make" },
  { id: "my-machine", group: "Your machine and your tools", title: "This Is My Machine", screen: "This Is My Machine",
    intro: "Tell the program what your machine is, once. From then on, the Tool Setup and the Tool Sheet speak to THIS machine - its router or spindle, its drive. You find it in the Wizards & Tools menu.",
    items: [
      ["X max travel (inches)", "How far the cutter can travel left to right on YOUR machine."],
      ["Y max travel (inches)", "How far it can travel front to back."],
      ["Max Z height (inches)", "How high the cutter can lift."],
      ["The cyan note", "If the program has already talked to your controller, it fills these in from the controller's own settings and tells you in cyan. Check them, then save."],
      ["Router or spindle", "Pick the cutter motor on your machine from the list. The program knows each one's speeds - on a dial router it answers with a dial number; on a spindle it answers in RPM."],
      ["Adding your own router or spindle", "Pick '+ Add my own router / spindle...' and fill in: Its name; Kind (router or spindle); Lowest RPM; Highest RPM. It joins the list for good."],
      ["Drive type", "What moves your machine: Belt, Lead screw, or Servo. Faster drives are allowed faster feeds, and the Tool Setup uses this."],
      ["Save my machine", "Saves the profile. A green line - 'Saved - your machine is on record.' - tells you it landed, and the box closes itself a moment later. If saving fails, the box stays open and says so in red."],
      ["Cancel", "Closes without saving."]
    ], keys: "my machine; travel; which router; machine profile; set up my machine" },
  { id: "tool-setup", group: "Your machine and your tools", title: "Tool Setup", screen: "Tool Setup",
    intro: "Set up your tool here - bit, wood, and your machine - and the program works out the numbers: the dial setting or RPM, and the feed rate, for that exact combination. You find it in the Wizards & Tools menu.",
    items: [
      ["Bit", "Pick the bit you are setting up. The list holds each bit's size and how many cutting edges (flutes) it has."],
      ["Wood", "Pick the wood you will cut. The program knows how hard each wood is and uses that under the hood - it never asks you for a hardness number."],
      ["Drive", "Belt, Lead screw, or Servo - usually your machine's drive, from This Is My Machine."],
      ["The answer box", "The big box writes out the setup in plain words: the dial setting or RPM, the feed rate, and the numbers for the roughing and finishing passes. It updates the moment you change any pick."],
      ["Chip load (in per tooth)", "How big a bite each cutting edge takes on each turn of the bit. A bigger bite cuts faster but rides rougher; a smaller bite is gentler. The stored value is a good starting point for that bit."],
      ["Speed the bit wants (RPM)", "The turning speed this bit likes to run at. The program answers with the nearest dial setting your router actually has - or the RPM, for a spindle."],
      ["Flutes", "How many cutting edges the bit has. More flutes can feed faster at the same bite per tooth."],
      ["Diameter (mm)", "The bit's cutting width, in millimeters."],
      ["Feed limit for the drive above (in/min)", "The fastest feed this kind of drive is allowed in this program. The answer never goes over it."],
      ["Add a bit", "Type a name and a diameter, press Add bit, and the bit joins your list."],
      ["Add a wood", "Type a name, pick how hard it is - Hard, like oak; Medium, like walnut; Soft, like pine - and press Add wood."],
      ["My wood is not listed here", "Type the wood's name and press Ask for it to be added. That opens the program's request page in your browser with the wood already named. You never need a hardness number - just the name."],
      ["Save the setup data", "Saves any numbers you changed underneath, and remembers this setup for next time."],
      ["Make my tool sheet", "Saves this pick and opens the Tool Sheet: the one-page document with the numbers for your CAM program. Help page: Tool Sheet."],
      ["Close", "Closes the box."]
    ], keys: "where do I set my wood; set my wood; my bit; pick a wood; choose a bit; feed rate; dial setting; which wood; chip load" },
  { id: "tool-sheet", group: "Your machine and your tools", title: "Tool Sheet", screen: "Tool Sheet",
    intro: "The Tool Sheet is a one-page document that says, in plain words, exactly how to set up a job. You find it in the Wizards & Tools menu, and inside Tool Setup ('Make my tool sheet').",
    items: [
      ["The first line", "It opens with the whole answer in one sentence: the machine, the router, the bit, the wood, the dial setting and the feed rate."],
      ["MACHINE", "Your drive type and your router or spindle, from your machine profile."],
      ["TOOL SETUP", "The bit - with its size and flutes - and the wood, by name."],
      ["3D ROUGHING PASS", "The heavy pass that removes most of the wood: the speed (dial setting or RPM), the feed rate, and the depth per pass."],
      ["3D FINISHING PASS", "The light pass that leaves the surface clean: the speed, the feed rate, and the stepover - how far the bit steps over between lines, given as a percent and in inches."],
      ["THE PIECE", "When a slab has been measured and given a finished size: its true measured size (a tapered slab is stated honestly, one end and then the other), the finished size, the stored 0,0, and the finished height."],
      ["Print", "Prints the sheet on clean paper, without the program around it."],
      ["Save", "Saves the sheet as a text file (tool-sheet.txt) you can keep with the job."],
      ["Save DXF", "Saves a drawing of the piece at its true size: the slab's outline and the finished rectangle, with the drawing's origin sitting on the stored 0,0. Aspire, VCarve and Carveco all open DXF files, so the design lands true-sized in your CAM program."],
      ["When Save DXF is greyed out", "The reason is written under the button in plain words: no slab measured yet, measuring unfinished, or the finished size would not fit - with the best size the slab can make named in the reason."]
    ], keys: "tool sheet; numbers for aspire; cam numbers; print my setup; dxf" },
  { id: "job-complete", group: "Running jobs and picking up where you left off", title: "Job complete", screen: "Job complete",
    intro: "This box pops up when a job finishes. It tells you the job is done and how long it really took.",
    items: [
      ["The top line", "Names the file that just finished."],
      ["Total elapsed time", "How long the job took, all of it - every run and every resume added together, crashes included."],
      ["Save for future reference", "Pins this job in the Job Log with its total time, so you can look back later at what it really took. Help page: Job Log and Job Stats."],
      ["Not now", "Closes the box without saving the record."],
      ["The completion message", "Some files carry their own message for the end of the job. When one does, a box shows 'Job completed in...' with the time, and then the file's message."],
      ["The electric cost", "The completion also works out the job's electricity cost at the shop's rates: the log prints 'This job's electric cost: $...' with the kilowatt-hours it used, and the cost stays on the job's record. The rates are set under Wizards & Tools - Shop Overhead. Help page: Shop Overhead - what a carve costs in electricity."]
    ], keys: "job finished; done; how long did it take; complete" },
  { id: "resume-job", group: "Running jobs and picking up where you left off", title: "Resume interrupted job", screen: "Resume interrupted job",
    intro: "A job stopped - a crash, a power cut, a stop you pressed. This helper picks it up where it left off, in five short steps and one button. Nothing here runs until you press Resume Job.",
    items: [
      ["The top line", "Names the file and where it stopped: stopped at executed line X of Y. Executed lines are the lines the machine really ran."],
      ["Step 1 - Re-home the machine", "After a stop, a reset or a power loss, the controller has lost its position, and the pickup line on its own does not restore it. Press Home the machine now, then tick the box: 'The machine has been homed since the stop'. Resume will not start until this box is ticked."],
      ["Step 2 - Work zeros", "Your work zeros are saved in the controller - do NOT set them again. The one exception: if you changed the tool, set Z zero again only, and leave X and Y exactly as they were. Tick the box to say you understood."],
      ["Step 3 - Find the line from the piece", "If the recorded stop point is wrong or missing, this is the step to trust: jog, or move the carriage by hand, until the tool sits where the cut visibly stopped on the piece, then press 'Find line from current position'. The program finds the line your tool is sitting on, and the line it finds fills in the pickup line in Step 4. The full story of how the search works is under 'Find line from current position' below."],
      ["Step 4 - Pick up from line", "The line to restart from. It starts on the recorded stop line - or on the line Step 3 found, if you used it. The job actually restarts 10 lines earlier than the number you leave here, so the cutter re-cuts a short overlap instead of leaving a gap at the seam. Type a lower number to back up further."],
      ["The orange warning", "If you type a line PAST the recorded stop, an orange box warns you: the tool has not cut there yet, and starting there would skip uncut wood. Tick 'I understand - start at my line anyway' only if you mean it."],
      ["Step 5 - Stopping point - check the pickup against the piece", "Shows roughly where the tool was at the pickup line. The button 'Lift Z, move X/Y to this point' lifts the cutter to the file's safe height first, then moves X, then Y - never down - so you can see with your own eyes whether the line matches where the cut stopped."],
      ["Find line from current position", "The resume-by-position way, and the one to trust most: jog, or move the carriage by hand, until the tool sits where the cut visibly stopped on the piece, then press this button. The program finds the line your tool is sitting on - G-code is G-code: a position is a position, in whichever file you point it at. The tool does NOT have to sit at the end of a line - a stop in the middle of a move counts too, and the match says how far your spot is from the line. If nothing passes near, it offers the closest line end it has, with its distance, so you can judge it against the cut yourself. The search normally runs over the recorded run's own lines - the lines that were really cut. But if the file in the editor is a different one than the recorded run's - you regenerated or re-saved it after the stop, or loaded a corrected copy - the dialog lets you search the loaded file instead: the program prepares the loaded copy, finds the line for your spot in it, and the pickup is built from that line, with the same safe-retract restart as always. The recorded stop is a memory aid, not the last word. A stored line count can be wrong; the mark on the wood cannot."],
      ["Resume Job", "Starts the job again. The cutter re-enters at the last safe lift at or before the pickup line: spindle and feed come back, Z lifts to the safe height, then it moves X, then Y, then Z down - one axis at a time - and cutting continues from there."],
      ["Cancel", "Closes without resuming. The saved position is kept."]
    ], keys: "resume; pick up where; restart a stopped job; interrupted; crashed job; power loss" },
  { id: "resume-warnings", group: "Running jobs and picking up where you left off", title: "The resume warning boxes", screen: "No safe height known / Move to the stopping point? / No recorded stop / No file loaded / Could not prepare the file / Manual resume / Different file",
    intro: "Sometimes resume stops and shows one of these boxes instead. Each one is the program refusing to guess. Here is what each means and what to do.",
    items: [
      ["No safe height known", "The program does not know a height the cutter can lift to without hitting anything, so it will not move sideways. Home the machine, make sure the job's safe height is set, then try again."],
      ["Move to the stopping point?", "The program is asking before it moves the cutter to where the job stopped. Say yes only when the way is clear."],
      ["No recorded stop", "There is no saved stop position for this file. You can still resume by position: jog to where the cut visibly ended and use Find line from current position."],
      ["No file loaded", "Resume needs the job file loaded first. Open the file, then resume."],
      ["Could not prepare the file", "The program could not get the file ready to resume. Check the file opens and runs normally. If it does and this keeps happening, note exactly what the box said and ask for help."],
      ["Manual resume - no recorded stop", "The manual way in: no stop was recorded, so you place the tool yourself where the cut ended, and the program finds the line from there."],
      ["Different file", "The file loaded now is not the file that stopped. Load the file that was running when the job stopped, then resume."]
    ], keys: "resume warning; cannot resume; no recorded stop; different file" },
  { id: "unfinished-job", group: "Running jobs and picking up where you left off", title: "Unfinished job", screen: "Unfinished job",
    intro: "This box appears when the program opens and finds a job that stopped and was never finished. It comes before everything else - even before the Dimension Wizard's own opening.",
    items: [
      ["The job picker", "If more than one job is unfinished, pick which one you mean. The line under it changes to that job's numbers."],
      ["It stopped at line X of Y (Z% done)", "Where that job stopped, and how far through it was."],
      ["Yes - resume this job", "Opens the Resume interrupted job helper for the picked job. Help page: Resume interrupted job."],
      ["Not now", "Puts the question away for this session. The job stays saved and will be offered again next time the program opens."],
      ["Discard job", "Throws the saved position away - after a second box asks 'Discard this job?' and warns 'It will not be offered again.' Discard only when the piece is off the machine or the job is truly dead."]
    ], keys: "resume; unfinished; left over; startup; job from last time" },
  { id: "job-log", group: "Running jobs and picking up where you left off", title: "Job Log and Job Stats", screen: "Job Log / Job Stats",
    intro: "The program's memory of the jobs it has run. You find the Job Log in the Wizards & Tools menu.",
    items: [
      ["Job Log", "The list of jobs the program remembers - including the ones you pinned with Save for future reference on the Job complete box, each with its total time. In this version, each entry also shows what its electricity cost."],
      ["Job Stats", "The numbers about a job: how long it ran, how many lines it had, and how far it got. Useful when a customer asks what a carve really took."]
    ], keys: "job log; history; how long did that job take; past jobs" },
  { id: "auto-run-queue", group: "Running jobs and picking up where you left off", title: "Auto-Run Queue - one job after another", screen: "Auto-Run Queue - load the project and walk away",
    intro: "Line up a row of job files and the program carves them one after another, by itself. You press the Auto-Run Queue button on the ribbon, load the project, and walk away - the queue stops on its own only when the next file needs a different bit.",
    items: [
      ["Add files", "Press Add files and pick the job files, in the order you want them carved. The box takes .gcode, .nc, .tap, .cnc and .txt files, and you can pick several at once. A file that cannot be read is refused out loud and is not queued."],
      ["The bit under each file's name", "As a file is added, the program reads the bit it needs out of the file itself: a Tool: or Bit: note written at the top of the file wins; with no note, the file's first tool change (its T number) speaks for it. The bit is printed under the file's name, so you can check the order before anything runs. A file that changes tools partway through its own run says so under its name."],
      ["The arrow buttons", "Move a file one place up or down the order. A move that cannot happen says so on the box's message line - a file already at the top or the bottom stays put - and no file moves while the queue is running."],
      ["The trash button", "Takes a file out of the queue. The file that is running right now cannot be taken out: stop the queue first. The box says so if you try."],
      ["Start the queue", "Starts the first file that is not already done. An empty queue, and a queue that is already running, are refused in plain words on the message line."],
      ["When a file finishes", "It is marked done, and if the next file needs the same bit, it starts by itself - no button to press. The line at the bottom keeps the whole run's totals: one combined run time and one combined electric cost for all the files together."],
      ["Tool change - the queue is waiting", "When the next file needs a different bit, the queue stops and a box names the file and the bit it needs - read from that file's own G-code. Change the bit, then press 'Bit changed - run it'. Nothing runs until you do. 'Stop the queue' ends the queue instead."],
      ["Stop the queue", "Stops the starting of new files - nothing more starts on its own. It does not stop the file on the machine: that file finishes, or you stop it from the ribbon as always."],
      ["If a file does not finish clean", "The queue halts and says so on the message line: the file is marked stopped, and no next file starts."]
    ], keys: "queue; one job after another; jobs in order; walk away; next file starts by itself; run my files" },

  { id: "keyboard-shortcuts", group: "Keys, macros and handy tools", title: "Keyboard Shortcuts", screen: "Keyboard Shortcuts",
    intro: "These keys run the machine from your keyboard. You find the panel in the Wizards & Tools menu. Every key can be changed, and the panel explains each one in plain words.",
    items: [
      ["The typing rule", "Stated at the top of the panel, and it is absolute: while you are typing in any box - the console, a wizard field, even this Help search - every key is just typing. No key can jog the machine or start anything while you type."],
      ["Changing a key", "Click the key's box, then press the key you want. You can hold Ctrl, Alt or Shift to make a combination. These boxes are the one place a key press does something else: here, pressing a key assigns it."],
      ["Moving the machine", "The arrow keys jog X and Y. Page Up and Page Down jog Z. Other rows set the jog step, the jog speed, and one-step-at-a-time versus jog-while-held."],
      ["Running the job", "Space runs, pauses and resumes. Esc stops the job now - the stop key is never blocked, connected or not. End unlocks (clears the alarm). Home homes the machine."],
      ["Speed while a job is running", "Q and A turn the feed rate up and down. W and S turn the spindle speed up and down."],
      ["Zero", "Insert sets zero for X, Y and Z together. There are also rows to give X, Y or Z its own zero key - they start unset; give them a key here if you want them. Delete goes back to zero."],
      ["The program", "F opens the Dimension Wizard."],
      ["When a key is already taken", "The panel refuses, in plain words, and names the action that already owns the key. Two actions can never share a key - change the other one first, or pick a different key."],
      ["Put the keys back how they shipped", "One tap puts every key back to the factory map."],
      ["Save and apply", "Saves your map and switches it on. Your keys are remembered across restarts and updates."],
      ["F1, F5 and F6", "Built into the program and cannot be changed: F1 opens the Troubleshooting tab, F5 reloads the screen, F6 jumps to the console typing line."]
    ], keys: "hotkeys; hot keys; keyboard; change a key; shortcut; which key" },
  { id: "macros", group: "Keys, macros and handy tools", title: "Macros - Run, Edit and Delete", screen: "Run Macro / Edit Macro / Delete Macro",
    intro: "A macro is a little recorded set of commands that you run with one press, so a thing you do often takes one tap instead of ten. Macros live on the Macros tab of the Machine Control screen.",
    items: [
      ["The Macros tab", "Every macro has its own button there. A macro can also have its own keyboard key, set in its editor."],
      ["Run Macro", "Pressing a macro's button asks first: Run macro...? Press Run to send it. Press Cancel and nothing is sent, nothing runs. The asking applies to macro keys on the keyboard too - no path skips it."],
      ["Edit Macro", "Change the macro's name, the commands it runs (G-code, or a script), and its keyboard shortcut. A macro can also be set to run by itself when the program starts - those cannot be run from the button."],
      ["Delete Macro", "Removes the macro. The box asks before anything is deleted."]
    ], keys: "macro; recorded commands; one press" },
  { id: "probe", group: "Keys, macros and handy tools", title: "Probing Wizard (XYZ Probe)", screen: "Probing Wizard",
    intro: "Probing finds the edges and the top of your work by touch. The machine moves the bit until it touches a metal plate or probe you placed on the work; the touch tells the program exactly where that surface is, and it sets zero from there.",
    items: [
      ["Automatic", "Lets the program run the probing routine for the corner in one go."],
      ["XYZ Zero", "Finds the corner of the work - X, Y and the top (Z) - in one routine. X Zero, Y Zero and Z Zero each find just the one you pick. Z Touch Plate finds the top with a touch plate."],
      ["Confirm Probe Position", "The Probe button stays off until you confirm the probe is in position - or the bit touches the probe. That is deliberate: probing with the plate in the wrong place would set a wrong zero."],
      ["Probe", "Starts the routine. Keep a hand near the stop button the first time you run any routine."],
      ["Endmill Probe Routine", "Measures the bit's own width, so the program knows the true size of the bit in the spindle."],
      ["Edit Custom Probe", "For your own probe setup: its sizes and offsets, so the routines measure from the right places."],
      ["Probing and the Dimension Wizard", "For slab work, measuring by hand needs no probe at all - you touch the bit's side to the edge and press Set. But if you do have a probe clip, the wizard can use it: put foil tape on the slab's edges, clip the probe to the bit, and each point's Probe button lets the machine make the last of the approach itself. The first probe of a session needs a touch test, and the spindle stays OFF for every probe. Help page: Capture The Six Heights."]
    ], keys: "probe; touch plate; zero with a plate; find the corner; xyz probe" },
  { id: "mobile-jog", group: "Keys, macros and handy tools", title: "Mobile Jog Widget", screen: "Mobile Jog Widget (Jog Widget)",
    intro: "A page that turns your phone into a jog pendant - a hand control you can carry to the machine. You find it in the Wizards & Tools menu.",
    items: [
      ["The link", "The box shows the address to open on your phone (it ends in /jog.html). Your phone must be on the same Wi-Fi as the computer running the program."],
      ["Jogging from the phone", "The phone page has the same jog arrows. Use it standing at the machine, where you can see the cutter."],
      ["Close", "Closes the box. The phone page keeps working while the program is open."]
    ], keys: "phone; jog from my phone; pendant; remote" },
  { id: "calibration", group: "Keys, macros and handy tools", title: "Calibration wizards", screen: "Calibrate X-Axes Steps/mm / Calibrate Y-Axes Steps/mm / Calibrate Z-Axes Steps/mm / Calibrate Servo Pen Up/Down",
    intro: "Calibration teaches the machine to move exactly the distance it is told. You find these wizards in the Wizards & Tools menu; they light up when the machine is connected.",
    items: [
      ["What steps per mm means", "The controller counts in steps - tiny motor moves. Steps per mm is how many steps make the cutter travel exactly one millimeter. If that number is off, every cut comes out the wrong size."],
      ["Calibrate X-Axes / Y-Axes / Z-Axes Steps/mm", "Each wizard tells the machine to move a set distance. You measure how far it really went, with a ruler or calipers, type the real number, and the program works out the corrected setting and saves it."],
      ["Calibrate Servo Pen Up/Down", "For a pen plotter setup: sets how far the servo lifts and lowers the pen."]
    ], keys: "calibrate; steps per mm; wrong size; cuts come out small" },
  { id: "flashing", group: "Keys, macros and handy tools", title: "Firmware Flashing Tool and Prepare USB Flashdrive", screen: "Firmware Flashing Tool / Prepare USB Flashdrive for Interface",
    intro: "Two tools for the controller itself, in the Wizards & Tools menu. Most days you will never open either - they are for setting up or rescuing a controller board.",
    items: [
      ["What firmware is", "The controller board runs its own built-in program, called firmware. It is what turns the job's lines into motor moves."],
      ["Firmware Flashing Tool", "Puts fresh firmware onto the controller over the USB cable. Use it when a board is new, or when its firmware is damaged."],
      ["Prepare USB Flashdrive for Interface", "Makes a USB stick that an OpenBuilds Interface (the little pendant screen) can boot and run from."],
      ["Take care", "Flashing wipes the controller's settings. Back up the Grbl Settings first (help page: Grbl Settings), and do not unplug anything while it runs."]
    ], keys: "firmware; flash; new controller board; usb stick; interface" },
  { id: "shop-overhead", group: "Keys, macros and handy tools", title: "Shop Overhead - what a carve costs in electricity", screen: "Shop Overhead",
    intro: "Every finished job gets priced for the electricity it used. This box holds the rates the pricing works from - what the shop's machines draw, and what power costs. You find it in the Wizards & Tools menu.",
    items: [
      ["Electricity ($ per kWh)", "What one kilowatt-hour of power costs you - the price on your power bill. It starts at $0.20. A watt is how fast a machine drinks power; a kilowatt-hour is a thousand watts running for one hour."],
      ["The CNC stack while carving (watts)", "The four things that run while a job carves, each with its draw: Laptop 420, Router (DeWalt DWP611) 840, X-Controller 399.6, Dust collector 960 - 2,619.6 watts together. The numbers start from the shop's own meter readings; change any of them if your machines differ."],
      ["Standing overhead (watts)", "What the shop draws whether it carves or not: Lights 288, TV 45, AT&T gateway 12 - 345 watts. A job that runs for an hour also carries an hour of these."],
      ["Internet ($ per month)", "The internet bill - $30.25 a month as it starts. Every job carries a small slice of it, worked out by the hour."],
      ["Pellet stove", "The stove's draw (150 watts), the price of a 40 lb bag ($7.50), and how many hours one bag lasts (8). Tick 'The stove is running' and each job also carries the stove's power and its fuel for the job's hours. Leave it unticked when the stove is off."],
      ["The line at the bottom", "It adds your numbers up: the stack watts, the standing watts, and the all-in cost of one carving hour at these rates. At the starting numbers, one carving hour costs $0.63 - or $1.60 an hour with the stove running."],
      ["Save the rates", "Saves your numbers and hands them to the part of the program that prices the jobs, so every job finished from then on is priced at your rates. If the save cannot be written, the box says so in red and nothing changes."],
      ["Where a job's price shows up", "When a job finishes, the log prints its cost - 'This job's electric cost: $...' - with the kilowatt-hours it used, and the cost is kept on the job's own record. Run a row of jobs in the Auto-Run Queue and their costs are added into one combined total. Help page: Auto-Run Queue."]
    ], keys: "overhead; electric cost; electricity; what does a carve cost; power bill; kwh; rates" },
  { id: "brush-maintenance", group: "Keys, macros and handy tools", title: "Brush Maintenance - the router's carbon brushes", screen: "Brush Maintenance",
    intro: "Brush Maintenance keeps track of the router's carbon brushes: when they were last changed, and how many carving hours they have on them since. It is how the brushes never get to stop a carve cold. You find it in the Wizards & Tools menu, beside Shop Overhead.",
    items: [
      ["What the brushes are", "The router's motor is fed its power through two small blocks of carbon called brushes, pressed against its spinning middle. They wear down a little with every hour the router runs. Worn out, they can stop the router in the middle of a carving - and a stopped router can ruin the piece."],
      ["Last brush change / the hours", "The top of the box says when the last change was logged, and how many carve hours the Job Log holds since then. Only real carving time counts - the hours jobs actually ran."],
      ["Log brush change", "Changed the brushes? Press this button. The program stamps the change with the date, adds it to the log in the box, and starts the hour count over from zero. There is nothing to type - the date is the record."],
      ["The hour limit", "When the carved hours reach the limit, the program warns you. The limit starts at 100 hours: DeWalt's own book for the DWP611 router says to check the brushes at about 100 hours of use. Type a different number and press Save the limit if you want the warning sooner or later."],
      ["The warning box", "Past the limit, a box pops up when the program starts and when a job finishes: 'Check your brushes - it's been ... hours since the last change and you may need to change them.' It does not nag - once it has shown, it stays quiet until you log a change, move the limit, or carve 10 more hours. Its buttons let you log the change right there, or just close it."],
      ["The 1/8 inch rule", "Looking good and being good are two different animals - a brush can look fine and be done. The real check is the carbon left: a copper wire is tamped into the top of the brush, and when less than 1/8 inch of carbon is left before the copper reaches the end of the brush slot, the brush has roughly 3 hours of life left. That is change-now territory, not check-soon."],
      ["No brush change recorded yet", "Until the first change is logged, the box says so plainly, and the hours are counted from the start of the Job Log - every job the program has on record. Log the first change and the count starts over from there."]
    ], keys: "brushes; carbon brush; brush change; check your brushes; router brushes; dwp611" },
  { id: "grbl-settings", group: "Settings", title: "Grbl Settings", screen: "Grbl Settings",
    intro: "The controller's own settings live on the controller, numbered with a $ - like $130. They say how big the machine is, how fast it may go, and how its switches behave. This tab is the list of them.",
    items: [
      ["The table", "One row per setting: its number, what it does, and its value. Click a value to change it."],
      ["Save to Firmware", "Writes your changed values onto the controller, where they stay even with the power off. A Saving Grbl Settings box shows the write happening, one setting at a time. Help page: Saving Grbl Settings."],
      ["Backup", "Saves the whole list to a file on the computer, so a controller swap or a mistake can be undone by loading the backup back."],
      ["Take care", "Change one thing at a time, and run the machine gently after. A wrong travel or speed number can crash the machine."]
    ], keys: "grbl settings; dollar settings; $; controller settings; backup settings" },
  { id: "fluidnc-settings", group: "Settings", title: "FluidNC Settings", screen: "FluidNC Settings",
    intro: "A settings tab for a different kind of controller.",
    items: [
      ["Who this tab is for", "Controllers that run FluidNC - a different controller program from GRBL. If your machine is a GRBL machine (the shop's X-Carve is), this tab is not yours and stays unused."],
      ["The config editor", "Shows the controller's whole setup as one text file (called YAML). Every setting is a line you can read and edit."],
      ["Take care", "One wrong line can stop a FluidNC controller from starting. Change only what you understand, and keep a copy of the file first."]
    ], keys: "fluidnc; yaml; config file" },
  { id: "saving-settings", group: "Settings", title: "Saving Grbl Settings", screen: "Saving Grbl Settings",
    intro: "This box appears while the Grbl Settings tab writes your changes onto the controller.",
    items: [
      ["Parameter / New Value", "The list fills in as it goes: each setting's number, and the value being written."],
      ["please wait...", "Saving takes a few seconds. Do not unplug the controller, close the program, or switch the machine off while this box is up - a half-written setting is worse than a wrong one. The box closes itself when the write is done."]
    ], keys: "saving; please wait; writing settings" },
  { id: "troubleshooting", group: "When something goes wrong", title: "Troubleshooting", screen: "Troubleshooting",
    intro: "The tab for when the program or the machine misbehaves. It holds the screen-performance switches, the emergency buttons, and - at the bottom of this page - the two lessons that fix most connection trouble.",
    items: [
      ["How you get here", "The Troubleshooting tab on the ribbon. The F1 key also brings you here - it has always been this program's F1."],
      ["Application Diagnostics", "Switches that turn heavy parts of the screen off, for slower computers. Each one is named for what it turns off: Disable 3D Viewer System; Disable 3D Viewer Interactions; Disable 3D Viewer Skybox/Fog; Disable 3D Viewer GCODE Preview; Disable Serial Log; Disable DRO/Status Updates. If the screen feels sluggish, turning the 3D viewer pieces off is the fix."],
      ["Show GPU Information", "Shows what graphics chip the computer has and whether the program is using it - the first thing to check when the 3D viewer will not draw."],
      ["Unlock Alarm", "In the E-Stop group: clears the controller's alarm so the machine can move again. Same as the End key."],
      ["Abort", "In the E-Stop group: stops everything now. Same as the Esc stop key."],
      ["If the machine will not connect: the COM port lesson", "On USB, the controller shows up as a COM port. Pick the port that appears when you plug the controller in. If no new port appears, unplug the USB cable, count to five, and plug it back in. Try a different cable and a different USB socket before you blame the controller."],
      ["If the connection drops mid-job: the power lesson", "Windows can put a USB device to sleep to save power, and a sleeping controller drops the connection - sometimes mid-job. In Device Manager, find the controller's COM port and its USB hub, and turn off 'allow the computer to turn off this device to save power'. A powered USB hub between the computer and the controller also helps."],
      ["If it still will not behave", "Note exactly what the screen said - an alarm number, an error line - and send it through the Feedback button. Exact words find fixes; 'it broke' cannot."]
    ], keys: "will not connect; connection drops; com port; slow screen; f1; diagnostics; usb sleeps" },
  { id: "grbl-alarm-error", group: "When something goes wrong", title: "Grbl Alarm and Grbl Error", screen: "Grbl Alarm: / Grbl Error:",
    intro: "Two boxes the controller itself asks the program to show you. Both mean the machine has stopped, and both tell you why, in the controller's own words.",
    items: [
      ["Grbl Alarm:", "The controller stopped on purpose, to protect the machine or the work - most often because the cutter reached a limit switch, or the machine was pushed past where it may go. The words after ALARM: say which one it was, with a number."],
      ["Clear Alarm", "Clears the alarm so the machine can move. Then home the machine - after an alarm, the controller does not trust its own position, and neither should you."],
      ["The alarm bar", "If an alarm lands while a job is banked, a bar across the top offers two ways out: Unlock only - keep my job, which clears the alarm and keeps the job saved for Resume; or Unlock & empty the queue, which clears the alarm and throws the banked job away."],
      ["Grbl Error:", "The controller was sent a line it could not understand, and it is showing you the line and the reason. OK clears the box, and the alarm state with it."],
      ["If it keeps happening", "Write down the number after ALARM: or error:. The same number every time is a clue, not bad luck - send it through Feedback."]
    ], keys: "alarm; error; machine stopped; limit switch; what does alarm mean" },
  { id: "g53-tip", group: "When something goes wrong", title: "Job uses Machine Coordinates", screen: "Job uses Machine Coordinates:",
    intro: "A warning box that can appear when you load a job file. It is a tip, not an error - nothing is wrong with the file.",
    items: [
      ["What the box is saying", "The file you just loaded contains G53 moves. G53 means 'use the machine's own coordinates' - measured from the home corner - instead of your work zero."],
      ["Why homing matters", "Machine coordinates only mean something after the machine has homed. If it has not homed this session, those moves could go somewhere you do not expect. Home the machine, then run the job."],
      ["Close", "Closes the tip."]
    ], keys: "g53; machine coordinates; warning when i load a file" },
  { id: "network-scan", group: "When something goes wrong", title: "Network Scan", screen: "Network Scan",
    intro: "For finding a controller that is on your Wi-Fi or network cable instead of USB - like an OpenBuilds Interface. You find it in the Machine Connection area of the main screen.",
    items: [
      ["The three number boxes", "The first three parts of your network's address - for most home networks, 192.168.1. The scan looks at every address after it, from .1 to .254."],
      ["Start Scan", "Runs the scan and jumps you to the console, where the results print as they are found. When your controller answers, pick it from the connection list."],
      ["Cancel", "Closes without scanning."]
    ], keys: "network scan; find controller; wifi controller; interface" },
  { id: "updater", group: "Updates, support and feedback", title: "Check for Updates and the Update window", screen: "SBL Mission Control Update",
    intro: "How this program updates itself. An update only ever installs when you say so - and never while a job is running.",
    items: [
      ["Check for Updates", "The ribbon button asks whether a newer SBL Mission Control exists. Nothing downloads or installs until you say so."],
      ["The Update window", "Titled SBL Mission Control Update. WHAT'S NEW lists what the new version changes, in plain words. The log underneath shows the work as it happens; Hide Log folds it away."],
      ["Install Update", "Downloads the new version and installs it, keeping a backup of the one you have, so a bad update can be undone."],
      ["Restart Now", "Closes the program and opens the new version. Finish any measuring first - reopening is quick, but the wizard's unsaved numbers are yours to keep."],
      ["The green Update Ready button", "Appears on the ribbon when an update has downloaded and is waiting. Press it to go back to the Update window."],
      ["Cancel and Close", "Put the update away. It will still be there next time you check."]
    ], keys: "update; new version; upgrade; check for updates" },
  { id: "download-update", group: "Updates, support and feedback", title: "Download Update", screen: "Download Update",
    intro: "The older update box that came with the base program. It is still in the program, so it gets its page.",
    items: [
      ["What it is", "If an update is announced the old way, this box opens by itself - but only when no job is running."],
      ["The version at the top", "The new version's number, so you can see what is being offered before anything happens."],
      ["The progress percent", "While the download runs, this counts up in percent. Let it finish."],
      ["On this build", "SBL Mission Control's own updater does the installing now. Help page: Check for Updates and the Update window."]
    ], keys: "download update; old update box; percent" },
  { id: "coffee-feedback", group: "Updates, support and feedback", title: "Buy Me a Coffee and Feedback", screen: "Enjoying SBL Mission Control? / Feedback",
    intro: "Two ribbon buttons about the program itself, not the machine.",
    items: [
      ["Enjoying SBL Mission Control?", "The coffee box. Buy Me a Coffee opens the program's coffee page in your browser - a small thank-you that goes back into the workshop. No thanks closes the box, no hard feelings."],
      ["Feedback", "The ribbon button beside Help. It opens the program's issues page in your browser - the place for bug reports, and where wood requests from Tool Setup land. Say what you pressed, what you expected, and what happened instead."],
      ["SBL Designs", "The ribbon button that opens sbldesigns.art, the shop's website."]
    ], keys: "coffee; feedback; report a bug; website" }
];
var SBL_HELP_STOPWORDS = { where: 1, what: 1, how: 1, do: 1, does: 1, i: 1, my: 1, the: 1, a: 1, an: 1, is: 1, it: 1, to: 1, in: 1, on: 1, for: 1, me: 1, and: 1, or: 1, of: 1, can: 1, you: 1, your: 1, when: 1, why: 1, are: 1, was: 1, with: 1, from: 1, this: 1, that: 1, not: 1, no: 1, "do i": 1 };
function sblHelpEntryById(id) {
  for (var i = 0; i < SBL_HELP_ENTRIES.length; i++) {
    if (SBL_HELP_ENTRIES[i].id === id) { return SBL_HELP_ENTRIES[i]; }
  }
  return null;
}
function sblHelpTextOf(entry) {
  var t = entry.title + " " + entry.screen + " " + entry.intro + " " + (entry.keys || "");
  for (var i = 0; i < entry.items.length; i++) {
    t += " " + entry.items[i][0] + " " + entry.items[i][1];
  }
  return t.toLowerCase();
}
function sblHelpSearchEntries(query) {
  // Plain search: the everyday words (where, how, my...)
  // do not count; the words that carry the question do.
  // An entry scores for every question word it answers,
  // double for a word in its title or screen name, and
  // a big bonus when the whole question is one of the
  // phrases the entry was written to answer. Best first;
  // ties keep the contents order.
  var q = String(query || "").toLowerCase().replace(/\s+/g, " ").replace(/^\s+|\s+$/g, "");
  if (!q) { return SBL_HELP_ENTRIES.slice(); }
  var raw = q.split(/[^a-z0-9$]+/);
  var terms = [];
  for (var i = 0; i < raw.length; i++) {
    var w = raw[i];
    if (w.length >= 2 && !SBL_HELP_STOPWORDS[w] && terms.indexOf(w) < 0) { terms.push(w); }
  }
  if (!terms.length) { return []; }
  var scored = [];
  for (var e = 0; e < SBL_HELP_ENTRIES.length; e++) {
    var entry = SBL_HELP_ENTRIES[e];
    var text = sblHelpTextOf(entry);
    var head = (entry.title + " " + entry.screen).toLowerCase();
    var score = 0;
    for (var t = 0; t < terms.length; t++) {
      if (text.indexOf(terms[t]) >= 0) { score += 1; }
      if (head.indexOf(terms[t]) >= 0) { score += 2; }
    }
    if ((entry.keys || "").toLowerCase().indexOf(q) >= 0) { score += 10; }
    if (score > 0) { scored.push({ entry: entry, score: score, at: e }); }
  }
  scored.sort(function(a, b) { return (b.score - a.score) || (a.at - b.at); });
  var out = [];
  for (var s = 0; s < scored.length; s++) { out.push(scored[s].entry); }
  return out;
}
function sblHelpEntryHtml(entry) {
  // The page PRESENTS the dialog: its own title on a
  // plate at the top, then everything in it, in order,
  // each part named by the words on the screen itself.
  var h = "<p><button class='button small' onclick='sblHelpBack()'>&lt; All help pages</button></p>";
  h += "<div style='border:1px solid #666; padding:8px 10px; margin-bottom:10px;'><span class='text-small fg-gray'>THE SCREEN THIS PAGE IS ABOUT</span><br><b style='font-size:1.15em;'>" + entry.screen + "</b></div>";
  h += "<p>" + entry.intro + "</p>";
  for (var i = 0; i < entry.items.length; i++) {
    h += "<p><b>" + entry.items[i][0] + "</b> - " + entry.items[i][1] + "</p>";
  }
  h += "<p><button class='button small' onclick='sblHelpBack()'>&lt; All help pages</button></p>";
  return h;
}
function sblHelpListHtml(list, query) {
  var h = "";
  var qi = 0;
  if (query) {
    h += "<p class='text-small'>Pages that answer <b>" + query + "</b>:</p>";
    if (!list.length) {
      h += "<p>Nothing in Help matches that yet. Try one plainer word - like wood, resume, alarm, or update.</p>";
    }
  }
  for (var g = 0; g < SBL_HELP_GROUPS.length; g++) {
    var inGroup = [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].group === SBL_HELP_GROUPS[g]) { inGroup.push(list[i]); }
    }
    if (!inGroup.length) { continue; }
    h += "<p style='margin-top:10px;'><b>" + SBL_HELP_GROUPS[g] + "</b></p>";
    for (var j = 0; j < inGroup.length; j++) {
      h += "<p style='margin:2px 0;'><button class='button small' style='text-align:left;' onclick='sblHelpShow(\"" + inGroup[j].id + "\")'>" + inGroup[j].title + "</button></p>";
      qi++;
    }
  }
  return h;
}
function sblHelpOpen(id) {
  var entry = id ? sblHelpEntryById(id) : null;
  var html = "<p>Type what you are looking for in plain words - like <i>wood</i>, <i>resume</i>, or <i>alarm</i> - and the matching pages line up below. Or just pick a page from the list.</p>" +
    "<input type='text' id='sblHelpSearchInput' placeholder='Search help...' oninput='sblHelpSearch()' style='width:100%;'>" +
    "<div id='sblHelpBody' style='max-height:62vh; overflow-y:auto; padding-right:6px; margin-top:8px;'>" +
    (entry ? sblHelpEntryHtml(entry) : sblHelpListHtml(SBL_HELP_ENTRIES, "")) +
    "</div>";
  Metro.dialog.create({ title: "<i class='fas fa-question-circle'></i> Help - SBL Mission Control", content: html, toTop: true, width: 680, clsDialog: "dark" });
}
function sblHelpShow(id) {
  var el = document.getElementById("sblHelpBody");
  var entry = sblHelpEntryById(id);
  if (el && entry) { el.innerHTML = sblHelpEntryHtml(entry); el.scrollTop = 0; }
}
function sblHelpBack() {
  var el = document.getElementById("sblHelpBody");
  if (el) { el.innerHTML = sblHelpListHtml(SBL_HELP_ENTRIES, ""); el.scrollTop = 0; }
}
function sblHelpSearch() {
  // The search box is an ordinary text input: the
  // v3.5.2 typing guard stands in front of it, so a
  // letter typed here is TEXT -- it can never jog the
  // machine or fire a shortcut.
  var inp = document.getElementById("sblHelpSearchInput");
  var el = document.getElementById("sblHelpBody");
  if (!inp || !el) { return; }
  el.innerHTML = sblHelpListHtml(sblHelpSearchEntries(inp.value), inp.value);
}
// --- SBL Built-in Help (main-v45, v3.5.3, Dec 13 2026) END -----
