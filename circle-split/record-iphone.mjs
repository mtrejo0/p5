#!/usr/bin/env node
/**
 * Record Circle Split as an iPhone-sized video with sound.
 *
 * From this folder:
 *   npm install
 *   npm run record
 *
 * Optional:
 *   node record-iphone.mjs --out circle-split-500-iphone.mp4
 *
 * Needs Google Chrome, ffmpeg, and ffprobe. If nothing is serving the
 * sketch, the script starts a local server on port 8088.
 */

import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(ROOT, "..");
const WIDTH = 1080;
const HEIGHT = 2340;
const PORT = 8088;
const PAGE_URL = `http://127.0.0.1:${PORT}/circle-split/?v=record`;
const CHROME =
  process.env.CHROME_PATH ||
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const outArg = process.argv.indexOf("--out");
const OUT_MP4 = path.resolve(
  ROOT,
  outArg >= 0 && process.argv[outArg + 1]
    ? process.argv[outArg + 1]
    : "circle-split-500-iphone.mp4"
);
const OUT_WEBM = OUT_MP4.replace(/\.mp4$/i, "") + ".webm";
const LOG = path.join(ROOT, "record-iphone.log");

function log(line) {
  const text = `${new Date().toISOString()} ${line}\n`;
  fs.appendFileSync(LOG, text);
  console.log(line);
}

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: "inherit", ...options });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} exited ${code}`));
    });
  });
}

function capture(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args);
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve(stdout);
      else reject(new Error(stderr || `${command} exited ${code}`));
    });
  });
}

async function pageIsUp() {
  try {
    const response = await fetch(PAGE_URL);
    return response.ok;
  } catch {
    return false;
  }
}

async function ensureServer() {
  if (await pageIsUp()) return null;
  const server = spawn("python3", ["-m", "http.server", String(PORT)], {
    cwd: REPO,
    stdio: "ignore",
  });
  for (let i = 0; i < 40; i++) {
    if (await pageIsUp()) return server;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  server.kill();
  throw new Error(`Circle Split did not come up at ${PAGE_URL}`);
}

function receiveUpload() {
  let settle;
  const body = new Promise((resolve, reject) => {
    settle = { resolve, reject };
  });
  const server = http.createServer((req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "*");
    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }
    if (req.method !== "POST") {
      res.writeHead(404);
      res.end();
      return;
    }
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      res.writeHead(200, { "Content-Type": "text/plain" });
      res.end("saved");
      server.close();
      settle.resolve(Buffer.concat(chunks));
    });
  });
  const ready = new Promise((resolve, reject) => {
    server.on("error", (error) => {
      settle.reject(error);
      reject(error);
    });
    server.listen(0, "127.0.0.1", () => resolve(server.address().port));
  });
  return { ready, body };
}

async function videoDuration(file) {
  const raw = await capture("ffprobe", [
    "-v",
    "error",
    "-select_streams",
    "v:0",
    "-show_entries",
    "packet=pts_time",
    "-of",
    "csv=p=0",
    file,
  ]);
  const times = raw
    .trim()
    .split("\n")
    .map((line) => Number(line.split(",")[0]))
    .filter((value) => Number.isFinite(value));
  if (!times.length) throw new Error(`No video packets in ${file}`);
  return times[times.length - 1] + 1 / 30;
}

async function convert(webm, mp4) {
  const duration = await videoDuration(webm);
  const partial = mp4.replace(/\.mp4$/i, "") + ".partial.mp4";
  await run("ffmpeg", [
    "-y",
    "-i",
    webm,
    "-vf",
    "fps=30,scale=in_range=full:out_range=tv,format=yuv420p",
    "-c:v",
    "libx264",
    "-profile:v",
    "high",
    "-level",
    "5.0",
    "-pix_fmt",
    "yuv420p",
    "-preset",
    "medium",
    "-crf",
    "20",
    "-color_range",
    "tv",
    "-colorspace",
    "bt709",
    "-color_primaries",
    "bt709",
    "-color_trc",
    "bt709",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-ar",
    "48000",
    "-ac",
    "2",
    "-af",
    "apad",
    "-t",
    duration.toFixed(3),
    "-movflags",
    "+faststart",
    partial,
  ]);
  fs.renameSync(partial, mp4);
  return duration;
}

fs.writeFileSync(LOG, "");

if (!fs.existsSync(CHROME)) {
  throw new Error(`Chrome not found at ${CHROME}. Set CHROME_PATH.`);
}

const ownedServer = await ensureServer();
const upload = receiveUpload();
const uploadPort = await upload.ready;

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: "new",
  args: [
    "--autoplay-policy=no-user-gesture-required",
    "--use-fake-ui-for-media-stream",
    `--window-size=${WIDTH},${HEIGHT}`,
  ],
});

let failed = false;
try {
  const page = await browser.newPage();
  await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });
  await page.goto(PAGE_URL, { waitUntil: "networkidle0" });
  await page.waitForFunction(() => window.__circleSplit && document.querySelector("canvas"));

  await page.evaluate(
    (width, height) => {
      pixelDensity(1);
      resizeCanvas(width, height);
      resetGame();
    },
    WIDTH,
    HEIGHT
  );

  await page.mouse.click(24, 24);
  await page.keyboard.press("r");
  await page.evaluate(async () => {
    unlockAudio();
    if (audioCtx && audioCtx.state === "suspended") await audioCtx.resume();
  });

  const started = await page.evaluate(() => {
    const canvas = document.querySelector("canvas");
    const stream = canvas.captureStream(30);
    const dest = audioCtx.createMediaStreamDestination();
    masterGain.connect(dest);
    dest.stream.getAudioTracks().forEach((track) => stream.addTrack(track));

    // Keep the audio track clock running between pops.
    const keep = audioCtx.createConstantSource();
    const silent = audioCtx.createGain();
    silent.gain.value = 0;
    keep.connect(silent);
    silent.connect(dest);
    keep.start();

    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
      ? "video/webm;codecs=vp9,opus"
      : "video/webm";
    const rec = new MediaRecorder(stream, {
      mimeType: mime,
      videoBitsPerSecond: 10000000,
      audioBitsPerSecond: 192000,
    });
    const chunks = [];
    rec.ondataavailable = (event) => {
      if (event.data && event.data.size) chunks.push(event.data);
    };
    window.__chunks = chunks;
    window.__recorder = rec;
    window.__keepAlive = keep;
    rec.start(1000);
    return {
      mime: rec.mimeType,
      tracks: stream.getTracks().map((track) => track.kind),
      canvas: [canvas.width, canvas.height],
      audio: audioCtx.state,
      game: window.__circleSplit(),
    };
  });
  log(`started ${JSON.stringify(started)}`);
  if (started.canvas[0] !== WIDTH || started.canvas[1] !== HEIGHT) {
    throw new Error(`Canvas was ${started.canvas.join("x")}, expected ${WIDTH}x${HEIGHT}`);
  }
  if (!started.tracks.includes("audio") || !started.tracks.includes("video")) {
    throw new Error(`Recording tracks were ${started.tracks.join(", ")}`);
  }

  const deadline = Date.now() + 8 * 60 * 1000;
  let poppedAt = 0;
  let sawPop = false;
  while (Date.now() < deadline) {
    const state = await page.evaluate(() => ({
      game: window.__circleSplit(),
      recording: window.__recorder ? window.__recorder.state : null,
      peak: audioPeak,
      audioTrack: window.__recorder
        ? window.__recorder.stream.getAudioTracks()[0]?.readyState
        : null,
    }));
    log(
      `balls=${state.game.balls} splits=${state.game.splits} popped=${state.game.popped} peak=${Math.round(state.peak)} rec=${state.recording} audio=${state.audioTrack}`
    );
    if (state.recording !== "recording") {
      throw new Error(`Recorder stopped early: ${state.recording}`);
    }
    if (state.game.popped) {
      sawPop = true;
      if (!poppedAt) poppedAt = Date.now();
      if (Date.now() - poppedAt > 3200) break;
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  if (!sawPop) throw new Error("Circle Split did not pop before the recording deadline");

  const saved = await page.evaluate(async (port) => {
    const rec = window.__recorder;
    if (rec && rec.state === "recording") {
      await new Promise((resolve) => {
        rec.onstop = resolve;
        rec.stop();
      });
    }
    if (window.__keepAlive) window.__keepAlive.stop();
    const blob = new Blob(window.__chunks, { type: rec.mimeType || "video/webm" });
    const response = await fetch(`http://127.0.0.1:${port}/`, {
      method: "POST",
      body: blob,
    });
    if (!response.ok) throw new Error("Could not upload the recording");
    return { size: blob.size, mime: blob.type, game: window.__circleSplit() };
  }, uploadPort);

  const webm = await upload.body;
  if (webm.length < 1000) throw new Error("Recording upload was empty");
  fs.writeFileSync(OUT_WEBM, webm);
  log(`saved ${saved.size} ${saved.mime} ${JSON.stringify(saved.game)}`);

  const duration = await convert(OUT_WEBM, OUT_MP4);
  log(`wrote ${OUT_MP4} duration=${duration.toFixed(3)}`);
} catch (error) {
  failed = true;
  log(`failed ${error.stack || error.message}`);
  throw error;
} finally {
  await browser.close();
  if (ownedServer) ownedServer.kill();
  if (!failed) log("done");
}
