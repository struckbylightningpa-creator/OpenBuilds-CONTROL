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
var SBL_BUILD_LABEL = "SBL Mission Control v3.5.2";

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
    if (typeof populateSurfaceToolForm !== 'function') {
      sblStartJumpLog('The flattening wizard is not available this run -- staying on the main screen.');
      return;
    }
    populateSurfaceToolForm();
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
// The drag only ever rewrites the dialog left/top. Its width
// and the fit-content sizing (the v3.1.14 sbl-dialog-fit
// class), its buttons and inputs are never touched, and the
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

function sblDragInteractive(node, title) {
  // A press that lands on a control inside the title (a link,
  // a button, a form field) belongs to that control, not to
  // the drag.
  var n = node;
  while (n && n !== title) {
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
  if (sblDragInteractive(e.target, title)) {
    return;
  }
  var dlg = sblDragDialogOf(title);
  if (!dlg || typeof dlg.getBoundingClientRect !== 'function') {
    return;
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
  if (typeof e.preventDefault === 'function') {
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

if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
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
function sblLibAdvice(profile, lib, bitId, woodId) {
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
  var cap = (lib.driveCaps && lib.driveCaps[profile.drive]) || 0;
  var pf = lib.passes || { roughing: { chipFactor: 1, depthDiaFactor: 0.5 }, finishing: { chipFactor: 0.6, stepoverPct: 10 } };
  var depthFactor = (lib.driveDepth && lib.driveDepth[profile.drive]) || 1;
  var depthMm = (bit.diaMm || 0) * (pf.roughing.depthDiaFactor || 0.5) * sblLibHardnessFactor(lib, wood) * depthFactor;
  var depthIn = depthMm / 25.4;
  function passFeed(factor) {
    var f = Math.round((rpm * chip * factor * (bit.flutes || 1)) / 5) * 5;
    if (cap > 0 && f > cap) { f = cap; }
    if (f < 5) { f = 5; }
    return f;
  }
  var roughRaw = Math.round((rpm * chip * (pf.roughing.chipFactor || 1) * (bit.flutes || 1)) / 5) * 5;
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
    "Bit: " + bit.name + " (" + (bit.diaMm || 0) + " mm, " + (bit.flutes || 1) + " flutes)\n" +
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
    rpm: rpm, dial: dial, feedIpm: feed, chipLoad: chip, capped: capped, text: head + tail,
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
    "<div class='row mb-2'><label class='cell-sm-6'>Wood</label><div class='cell-sm-6'><select id='sblLibWoodSel' onchange='sblLibraryRefresh()'>" + sblOptionsHtml(lib.woods, woodSel, function(w) { return w.name; }) + "</select></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Drive</label><div class='cell-sm-6'><select id='sblLibDriveSel' onchange='sblLibraryRefresh()'>" + sblOptionsHtml(drives, drive, function(d) { return d.name; }) + "</select></div></div>" +
    "<textarea id='sblLibSheet' readonly rows='15' style='width:100%; font-family:monospace; margin:8px 0;'></textarea>" +
    "<fieldset style='border:1px solid #555; padding:8px; margin-bottom:8px;'><legend>The setup data underneath - your numbers, make them your own</legend>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Chip load (in per tooth)</label><div class='cell-sm-6'><input type='number' step='any' id='sblLibChipIn'></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Speed the bit wants (RPM)</label><div class='cell-sm-6'><input type='number' step='any' id='sblLibRpmTargetIn'></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Flutes</label><div class='cell-sm-6'><input type='number' step='1' id='sblLibFlutesIn'></div></div>" +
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
function sblLibraryRefresh() {
  var lib = sblLibLoad();
  var bit = sblById(lib.bits, sblFieldStr("sblLibBitSel"));
  var wood = sblById(lib.woods, sblFieldStr("sblLibWoodSel"));
  var drive = sblFieldStr("sblLibDriveSel") || "belt";
  if (bit) {
    sblSetField("sblLibChipIn", bit.chipRef);
    sblSetField("sblLibRpmTargetIn", bit.rpmTarget);
    sblSetField("sblLibFlutesIn", bit.flutes);
    sblSetField("sblLibDiaIn", bit.diaMm);
  }
  sblSetupPickSave({ bitId: bit ? bit.id : "", woodId: wood ? wood.id : "", drive: drive });
  if (lib.driveCaps && lib.driveCaps[drive]) { sblSetField("sblLibCapIn", lib.driveCaps[drive]); }
  var prof = sblMachineLoad();
  if (!prof) { sblSetField("sblLibSheet", "Set up This Is My Machine first - then the tool sheet for your machine shows here."); return; }
  var p2 = { travelX: prof.travelX, travelY: prof.travelY, travelZ: prof.travelZ, cutter: prof.cutter, drive: drive };
  var adv = sblLibAdvice(p2, lib, bit ? bit.id : "", wood ? wood.id : "");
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
    var fl = parseInt(sblFieldStr("sblLibFlutesIn"), 10);
    if (fl > 0) { bit.flutes = fl; }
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
    x += (el.offsetWidth || 264) + 8;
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
      width: dlg.style.width || '', hidden: []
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
    dlg.style.width = '264px';
    sblDockedDialogs.push(dlg);
    sblMinHideOverlay(dlg, true);
    sblMinLayoutDock();
  } else {
    var idx = sblDockedDialogs.indexOf(dlg);
    if (idx >= 0) { sblDockedDialogs.splice(idx, 1); }
    var st2 = dlg.__sblMinState || { left: '', top: '', bottom: '', width: '', hidden: [] };
    for (i = 0; i < st2.hidden.length; i++) { st2.hidden[i].el.style.display = st2.hidden[i].display; }
    dlg.style.left = st2.left;
    dlg.style.top = st2.top;
    dlg.style.bottom = st2.bottom;
    dlg.style.width = st2.width;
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
  btn.className = 'button square sbl-dialog-min-btn';
  btn.textContent = '\u2013';
  btn.title = 'Minimize this dialog';
  btn.style.cssText = 'margin-right:4px; min-width:26px;';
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
    sblMinStyle.textContent = '.dialog.sbl-minimized { z-index: 1050 !important; } .dialog.sbl-minimized .dialog-title { cursor: pointer; }';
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


