import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { richiesta, scaletta, sottotitoli } from "./strumenti.mjs";

const esempio = async (nome) => JSON.parse(await readFile(new URL(`../esempi/${nome}.json`, import.meta.url), "utf8"));

test("la scaletta calcola i tempi e segnala ciò che non ci sta", async () => {
  const dati = await esempio("scaletta");
  const esito = scaletta(dati);
  assert.deepEqual([esito.totaleSecondi, esito.differenzaSecondi, esito.verifiche], [15, 0, []]);
  assert.deepEqual(esito.scene.map((s) => [s.inizio, s.fine]), [[0, 3], [3, 8], [8, 12], [12, 15]]);
  dati.scene[0].testo = "x".repeat(100);
  dati.scene[1].secondi = 2;
  assert.equal(scaletta(dati).verifiche.length, 3);
  assert.throws(() => scaletta({ ...dati, scene: [] }));
});

test("i sottotitoli sono in formato SRT", async () => {
  const dati = await esempio("sottotitoli");
  const esito = sottotitoli(dati);
  assert.match(esito.srt, /^1\n00:00:03,000 --> 00:00:05,500\nOgni pezzo parte da qui,\n\n2\n/);
  assert.deepEqual(esito.verifiche, []);
  assert.match(sottotitoli({ battute: [{ inizio: 3599.9996, fine: 3602, testo: "Ciao" }] }).srt, /01:00:00,000 --> 01:00:02,000/);
  assert.throws(() => sottotitoli({ battute: [{ inizio: 2, fine: 1, testo: "No" }] }), /fine/);
  assert.match(sottotitoli({ battute: [{ inizio: 0, fine: 2, testo: "Sì" }, { inizio: 1, fine: 3, testo: "No" }] }).verifiche[0], /precedente/);
});

test("la richiesta segue il contratto pubblico", async () => {
  const scena = await esempio("scena");
  assert.deepEqual(richiesta({ scena }), { valida: true, verifiche: [] });
  const errata = structuredClone(scena);
  errata.brief.durationSeconds = 7; errata.brief.sceneCount = 2; errata.sceneIndex = 2; errata.extra = 1; delete errata.projectId; errata.brief.aspectRatio = "4:5";
  const { valida, verifiche } = richiesta({ scena: errata });
  assert.equal(valida, false);
  for (const atteso of [/Manca projectId/, /extra non è previsto/, /9:16, 16:9, 1:1/, /secondi interi/, /sceneIndex/]) assert.ok(verifiche.some((v) => atteso.test(v)), String(atteso));
});

for (const file of ["server/cinema.mjs", "plugins/cinema-avsof/server/cinema.mjs"]) test(`il server ${file} risponde a un client MCP`, async () => {
  const client = new Client({ name: "prova", version: "1.0.0" });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [new URL(`../${file}`, import.meta.url).pathname.replace(/^\/([A-Z]:)/i, "$1")] }));
  try {
    assert.deepEqual((await client.listTools()).tools.map((t) => t.name), ["cinema_scaletta", "cinema_sottotitoli", "cinema_richiesta"]);
    const buona = await client.callTool({ name: "cinema_richiesta", arguments: { scena: await esempio("scena") } });
    assert.equal(buona.structuredContent.valida, true);
    const errore = await client.callTool({ name: "cinema_sottotitoli", arguments: { battute: [{ inizio: 2, fine: 1, testo: "No" }] } });
    assert.equal(errore.isError, true);
  } finally { await client.close(); }
});
