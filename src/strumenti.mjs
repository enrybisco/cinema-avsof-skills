import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { z } from "zod";

/** Velocità prudenti per un video breve. Chi usa lo strumento può cambiarle. */
const LETTURA = 15; // caratteri al secondo
const PARLATO = 2.5; // parole al secondo
const RIGA = 42; // caratteri per riga di sottotitolo

const secondi = z.number().positive().max(600);
const arrotonda = (n) => Math.round(n * 1000) / 1000;
const parole = (testo) => testo.trim().split(/\s+/u).filter(Boolean).length;

export const ScalettaSchema = {
  durataSecondi: secondi.describe("Durata totale del video."),
  caratteriAlSecondo: z.number().min(5).max(30).default(LETTURA).describe("Velocità di lettura dei testi sullo schermo."),
  paroleAlSecondo: z.number().min(1).max(5).default(PARLATO).describe("Velocità della voce."),
  scene: z.array(z.object({
    titolo: z.string().min(1).max(160),
    secondi,
    testo: z.string().max(600).default("").describe("Testo che compare sullo schermo."),
    voce: z.string().max(2000).default("").describe("Parole pronunciate."),
  }).strict()).min(1).max(60),
};

/** Mette le scene sulla linea del tempo e controlla che testi e voce ci stiano. */
export function scaletta(dati) {
  const { durataSecondi, caratteriAlSecondo, paroleAlSecondo, scene } = z.object(ScalettaSchema).strict().parse(dati);
  const verifiche = [];
  let inizio = 0;
  const righe = scene.map((scena, indice) => {
    const fine = arrotonda(inizio + scena.secondi);
    const lettura = arrotonda([...scena.testo.trim()].length / caratteriAlSecondo);
    const parlato = arrotonda(parole(scena.voce) / paroleAlSecondo);
    if (lettura > scena.secondi) verifiche.push(`Scena ${indice + 1}: servono circa ${lettura} s per leggere il testo, ne hai ${scena.secondi}.`);
    if (parlato > scena.secondi) verifiche.push(`Scena ${indice + 1}: servono circa ${parlato} s per dire la voce, ne hai ${scena.secondi}.`);
    const riga = { scena: indice + 1, titolo: scena.titolo, inizio, fine, letturaSecondi: lettura, parlatoSecondi: parlato };
    inizio = fine;
    return riga;
  });
  const differenza = arrotonda(inizio - durataSecondi);
  if (differenza) verifiche.unshift(`Le scene durano ${inizio} s: ${Math.abs(differenza)} s in ${differenza > 0 ? "più" : "meno"} rispetto ai ${durataSecondi} s previsti.`);
  return { totaleSecondi: inizio, differenzaSecondi: differenza, scene: righe, verifiche };
}

export const SottotitoliSchema = {
  caratteriPerRiga: z.number().int().min(20).max(60).default(RIGA),
  caratteriAlSecondo: z.number().min(5).max(30).default(LETTURA),
  battute: z.array(z.object({
    inizio: z.number().min(0).max(36000).describe("Secondi dall'inizio del video."),
    fine: z.number().positive().max(36000),
    testo: z.string().trim().min(1).max(600),
  }).strict()).min(1).max(1000),
};

function tempo(valore) {
  const ms = Math.round(valore * 1000);
  const parte = (n, cifre = 2) => String(n).padStart(cifre, "0");
  return `${parte(Math.floor(ms / 3_600_000))}:${parte(Math.floor(ms / 60_000) % 60)}:${parte(Math.floor(ms / 1000) % 60)},${parte(ms % 1000, 3)}`;
}
function vaiACapo(testo, massimo) {
  const righe = [""];
  for (const parola of testo.split(/\s+/u)) {
    const ultima = righe.at(-1);
    if (ultima && [...ultima, ...parola].length + 1 > massimo) righe.push(parola);
    else righe[righe.length - 1] = ultima ? `${ultima} ${parola}` : parola;
  }
  return righe;
}

