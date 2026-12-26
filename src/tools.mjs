import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { z } from "zod";

/** Cautious speeds for a short video. Tool users can change them. */
const READING = 15; // characters per second
const SPEAKING = 2.5; // words per second
const LINE = 42; // characters per subtitle line

const seconds = z.number().positive().max(600);
const round = (n) => Math.round(n * 1000) / 1000;
const countWords = (text) => text.trim().split(/\s+/u).filter(Boolean).length;

export const StoryboardSchema = {
  durationSeconds: seconds.describe("Total length of the video."),
  charactersPerSecond: z.number().min(5).max(30).default(READING).describe("Reading speed for on-screen text."),
  wordsPerSecond: z.number().min(1).max(5).default(SPEAKING).describe("Speed of the voice-over."),
  scenes: z.array(z.object({
    title: z.string().min(1).max(160),
    seconds,
    text: z.string().max(600).default("").describe("Text shown on screen."),
    voice: z.string().max(2000).default("").describe("Words spoken."),
  }).strict()).min(1).max(60),
};

/** Places the scenes on a timeline and checks that text and voice-over fit. */
export function storyboard(data) {
  const { durationSeconds, charactersPerSecond, wordsPerSecond, scenes } = z.object(StoryboardSchema).strict().parse(data);
  const checks = [];
  let start = 0;
  const rows = scenes.map((scene, index) => {
    const end = round(start + scene.seconds);
    const reading = round([...scene.text.trim()].length / charactersPerSecond);
    const speaking = round(countWords(scene.voice) / wordsPerSecond);
    if (reading > scene.seconds) checks.push(`Scene ${index + 1}: the text takes about ${reading} s to read, you have ${scene.seconds}.`);
    if (speaking > scene.seconds) checks.push(`Scene ${index + 1}: the voice-over takes about ${speaking} s, you have ${scene.seconds}.`);
    const row = { scene: index + 1, title: scene.title, start, end, readingSeconds: reading, speakingSeconds: speaking };
    start = end;
    return row;
  });
  const difference = round(start - durationSeconds);
  if (difference) checks.unshift(`The scenes last ${start} s: ${Math.abs(difference)} s ${difference > 0 ? "over" : "under"} the planned ${durationSeconds} s.`);
  return { totalSeconds: start, differenceSeconds: difference, scenes: rows, checks };
}

export const SubtitlesSchema = {
  charactersPerLine: z.number().int().min(20).max(60).default(LINE),
  charactersPerSecond: z.number().min(5).max(30).default(READING),
  cues: z.array(z.object({
    start: z.number().min(0).max(36000).describe("Seconds from the start of the video."),
    end: z.number().positive().max(36000),
    text: z.string().trim().min(1).max(600),
  }).strict()).min(1).max(1000),
};

function timestamp(value) {
  const ms = Math.round(value * 1000);
  const part = (n, digits = 2) => String(n).padStart(digits, "0");
  return `${part(Math.floor(ms / 3_600_000))}:${part(Math.floor(ms / 60_000) % 60)}:${part(Math.floor(ms / 1000) % 60)},${part(ms % 1000, 3)}`;
}
function wrap(text, limit) {
  const lines = [""];
  for (const word of text.split(/\s+/u)) {
    const last = lines.at(-1);
    if (last && [...last, ...word].length + 1 > limit) lines.push(word);
    else lines[lines.length - 1] = last ? `${last} ${word}` : word;
  }
  return lines;
}

/** Returns an SRT file and flags long lines, overlaps and cues that are too fast. */
export function subtitles(data) {
  const { charactersPerLine, charactersPerSecond, cues } = z.object(SubtitlesSchema).strict().parse(data);
  const checks = [];
  const blocks = cues.map(({ start, end, text }, index) => {
    const number = index + 1;
    if (end <= start) throw new Error(`Cue ${number}: the end must come after the start.`);
    if (index && start < cues[index - 1].end) checks.push(`Cue ${number}: starts before the previous one ends.`);
    const lines = wrap(text, charactersPerLine);
    if (lines.length > 2) checks.push(`Cue ${number}: takes ${lines.length} lines, split it in two.`);
    if (lines.some((line) => [...line].length > charactersPerLine)) checks.push(`Cue ${number}: one word is wider than the line.`);
    const speed = round([...text].length / (end - start));
    if (speed > charactersPerSecond) checks.push(`Cue ${number}: ${speed} characters per second, hard to read.`);
    return `${number}\n${timestamp(start)} --> ${timestamp(end)}\n${lines.join("\n")}`;
  });
  return { srt: `${blocks.join("\n\n")}\n`, checks };
}

const contract = JSON.parse(readFileSync(new URL("../openapi.json", import.meta.url), "utf8"));
const sceneSchema = contract.paths["/api/v1/generations/quote"].post.requestBody.content["application/json"].schema;
const ajv = addFormats(new Ajv2020({ allErrors: true, strict: false }));
const validate = ajv.compile(sceneSchema);

export const RequestSchema = {
  scene: z.record(z.string(), z.unknown()).describe("Scene request, as in examples/scene.json."),
};

/** Compares a request with the public API contract. It sends nothing. */
export function request(data) {
  const { scene } = z.object(RequestSchema).strict().parse(data);
  const checks = [];
  if (!validate(scene)) for (const error of validate.errors) {
    const field = error.instancePath.slice(1).replaceAll("/", ".") || "request";
    const name = error.params.missingProperty ?? error.params.additionalProperty;
    const allowed = error.params.allowedValues?.join(", ");
    checks.push(error.keyword === "required" ? `Missing ${field === "request" ? "" : `${field}.`}${name}.`
      : error.keyword === "additionalProperties" ? `Unexpected field ${name} in ${field}.`
        : `${field}: value not allowed${allowed ? `. Choose from ${allowed}` : ` (${error.message})`}.`);
  }
  const { durationSeconds, sceneCount } = scene.brief ?? {};
  if (Number.isInteger(durationSeconds) && Number.isInteger(sceneCount) && sceneCount > 0) {
    if (durationSeconds % sceneCount) checks.push(`${durationSeconds} s divided by ${sceneCount} scenes does not give whole seconds.`);
    if (Number.isInteger(scene.sceneIndex) && scene.sceneIndex >= sceneCount) checks.push(`sceneIndex must be lower than ${sceneCount}: the first scene is 0.`);
  }
  return { valid: checks.length === 0, checks };
}

export const TOOLS = [
  { name: "cinema_storyboard", title: "Check the storyboard", schema: StoryboardSchema, run: storyboard,
    description: "Works out the start and end of each scene and checks total length, on-screen text and voice-over. Italiano: controlla i tempi della scaletta." },
  { name: "cinema_subtitles", title: "Create the subtitles", schema: SubtitlesSchema, run: subtitles,
    description: "Turns cues into an SRT file and flags the ones that are too long or too fast. Italiano: crea i sottotitoli SRT." },
  { name: "cinema_request", title: "Check the API request", schema: RequestSchema, run: request,
    description: "Checks a scene request against the Cinema AVSOF API contract. It sends no data and uses no credits. Italiano: controlla una richiesta API senza inviarla." },
];
