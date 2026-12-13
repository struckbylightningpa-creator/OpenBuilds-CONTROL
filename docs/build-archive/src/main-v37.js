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
var SBL_BUILD_LABEL = "Struck By Lightning v3.2.1";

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
      console.log('%cOpenBuilds CONTROL Devtools', 'font-weight: bold; font-size: 20px;color: rgb(50,80,188); text-shadow: 1px 1px 0 rgb(0,00,39)');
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
  if (now - sblStartJumpStartedAt > SBL_START_JUMP_DEADLINE_MS) {
    sblStartJumpState = 'down';
    return; // never settled: stay on the main screen, as before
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
