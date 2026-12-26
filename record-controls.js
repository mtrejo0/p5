(function () {
  const SHARE_URL = "https://moisestrejo.com/p5art";
  const SHARE_LABEL = "moisestrejo.com/p5art";

  const state = {
    phase: "idle",
    fileBase: "clip",
    title: "Clip",
    light: false,
    cornerControls: false,
    outlineControls: false,
    iconControls: false,
    iconStop: false,
    iconSize: null,
    attachAudio: null,
    mediaRecorder: null,
    chunks: [],
    blob: null,
    mime: "",
    mimes: [],
    mimeIndex: 0,
    stream: null,
    mirror: null,
    recordWidth: 0,
    recordHeight: 0,
    saveNote: "",
    saveLock: 0,
    startHit: null,
    recordHit: null,
    stopHit: null,
    saveHit: null,
    linkHit: null,
  };

  function pickRecordMime() {
    if (!window.MediaRecorder) return "";
    const types = [
      "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
      "video/mp4;codecs=avc1.4D401E,mp4a.40.2",
      "video/mp4;codecs=avc1,mp4a.40.2",
      "video/mp4",
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
    ];
    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) return type;
    }
    return "";
  }

  function phone() {
    return width < 560 || height >= width * 1.55;
  }

  function scale() {
    return phone() ? constrain(width / 390, 1.05, 2.2) : 1;
  }

  function hitRect(hit, x, y) {
    if (!hit) return false;
    return x >= hit.x && x <= hit.x + hit.w && y >= hit.y && y <= hit.y + hit.h;
  }

  function button(label, x, y, w, h, fillRgb, textRgb) {
    noStroke();
    fill(fillRgb[0], fillRgb[1], fillRgb[2]);
    rect(x, y, w, h, h / 2);
    fill(textRgb[0], textRgb[1], textRgb[2]);
    textAlign(CENTER, CENTER);
    text(label, x + w / 2, y + h / 2 + 1);
    return { x: x, y: y, w: w, h: h };
  }

  function outlineButton(label, x, y, w, h, rgb) {
    noFill();
    stroke(rgb[0], rgb[1], rgb[2]);
    strokeWeight(2);
    rect(x, y, w, h, h / 2);
    noStroke();
    fill(rgb[0], rgb[1], rgb[2]);
    textAlign(CENTER, CENTER);
    text(label, x + w / 2, y + h / 2 + 1);
    return { x: x, y: y, w: w, h: h };
  }

  function cornerButton(label) {
    const s = scale();
    textSize(phone() ? Math.round(20 * s) : 16);
    const padX = Math.round((phone() ? 26 : 20) * s);
    const padY = Math.round((phone() ? 12 : 9) * s);
    const w = textWidth(label) + padX * 2;
    const h = (phone() ? Math.round(20 * s) : 16) + padY * 2;
    const margin = Math.round(14 * s);
    const ink = state.light ? [20, 28, 48] : [255, 255, 255];
    return outlineButton(label, width - margin - w, margin, w, h, ink);
  }

  function configuredIconSize() {
    const s = scale();
    const custom = state.iconSize;
    if (custom == null) {
      return phone() ? Math.round(46 * s) : 40;
    }
    if (typeof custom === "number") {
      return phone() ? Math.round(custom * s) : custom;
    }
    if (phone()) {
      const phoneSize = custom.phone != null ? custom.phone : 28;
      return Math.round(phoneSize * s);
    }
    return custom.desktop != null ? custom.desktop : 26;
  }

  function iconBox() {
    const s = scale();
    const size = configuredIconSize();
    const margin = Math.round((phone() ? 16 : 14) * s);
    return { x: width - margin - size, y: margin, w: size, h: size };
  }

  function iconHitBox(box) {
    if (state.iconSize == null) return box;
    const pad = phone() ? Math.round(6 * scale()) : 6;
    const x = Math.max(0, box.x - pad);
    const y = Math.max(0, box.y - pad);
    const right = Math.min(width, box.x + box.w + pad);
    const bottom = Math.min(height, box.y + box.h + pad);
    return { x: x, y: y, w: right - x, h: bottom - y };
  }

  function drawRecordIcon(hit) {
    noStroke();
    fill(228, 48, 62);
    circle(hit.x + hit.w / 2, hit.y + hit.h / 2, hit.w);
  }

  function drawStopIcon(hit) {
    noStroke();
    fill(236, 242, 255);
    rect(hit.x, hit.y, hit.w, hit.h);
  }

  function drawCornerStopIcon() {
    const hit = iconBox();
    const inset = hit.w * 0.28;
    noStroke();
    fill(state.light ? 20 : 255, state.light ? 28 : 255, state.light ? 48 : 255);
    rect(hit.x + inset, hit.y + inset, hit.w - inset * 2, hit.h - inset * 2, 3);
    state.stopHit = hit;
  }

  function drawSaveIcon(hit) {
    const cx = hit.x + hit.w / 2;
    const stemW = hit.w * 0.18;
    const stemTop = hit.y + hit.h * 0.12;
    const stemH = hit.h * 0.34;
    const ink = state.light ? [20, 28, 48] : [236, 242, 255];
    noStroke();
    fill(ink[0], ink[1], ink[2]);
    rect(cx - stemW / 2, stemTop, stemW, stemH);
    triangle(
      cx - hit.w * 0.3,
      stemTop + stemH - 1,
      cx + hit.w * 0.3,
      stemTop + stemH - 1,
      cx,
      stemTop + stemH + hit.h * 0.24
    );
    stroke(ink[0], ink[1], ink[2]);
    strokeWeight(Math.max(2.5, hit.w * 0.09));
    strokeCap(SQUARE);
    noFill();
    const trayY = hit.y + hit.h * 0.86;
    const trayL = hit.x + hit.w * 0.14;
    const trayR = hit.x + hit.w * 0.86;
    const trayRise = hit.h * 0.16;
    line(trayL, trayY - trayRise, trayL, trayY);
    line(trayL, trayY, trayR, trayY);
    line(trayR, trayY, trayR, trayY - trayRise);
    noStroke();
  }

  function drawIconControls() {
    const visual = iconBox();
    const hit = iconHitBox(visual);
    if (state.phase === "idle") {
      drawRecordIcon(visual);
      state.recordHit = hit;
      state.startHit = hit;
    } else if (state.phase === "recording") {
      drawStopIcon(visual);
      state.stopHit = hit;
    } else if (state.phase === "ready") {
      drawSaveIcon(visual);
      state.saveHit = hit;
    }
  }

  function evenSize(n) {
    return Math.max(2, Math.floor(n / 2) * 2);
  }

  function macroblocks(w, h) {
    return Math.ceil(w / 16) * Math.ceil(h / 16);
  }

  function fitRecordSize(widthPx, heightPx) {
    const maxEdge = 4096;
    const maxBlocks = 36864;
    let scale = Math.min(1, maxEdge / widthPx, maxEdge / heightPx);
    let w = evenSize(widthPx * scale);
    let h = evenSize(heightPx * scale);
    while ((w > maxEdge || h > maxEdge || macroblocks(w, h) > maxBlocks) && scale > 0.2) {
      scale *= 0.96;
      w = evenSize(widthPx * scale);
      h = evenSize(heightPx * scale);
    }
    return { w: w, h: h };
  }

  function needsMirror(canvas, size) {
    return size.w !== canvas.width || size.h !== canvas.height || canvas.width % 2 === 1 || canvas.height % 2 === 1;
  }

  function stopMirror() {
    if (!state.mirror) return;
    state.mirror.running = false;
    state.mirror = null;
  }

  function startMirror(source, w, h) {
    stopMirror();
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    const mirror = { canvas: canvas, running: true };
    function frame() {
      if (!mirror.running) return;
      ctx.drawImage(source, 0, 0, w, h);
      requestAnimationFrame(frame);
    }
    frame();
    state.mirror = mirror;
    return canvas;
  }

  function recordMimes() {
    const types = [
      "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
      "video/mp4;codecs=avc1.4D401E,mp4a.40.2",
      "video/mp4;codecs=avc1,mp4a.40.2",
      "video/mp4",
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
    ];
    const supported = [];
    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) supported.push(type);
    }
    supported.push("");
    return supported;
  }

  function failRecording() {
    stopMirror();
    state.phase = "failed";
  }

  function armRecorder(mime) {
    const options = { videoBitsPerSecond: 8000000, audioBitsPerSecond: 160000 };
    if (mime) options.mimeType = mime;
    let recorder;
    try {
      recorder = new MediaRecorder(state.stream, options);
    } catch (err) {
      return false;
    }

    state.mime = mime;
    state.mediaRecorder = recorder;
    state.chunks = [];
    state.blob = null;
    recorder.ondataavailable = function (event) {
      if (state.mediaRecorder !== recorder) return;
      if (event.data && event.data.size) state.chunks.push(event.data);
    };
    recorder.onerror = function () {
      if (state.mediaRecorder !== recorder) return;
      if (state.phase === "recording" && state.chunks.length === 0 && retryRecording()) return;
      failRecording();
    };
    recorder.onstop = function () {
      if (state.mediaRecorder !== recorder) return;
      if (state.phase !== "finishing") return;
      stopMirror();
      const type = recorder.mimeType ? recorder.mimeType : state.mime || "video/webm";
      state.blob = new Blob(state.chunks, { type: type });
      state.phase = state.blob.size > 0 ? "ready" : "failed";
    };

    try {
      recorder.start(1000);
      return true;
    } catch (err) {
      recorder.ondataavailable = null;
      recorder.onerror = null;
      recorder.onstop = null;
      state.mediaRecorder = null;
      return false;
    }
  }

  function retryRecording() {
    while (state.mimeIndex < state.mimes.length - 1) {
      state.mimeIndex += 1;
      if (armRecorder(state.mimes[state.mimeIndex])) {
        state.phase = "recording";
        return true;
      }
    }
    return false;
  }

  function startRecording() {
    if (state.phase !== "idle" && state.phase !== "live") return;
    const canvas = document.querySelector("canvas");
    if (!canvas || !canvas.captureStream || !window.MediaRecorder) {
      state.phase = "failed";
      return;
    }

    const size = fitRecordSize(canvas.width, canvas.height);
    const source = startMirror(canvas, size.w, size.h);
    state.recordWidth = source.width;
    state.recordHeight = source.height;

    let stream;
    try {
      stream = source.captureStream(30);
    } catch (err) {
      failRecording();
      return;
    }
    if (state.attachAudio) {
      try {
        state.attachAudio(stream);
      } catch (err) {}
    }

    state.stream = stream;
    state.mimes = recordMimes();
    state.mimeIndex = 0;
    state.phase = "recording";
    if (armRecorder(state.mimes[0]) || retryRecording()) return;
    failRecording();
  }

  function stopRecording() {
    if (state.phase !== "recording" || !state.mediaRecorder) return;
    state.phase = "finishing";
    try {
      if (state.mediaRecorder.state === "recording") state.mediaRecorder.requestData();
      state.mediaRecorder.stop();
    } catch (err) {
      failRecording();
    }
  }

  async function saveRecording() {
    if (state.phase !== "ready" || !state.blob) return;
    if (millis() - state.saveLock < 800) return;
    state.saveLock = millis();

    const ext = state.blob.type.includes("mp4") ? "mp4" : "webm";
    const file = new File([state.blob], state.fileBase + "." + ext, { type: state.blob.type });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: state.title });
        state.saveNote = "Saved";
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }
    }

    const url = URL.createObjectURL(state.blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 4000);
    state.saveNote = "Saved";
  }

  function drawLink() {
    const s = scale();
    const size = phone() ? Math.round(18 * s) : 16;
    const bottom = phone() ? Math.round(16 * s) : 14;
    textAlign(CENTER, TOP);
    textSize(size);
    const w = textWidth(SHARE_LABEL);
    const x = width / 2 - w / 2;
    const y = height - bottom - size;
    state.linkHit = { x: x, y: y, w: w, h: size * 1.6 };
    noStroke();
    if (state.light) fill(20, 70, 140);
    else fill(156, 206, 255);
    text(SHARE_LABEL, width / 2, y);
    stroke(state.light ? color(20, 70, 140) : color(156, 206, 255));
    strokeWeight(Math.max(1, size * 0.06));
    line(x, y + size + 2, x + w, y + size + 2);
    noStroke();
    return y;
  }

  window.ClipRecorder = {
    configure: function (options) {
      state.fileBase = options.fileBase || "clip";
      state.title = options.title || "Clip";
      state.light = !!options.light;
      state.cornerControls = !!options.cornerControls;
      state.outlineControls = !!options.outlineControls;
      state.iconControls = !!options.iconControls;
      state.iconStop = !!options.iconStop;
      state.iconSize = options.iconSize == null ? null : options.iconSize;
      state.attachAudio = options.attachAudio || null;
    },
    isLive: function () {
      return state.phase === "recording" || state.phase === "finishing" || state.phase === "ready" || state.phase === "failed";
    },
    bottomReserve: function () {
      const s = scale();
      if (state.iconControls) return phone() ? Math.round(58 * s) : 48;
      if (state.cornerControls) return phone() ? Math.round(56 * s) : 48;
      return phone() ? Math.round(118 * s) : 96;
    },
    draw: function () {
      state.startHit = null;
      state.recordHit = null;
      state.stopHit = null;
      state.saveHit = null;
      state.linkHit = null;

      push();
      colorMode(RGB, 255);
      const s = scale();
      const linkTop = drawLink();
      if (state.iconControls) {
        drawIconControls();
        pop();
        return;
      }
      const size = phone() ? Math.round(24 * s) : 18;
      textSize(size);
      const padX = Math.round((phone() ? 26 : 20) * s);
      const padY = Math.round((phone() ? 12 : 9) * s);
      const h = size + padY * 2;
      const y = linkTop - Math.round(14 * s) - h;
      const ink = state.light ? [255, 255, 255] : [12, 18, 36];
      const paper = state.light ? [20, 28, 48] : [236, 242, 255];

      if (state.phase === "idle") {
        const label = "Start";
        if (state.cornerControls) {
          state.startHit = cornerButton(label);
        } else if (state.outlineControls) {
          const w = textWidth(label) + padX * 2;
          state.startHit = outlineButton(label, width / 2 - w / 2, y, w, h, [255, 255, 255]);
        } else {
          const w = textWidth(label) + padX * 2;
          state.startHit = button(label, width / 2 - w / 2, y, w, h, paper, ink);
        }
      } else if (state.phase === "recording") {
        const label = "Stop";
        if (state.iconStop) {
          drawCornerStopIcon();
        } else if (state.cornerControls || state.outlineControls) {
          state.stopHit = cornerButton(label);
        } else {
          textSize(phone() ? Math.round(20 * s) : 16);
          const stopW = textWidth(label) + padX * 2;
          const stopH = (phone() ? Math.round(20 * s) : 16) + padY * 2;
          const margin = Math.round(14 * s);
          state.stopHit = button(
            label,
            width - margin - stopW,
            margin,
            stopW,
            stopH,
            [220, 48, 64],
            [255, 255, 255]
          );
        }
      } else if (state.phase === "finishing") {
        textAlign(CENTER, CENTER);
        textSize(size);
        fill(state.light ? 20 : 236, state.light ? 28 : 242, state.light ? 48 : 255);
        text("Finishing video…", width / 2, y + h / 2);
      } else if (state.phase === "ready") {
        const label = state.saveNote || "Save video";
        const w = textWidth(label) + padX * 2;
        if (state.outlineControls && !state.cornerControls) {
          state.saveHit = outlineButton(label, width / 2 - w / 2, y, w, h, [255, 255, 255]);
        } else {
          state.saveHit = button(label, width / 2 - w / 2, y, w, h, paper, ink);
        }
      } else if (state.phase === "failed") {
        textAlign(CENTER, CENTER);
        textSize(size);
        fill(state.light ? 20 : 236, state.light ? 28 : 242, state.light ? 48 : 255);
        text("Video unavailable", width / 2, y + h / 2);
      }
      pop();
    },
    press: function (x, y) {
      if (hitRect(state.linkHit, x, y)) {
        window.open(SHARE_URL, "_blank", "noopener,noreferrer");
        return true;
      }
      if (state.phase === "idle" && (hitRect(state.startHit, x, y) || hitRect(state.recordHit, x, y))) {
        startRecording();
        return true;
      }
      if (state.phase === "recording" && hitRect(state.stopHit, x, y)) {
        stopRecording();
        return true;
      }
      if (state.phase === "ready" && hitRect(state.saveHit, x, y)) {
        saveRecording();
        return true;
      }
      return false;
    },
    snapshot: function () {
      return {
        phase: state.phase,
        bytes: state.blob ? state.blob.size : 0,
        type: state.blob ? state.blob.type : state.mime,
        recordWidth: state.recordWidth,
        recordHeight: state.recordHeight,
        startHit: state.startHit,
        recordHit: state.recordHit,
        stopHit: state.stopHit,
        saveHit: state.saveHit,
        linkHit: state.linkHit,
        iconBox: iconBox(),
      };
    },
    iconBox: function () {
      return iconBox();
    },
  };
})();
