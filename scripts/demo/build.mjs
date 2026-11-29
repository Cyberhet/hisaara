// Mixes the narration over the recorded footage and encodes the deliverable.
//
//  - corrects marker drift between wall-clock and the recorded timeline
//  - lays each narration line at its beat's real start time
//  - adds a quiet harmonic bed, side-chain ducked under the voice
//  - normalises to a broadcast-ish loudness target and encodes 1080p H.264
//  - writes a matching .srt for the YouTube upload
import fs from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);
const OUT = path.resolve("docs/.demo-video");
const RAW = path.join(OUT, "raw.webm");
const FINAL = path.resolve("docs/HISAARA-demo.mp4");
const SRT = path.resolve("docs/HISAARA-demo.srt");
const MAX_SECONDS = 180; // hackathon cap

const ff = (args) => run("ffmpeg", ["-y", "-loglevel", "error", ...args], { maxBuffer: 1 << 26 });

async function durationMs(file) {
  const { stdout } = await run("ffprobe", [
    "-v", "error", "-show_entries", "format=duration",
    "-of", "default=nw=1:nk=1", file,
  ]);
  return Math.round(Number(stdout.trim()) * 1000);
}

const { wallMs, markers } = JSON.parse(await fs.readFile(path.join(OUT, "markers.json"), "utf8"));
const vo = JSON.parse(await fs.readFile(path.join(OUT, "narration.json"), "utf8"));
const wavById = new Map(vo.lines.map((l) => [l.id, l.wav]));

const videoMs = await durationMs(RAW);

// Playwright's recorder can drop frames under load, so the recorded timeline
// drifts from wall-clock. Rescale the marker times onto the real timeline
// rather than letting the narration slide out of sync late in the film.
const drift = videoMs / wallMs;
if (Math.abs(1 - drift) > 0.06) {
  console.warn(`! large timeline drift: video ${videoMs}ms vs wall ${wallMs}ms (x${drift.toFixed(3)})`);
}
const placed = markers.map((m) => ({
  ...m,
  wav: wavById.get(m.id),
  startMs: Math.max(0, Math.round(m.atMs * drift)),
}));

// ---------------------------------------------------------------- narration
const voiceWav = path.join(OUT, "voice.wav");
await ff([
  ...placed.flatMap((p) => ["-i", p.wav]),
  "-filter_complex",
  placed.map((p, i) => `[${i}:a]adelay=${p.startMs}:all=1[v${i}]`).join(";")
    + ";" + placed.map((_, i) => `[v${i}]`).join("")
    + `amix=inputs=${placed.length}:duration=longest:normalize=0,`
    + `apad=whole_dur=${(videoMs / 1000).toFixed(3)}[a]`,
  "-map", "[a]", "-ar", "48000", "-ac", "1", "-t", (videoMs / 1000).toFixed(3), voiceWav,
]);

// ------------------------------------------------------------- harmonic bed
// Four detuned partials of an A-minor pad, heavily low-passed so it reads as
// warmth under the voice rather than as a tune competing with it.
const d = (videoMs / 1000 + 1).toFixed(3);
const padWav = path.join(OUT, "pad.wav");
const fadeOut = Math.max(0, videoMs / 1000 - 6).toFixed(3);
await ff([
  "-f", "lavfi", "-i", `sine=frequency=110:duration=${d}`,
  "-f", "lavfi", "-i", `sine=frequency=164.81:duration=${d}`,
  "-f", "lavfi", "-i", `sine=frequency=220.5:duration=${d}`,
  "-f", "lavfi", "-i", `sine=frequency=329.63:duration=${d}`,
  "-filter_complex",
  "[0:a][1:a][2:a][3:a]amix=inputs=4:normalize=0,"
  + "tremolo=f=0.13:d=0.32,"
  + "lowpass=f=720,"
  + "aecho=0.8:0.88:1100|1700:0.42|0.3,"
  + "volume=0.055,"
  + `afade=t=in:st=0:d=4.5,afade=t=out:st=${fadeOut}:d=6[p]`,
  "-map", "[p]", "-ar", "48000", "-ac", "1", "-t", (videoMs / 1000).toFixed(3), padWav,
]);

// ------------------------------------------------------------- mix + encode
await ff([
  "-i", RAW, "-i", voiceWav, "-i", padWav,
  "-filter_complex",
  // duck the pad whenever the narrator is speaking, then sum
  "[2:a][1:a]sidechaincompress=threshold=0.015:ratio=8:attack=25:release=450[duck];"
  + "[1:a][duck]amix=inputs=2:duration=first:normalize=0,"
  + "loudnorm=I=-15:TP=-1.5:LRA=11,"
  + "alimiter=limit=0.95,"
  + "aformat=channel_layouts=stereo[aout];"
  + "[0:v]scale=1920:1080:force_original_aspect_ratio=decrease,"
  + "pad=1920:1080:(ow-iw)/2:(oh-ih)/2,"
  + "fade=t=in:st=0:d=1.1,"
  + `fade=t=out:st=${(videoMs / 1000 - 1.2).toFixed(3)}:d=1.2,`
  + "format=yuv420p[vout]",
  "-map", "[vout]", "-map", "[aout]",
  "-c:v", "libx264", "-preset", "slow", "-crf", "18",
  "-profile:v", "high", "-level", "4.1", "-r", "30",
  "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
  "-movflags", "+faststart",
  FINAL,
]);

// --------------------------------------------------------------------- srt
const ts = (ms) => {
  const h = String(Math.floor(ms / 3600000)).padStart(2, "0");
  const m = String(Math.floor(ms / 60000) % 60).padStart(2, "0");
  const s = String(Math.floor(ms / 1000) % 60).padStart(2, "0");
  return `${h}:${m}:${s},${String(ms % 1000).padStart(3, "0")}`;
};
await fs.writeFile(
  SRT,
  placed
    .map((p, i) => `${i + 1}\n${ts(p.startMs)} --> ${ts(p.startMs + p.ms)}\n${p.text}\n`)
    .join("\n"),
);

const finalMs = await durationMs(FINAL);
const bytes = (await fs.stat(FINAL)).size;
console.log(
  `final=${FINAL}\nduration=${(finalMs / 1000).toFixed(1)}s size=${(bytes / 1e6).toFixed(1)}MB `
  + `drift=x${drift.toFixed(3)} lines=${placed.length}`,
);
console.log(`srt=${SRT}`);

if (finalMs > MAX_SECONDS * 1000) {
  console.error(`\nFAIL: ${(finalMs / 1000).toFixed(1)}s exceeds the ${MAX_SECONDS}s limit.`);
  process.exit(1);
}
