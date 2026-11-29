// Synthesises the narration with Microsoft Edge neural TTS (edge-tts), ahead
// of recording, so the recorder can pace the UI to the real voice timing.
// Writes one 48kHz mono wav per beat plus a manifest of measured durations.
import fs from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { beats } from "./beats.mjs";

const run = promisify(execFile);
const DIR = path.resolve("docs/.demo-video/vo");
const VOICE = process.env.DEMO_VOICE ?? "en-US-BrianMultilingualNeural";
const RATE = process.env.DEMO_RATE ?? "-4%";
const PITCH = process.env.DEMO_PITCH ?? "-2Hz";

export async function durationMs(file) {
  const { stdout } = await run("ffprobe", [
    "-v", "error", "-show_entries", "format=duration",
    "-of", "default=nw=1:nk=1", file,
  ]);
  return Math.round(Number(stdout.trim()) * 1000);
}

async function synthOne(beat, i) {
  const mp3 = path.join(DIR, `${i}-${beat.id}.mp3`);
  const wav = path.join(DIR, `${i}-${beat.id}.wav`);

  // edge-tts occasionally drops a connection; retry before giving up.
  let lastErr;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      await run("python3", [
        "-m", "edge_tts",
        "--voice", VOICE,
        `--rate=${RATE}`,
        `--pitch=${PITCH}`,
        "--text", beat.narration,
        "--write-media", mp3,
      ], { timeout: 120000 });
      if ((await fs.stat(mp3)).size > 2000) break;
      throw new Error("empty audio");
    } catch (err) {
      lastErr = err;
      if (attempt === 4) throw new Error(`TTS failed for "${beat.id}": ${lastErr.message}`);
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }

  // Normalise each line on its own so no sentence sits lower than the rest,
  // and trim the dead air edge-tts leaves at the head/tail.
  await run("ffmpeg", [
    "-y", "-loglevel", "error", "-i", mp3,
    "-af", "silenceremove=start_periods=1:start_silence=0.06:start_threshold=-50dB:"
         + "stop_periods=-1:stop_silence=0.35:stop_threshold=-50dB,"
         + "loudnorm=I=-17:TP=-1.5:LRA=11,"
         + "highpass=f=85,"
         + "acompressor=threshold=-18dB:ratio=3:attack=12:release=180",
    "-ar", "48000", "-ac", "1", wav,
  ]);

  return { id: beat.id, wav, ms: await durationMs(wav), text: beat.narration };
}

export async function synthAll() {
  await fs.mkdir(DIR, { recursive: true });
  const lines = [];
  for (let i = 0; i < beats.length; i++) {
    const line = await synthOne(beats[i], i);
    lines.push(line);
    console.log(`  vo ${String(i).padStart(2)}  ${(line.ms / 1000).toFixed(1)}s  ${line.id}`);
  }
  const manifest = path.resolve("docs/.demo-video/narration.json");
  await fs.writeFile(manifest, JSON.stringify({ voice: VOICE, rate: RATE, lines }, null, 2));
  const total = lines.reduce((a, l) => a + l.ms, 0);
  console.log(`\nvoice=${VOICE} lines=${lines.length} speech=${(total / 1000).toFixed(1)}s`);
  return lines;
}

if (import.meta.url === `file://${process.argv[1]}`) await synthAll();
