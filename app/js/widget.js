function jogWidget() {
  // SBL (widget-v2, v3.6.0 amend 7): before the first
  // status frame there is no driver address to build
  // the jog URL from, and the unguarded read below
  // threw and opened nothing (audit A BUG-2, the
  // half outside the old deploy set). Refuse out
  // loud instead, like Scan Network (amend 6).
  if (typeof laststatus == "undefined" || !laststatus || !laststatus.driver || !laststatus.driver.ipaddress) {
    printLog("<span class='fg-red'>[ Mobile Jog ] </span><span class='fg-red'>Not connected - connect first, then open the Mobile Jog Widget.</span>");
    return;
  }
  // new QRCode(document.getElementById("qrcode"), "http://jindo.dev.naver.com/collie");

  $('#jogip').html("http://" + laststatus.driver.ipaddress + ":3000/jog")
  $('#qrcode').empty();

  var qrcode = new QRCode("qrcode", {
    text: "http://" + laststatus.driver.ipaddress + ":3000/jog",
    width: 128,
    height: 128,
    colorDark: "#000000",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.H
  });

  Metro.dialog.open('#jogWidgetDialog')

}