/** Restituisce un file SRT e segnala righe lunghe, sovrapposizioni e battute troppo veloci. */
export function sottotitoli(dati) {
  const { caratteriPerRiga, caratteriAlSecondo, battute } = z.object(SottotitoliSchema).strict().parse(dati);
  const verifiche = [];
  const blocchi = battute.map(({ inizio, fine, testo }, indice) => {
    const numero = indice + 1;
    if (fine <= inizio) throw new Error(`Battuta ${numero}: la fine deve venire dopo l'inizio.`);
    if (indice && inizio < battute[indice - 1].fine) verifiche.push(`Battuta ${numero}: inizia prima che finisca la precedente.`);
    const righe = vaiACapo(testo, caratteriPerRiga);
    if (righe.length > 2) verifiche.push(`Battuta ${numero}: occupa ${righe.length} righe, dividila in due.`);
    if (righe.some((riga) => [...riga].length > caratteriPerRiga)) verifiche.push(`Battuta ${numero}: una parola supera la larghezza della riga.`);
    const velocita = arrotonda([...testo].length / (fine - inizio));
    if (velocita > caratteriAlSecondo) verifiche.push(`Battuta ${numero}: ${velocita} caratteri al secondo, difficile da leggere.`);
    return `${numero}\n${tempo(inizio)} --> ${tempo(fine)}\n${righe.join("\n")}`;
  });
  return { srt: `${blocchi.join("\n\n")}\n`, verifiche };
}

const contratto = JSON.parse(readFileSync(new URL("../openapi.json", import.meta.url), "utf8"));
const schemaScena = contratto.paths["/api/v1/generations/quote"].post.requestBody.content["application/json"].schema;
const ajv = addFormats(new Ajv2020({ allErrors: true, strict: false }));
const valida = ajv.compile(schemaScena);

export const RichiestaSchema = {
  scena: z.record(z.string(), z.unknown()).describe("Richiesta della scena, come nel file esempi/scena.json."),
};

/** Confronta una richiesta con il contratto pubblico delle API. Non invia nulla. */
export function richiesta(dati) {
  const { scena } = z.object(RichiestaSchema).strict().parse(dati);
  const verifiche = [];
  if (!valida(scena)) for (const errore of valida.errors) {
    const campo = errore.instancePath.slice(1).replaceAll("/", ".") || "richiesta";
    const nome = errore.params.missingProperty ?? errore.params.additionalProperty;
    const ammessi = errore.params.allowedValues?.join(", ");
    verifiche.push(errore.keyword === "required" ? `Manca ${campo === "richiesta" ? "" : `${campo}.`}${nome}.`
      : errore.keyword === "additionalProperties" ? `Il campo ${nome} non è previsto in ${campo}.`
        : `${campo}: valore non ammesso${ammessi ? `. Scegli tra ${ammessi}` : ` (${errore.message})`}.`);
  }
  const { durationSeconds, sceneCount } = scena.brief ?? {};
  if (Number.isInteger(durationSeconds) && Number.isInteger(sceneCount) && sceneCount > 0) {
    if (durationSeconds % sceneCount) verifiche.push(`${durationSeconds} s divisi per ${sceneCount} scene non danno secondi interi.`);
    if (Number.isInteger(scena.sceneIndex) && scena.sceneIndex >= sceneCount) verifiche.push(`sceneIndex deve essere minore di ${sceneCount}: la prima scena è 0.`);
  }
  return { valida: verifiche.length === 0, verifiche };
}

export const STRUMENTI = [
  { nome: "cinema_scaletta", titolo: "Controlla la scaletta", schema: ScalettaSchema, esegui: scaletta,
    descrizione: "Calcola inizio e fine di ogni scena e verifica durata totale, testi sullo schermo e voce. Check a video shot list and timing." },
  { nome: "cinema_sottotitoli", titolo: "Crea i sottotitoli", schema: SottotitoliSchema, esegui: sottotitoli,
    descrizione: "Trasforma le battute in un file SRT e segnala quelle troppo lunghe o veloci. Create SRT subtitles." },
  { nome: "cinema_richiesta", titolo: "Controlla la richiesta API", schema: RichiestaSchema, esegui: richiesta,
    descrizione: "Verifica i dati di una scena rispetto alle API di Cinema AVSOF. Non invia dati e non usa crediti. Validate an API request offline." },
];
