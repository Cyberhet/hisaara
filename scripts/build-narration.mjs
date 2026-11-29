// Builds a spoken narration track from demo captions and muxes it into the
// final 1080p MP4. Requires macOS `say` (Samantha voice) + ffmpeg.
import fs from "node:fs/promises";
import path from "node:path";
import { execFileSync } from "node:child_process";

const DIR = path.resolve("docs/.demo-video");
const RAW = path.join(DIR, "raw.webm");
const MARKERS = JSON.parse(await fs.readFile(path.join(DIR, "markers.json"), "utf8"));
const FINAL = path.resolve("docs/HISAARA-demo.mp4");
const VOICE = process.env.DEMO_VOICE ?? "Samantha";
const RATE = process.env.DEMO_RATE ?? "185";

function run(cmd, args) {
  return execFileSync(cmd, args, { stdio: ["ignore", "pipe", "pipe"] }).toString().trim();
}

function durationMs(file) {
  return Math.round(Number(run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", file])) * 1000);
}

const audio = [];
const warnings = [];
for (let i = 0; i < MARKERS.length; i++) {
  const textFile = path.join(DIR, `line-${i}.txt`);
  const aiff = path.join(DIR, `line-${i}.aiff`);
  const wav = path.join(DIR, `line-${i}.wav`);
  await fs.writeFile(textFile, MARKERS[i].narration, "utf8");
  run("say", ["-v", VOICE, "-r", RATE, "-o", aiff, "-f", textFile]);
  run("ffmpeg", ["-y", "-loglevel", "error", "-i", aiff, "-ar", "48000", "-ac", "1", wav]);
  const len = durationMs(wav);
  const next = MARKERS[i + 1]?.atMs ?? durationMs(RAW);
  if (len > next - MARKERS[i].atMs + 500) warnings.push(`line ${i}: ${len}ms into ${next - MARKERS[i].atMs}ms slot`);
  audio.push({ wav, atMs: MARKERS[i].atMs, len });
}

const filter = audio.map((a, i) => `[${i}:a]adelay=${Math.max(0, a.atMs)}:all=1[a${i}]`).join(";")
  + ";" + audio.map((_, i) => `[a${i}]`).join("") + `amix=inputs=${audio.length}:duration=longest:normalize=0[a]`;
const mixed = path.join(DIR, "narration.wav");
run("ffmpeg", ["-y", "-loglevel", "error", ...audio.flatMap((a) => ["-i", a.wav]), "-filter_complex", filter, "-map", "[a]", "-ar", "48000", mixed]);

const videoDur = durationMs(RAW);
run("ffmpeg", [
  "-y", "-loglevel", "error", "-i", RAW, "-i", mixed,
  "-vf", "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2",
  "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
  "-c:a", "aac", "-b:a", "128k", "-shortest", "-movflags", "+faststart", FINAL,
]);

console.log(`final=${FINAL} duration=${durationMs(FINAL)}ms size=${(await fs.stat(FINAL)).size} bytes`);
if (warnings.length) console.log(`timing warnings: ${warnings.join("; ")}`);
