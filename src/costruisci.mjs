/** Rigenera server, manifesti e cataloghi dalle skill e da package.json: `npm run build`. */
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { build } from "esbuild";
import { parse } from "yaml";

const radice = path.resolve(import.meta.dirname, "..");
const { version } = JSON.parse(await readFile(path.join(radice, "package.json"), "utf8"));
const REPO = "https://github.com/enrybisco/cinema-avsof-skills";
const PIATTAFORMA = "https://cinema.avsof.com/";
const autore = { name: "AVSOF Bisco Enrico", url: "https://avsof.com/" };
const riassunto = "Prepara un video breve: idea, scaletta, scene, testi, sottotitoli e richieste API. Plan short videos, storyboards and subtitles.";
const scrivi = async (file, dati) => {
  const destinazione = path.join(radice, file);
  await mkdir(path.dirname(destinazione), { recursive: true });
  await writeFile(destinazione, typeof dati === "string" ? dati : `${JSON.stringify(dati, null, 2)}\n`);
};

const esito = await build({
  absWorkingDir: radice, entryPoints: ["src/server.mjs"], outfile: "server/cinema.mjs", bundle: true, platform: "node", target: "node22",
  format: "esm", minifySyntax: true, legalComments: "none", metafile: true, define: { __VERSIONE__: JSON.stringify(version) },
  banner: { js: 'import { createRequire as __cr } from "node:module"; const require = __cr(import.meta.url);' },
});
const pacchetti = new Set(Object.keys(esito.metafile.outputs["server/cinema.mjs"].inputs)
  .map((file) => file.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//)?.[1]).filter(Boolean));
const licenze = [];
for (const cartella of [...pacchetti].sort()) {
  const dati = JSON.parse(await readFile(path.join(radice, cartella, "package.json"), "utf8"));
  const file = (await readdir(path.join(radice, cartella))).find((nome) => /^licen[cs]e/i.test(nome));
  if (!file) throw new Error(`Licenza mancante: ${dati.name}`);
  licenze.push(`${dati.name} ${dati.version} (${dati.license})\n\n${(await readFile(path.join(radice, cartella, file), "utf8")).trim()}`);
}
await scrivi("server/LICENZE-LIBRERIE.txt", `${licenze.join(`\n\n${"-".repeat(72)}\n\n`)}\n`);

const nomi = (await readdir(path.join(radice, "skills"), { withFileTypes: true })).filter((v) => v.isDirectory()).map((v) => v.name).sort();
const singole = [];
for (const nome of nomi) {
  const testo = await readFile(path.join(radice, "skills", nome, "SKILL.md"), "utf8");
  const { name, description } = parse(testo.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "");
  if (name !== nome || !description) throw new Error(`Intestazione non valida: ${nome}`);
  await scrivi(`skills/${nome}/.claude-plugin/plugin.json`, { name, description, version, author: autore, skills: ["./"], homepage: PIATTAFORMA, repository: REPO });
  singole.push({ name, description, source: `./skills/${nome}`, version, author: autore });
}
const server = (variabile) => ({ "cinema-avsof-locale": { command: "node", args: [`\${${variabile}}/server/cinema.mjs`] } });
const completo = { name: "cinema-avsof", version, description: riassunto, author: autore, homepage: PIATTAFORMA, repository: REPO,
  keywords: ["video", "storyboard", "scaletta", "sottotitoli", "srt", "reel", "mcp"] };
await scrivi(".claude-plugin/plugin.json", { ...completo, skills: "./skills/", mcpServers: server("CLAUDE_PLUGIN_ROOT") });
await scrivi(".claude-plugin/marketplace.json", { name: "cinema-avsof", owner: { name: autore.name }, metadata: { description: riassunto },
  plugins: [{ name: "cinema-avsof", description: riassunto, source: "./", version, author: autore }, ...singole] });

// Codex legge il plugin da una sottocartella: ne prepariamo una copia completa.
const codex = "plugins/cinema-avsof";
await rm(path.join(radice, codex), { recursive: true, force: true });
for (const nome of nomi) await scrivi(`${codex}/skills/${nome}/SKILL.md`, await readFile(path.join(radice, "skills", nome, "SKILL.md"), "utf8"));
for (const file of ["server/cinema.mjs", "server/LICENZE-LIBRERIE.txt", "openapi.json"]) await scrivi(`${codex}/${file}`, await readFile(path.join(radice, file), "utf8"));
await mkdir(path.join(radice, codex, "assets"), { recursive: true });
await writeFile(path.join(radice, codex, "assets/avsof.png"), await readFile(path.join(radice, "assets/avsof.png")));
await scrivi(`${codex}/.mcp.json`, { mcpServers: { "cinema-avsof-locale": { type: "stdio", command: "node", args: ["${PLUGIN_ROOT}/server/cinema.mjs"], cwd: "${PLUGIN_ROOT}" } } });
await scrivi(`${codex}/.codex-plugin/plugin.json`, { ...completo, skills: "./skills/", mcpServers: "./.mcp.json", interface: {
  displayName: "Cinema · AVSOF Bisco", shortDescription: "Dall’idea al video, scena per scena", longDescription: riassunto,
  developerName: "Avsof di Enrico Bisco", category: "Creativity", capabilities: ["Scaletta", "Sottotitoli", "Controllo API"], websiteURL: PIATTAFORMA,
  defaultPrompt: ["Prepara la scaletta di un video di 15 secondi.", "Crea i sottotitoli da queste battute.", "Controlla questa richiesta per le API di Cinema."],
  composerIcon: "./assets/avsof.png", logo: "./assets/avsof.png" } });
await scrivi(".agents/plugins/marketplace.json", { name: "cinema-avsof", interface: { displayName: "Cinema · AVSOF Bisco Enrico" }, plugins: [
  { name: "cinema-avsof", source: { source: "local", path: `./${codex}` }, policy: { installation: "AVAILABLE", authentication: "ON_INSTALL" }, category: "Creativity" }] });
console.log(`Versione ${version}: ${nomi.length} skill, ${pacchetti.size} librerie incluse.`);
