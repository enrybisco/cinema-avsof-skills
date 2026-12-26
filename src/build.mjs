/** Rebuilds the server, manifests and catalogues from the skills and package.json: `npm run build`. */
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { build } from "esbuild";
import { parse } from "yaml";

const root = path.resolve(import.meta.dirname, "..");
const { version } = JSON.parse(await readFile(path.join(root, "package.json"), "utf8"));
const REPO = "https://github.com/enrybisco/cinema-avsof-skills";
const PLATFORM = "https://cinema.avsof.com/";
const author = { name: "AVSOF Bisco Enrico", url: "https://avsof.com/" };
const summary = "Plan a short video: concept, storyboard, shots, on-screen text, subtitles and API requests. Italiano: prepara un video breve, dall'idea ai sottotitoli.";
const write = async (file, data) => {
  const target = path.join(root, file);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, typeof data === "string" ? data : `${JSON.stringify(data, null, 2)}\n`);
};

const result = await build({
  absWorkingDir: root, entryPoints: ["src/server.mjs"], outfile: "server/cinema.mjs", bundle: true, platform: "node", target: "node22",
  format: "esm", minifySyntax: true, legalComments: "none", metafile: true, define: { __VERSION__: JSON.stringify(version) },
  banner: { js: 'import { createRequire as __cr } from "node:module"; const require = __cr(import.meta.url);' },
});
const packages = new Set(Object.keys(result.metafile.outputs["server/cinema.mjs"].inputs)
  .map((file) => file.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//)?.[1]).filter(Boolean));
const licences = [];
for (const folder of [...packages].sort()) {
  const data = JSON.parse(await readFile(path.join(root, folder, "package.json"), "utf8"));
  const file = (await readdir(path.join(root, folder))).find((skill) => /^licen[cs]e/i.test(skill));
  if (!file) throw new Error(`Missing licence: ${data.name}`);
  licences.push(`${data.name} ${data.version} (${data.license})\n\n${(await readFile(path.join(root, folder, file), "utf8")).trim()}`);
}
await write("server/THIRD-PARTY-LICENSES.txt", `${licences.join(`\n\n${"-".repeat(72)}\n\n`)}\n`);

const names = (await readdir(path.join(root, "skills"), { withFileTypes: true })).filter((v) => v.isDirectory()).map((v) => v.name).sort();
const singles = [];
for (const skill of names) {
  const text = await readFile(path.join(root, "skills", skill, "SKILL.md"), "utf8");
  const { name, description } = parse(text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "");
  if (name !== skill || !description) throw new Error(`Invalid header: ${skill}`);
  await write(`skills/${skill}/.claude-plugin/plugin.json`, { name, description, version, author, skills: ["./"], homepage: PLATFORM, repository: REPO });
  singles.push({ name, description, source: `./skills/${skill}`, version, author });
}
const server = (variable) => ({ "cinema-avsof-local": { command: "node", args: [`\${${variable}}/server/cinema.mjs`] } });
const full = { name: "cinema-avsof", version, description: summary, author, homepage: PLATFORM, repository: REPO,
  keywords: ["video", "storyboard", "shot-list", "subtitles", "srt", "reel", "mcp"] };
await write(".claude-plugin/plugin.json", { ...full, skills: "./skills/", mcpServers: server("CLAUDE_PLUGIN_ROOT") });
await write(".claude-plugin/marketplace.json", { name: "cinema-avsof", owner: { name: author.name }, metadata: { description: summary },
  plugins: [{ name: "cinema-avsof", description: summary, source: "./", version, author }, ...singles] });

// Codex reads the plugin from a subfolder, so it gets a complete copy.
const codex = "plugins/cinema-avsof";
await rm(path.join(root, codex), { recursive: true, force: true });
for (const skill of names) await write(`${codex}/skills/${skill}/SKILL.md`, await readFile(path.join(root, "skills", skill, "SKILL.md"), "utf8"));
for (const file of ["server/cinema.mjs", "server/THIRD-PARTY-LICENSES.txt", "openapi.json", "openapi.it.json"]) await write(`${codex}/${file}`, await readFile(path.join(root, file), "utf8"));
await mkdir(path.join(root, codex, "assets"), { recursive: true });
await writeFile(path.join(root, codex, "assets/avsof.png"), await readFile(path.join(root, "assets/avsof.png")));
await write(`${codex}/.mcp.json`, { mcpServers: { "cinema-avsof-local": { type: "stdio", command: "node", args: ["${PLUGIN_ROOT}/server/cinema.mjs"], cwd: "${PLUGIN_ROOT}" } } });
await write(`${codex}/.codex-plugin/plugin.json`, { ...full, skills: "./skills/", mcpServers: "./.mcp.json", interface: {
  displayName: "Cinema · AVSOF Bisco", shortDescription: "From idea to video, scene by scene", longDescription: summary,
  developerName: "Avsof di Enrico Bisco", category: "Creativity", capabilities: ["Storyboard", "Subtitles", "API checks"], websiteURL: PLATFORM,
  defaultPrompt: ["Build the storyboard for a 15-second video.", "Create subtitles from these lines.", "Check this request for the Cinema API."],
  composerIcon: "./assets/avsof.png", logo: "./assets/avsof.png" } });
await write(".agents/plugins/marketplace.json", { name: "cinema-avsof", interface: { displayName: "Cinema · AVSOF Bisco Enrico" }, plugins: [
  { name: "cinema-avsof", source: { source: "local", path: `./${codex}` }, policy: { installation: "AVAILABLE", authentication: "ON_INSTALL" }, category: "Creativity" }] });
console.log(`Version ${version}: ${names.length} skills, ${packages.size} bundled libraries.`);
