# Cinema for Claude and Codex

**AVSOF · Bisco Enrico** · 7 skills, 3 local MCP tools and the API contract · version 2.0.0 · [Italiano](#italiano)

**You have 15 seconds: do the scenes fit, can people read the text, does the voice-over make it to the end?** This package takes you from idea to storyboard, checks the timing and prepares the subtitles. It runs on your computer, with no Cinema account.

## Try it

In Claude Code, the full package:

```text
/plugin marketplace add enrybisco/cinema-avsof-skills
/plugin install cinema-avsof@cinema-avsof
```

In Codex:

```sh
codex plugin marketplace add enrybisco/cinema-avsof-skills
codex plugin add cinema-avsof@cinema-avsof
```

A single skill, with Node.js:

```sh
npx skills add enrybisco/cinema-avsof-skills --skill cinema-storyboard -a claude-code
```

For Codex, replace `claude-code` with `codex`. Pick one method only. A single skill contains the instructions; the full package adds the tools. The tools need Node.js 22 or later.

Then ask, for example: "Build the storyboard for a 15-second Reel for a pottery workshop and check the timing."

## Choose the job

| What you want to do | Skill |
|---|---|
| [Define the concept](skills/cinema-concept/SKILL.md) | `cinema-concept` |
| [Split the video into scenes](skills/cinema-storyboard/SKILL.md) | `cinema-storyboard` |
| [Describe a shot](skills/cinema-shot/SKILL.md) | `cinema-shot` |
| [Adapt the format](skills/cinema-formats/SKILL.md) | `cinema-formats` |
| [Write on-screen text and subtitles](skills/cinema-captions/SKILL.md) | `cinema-captions` |
| [Review before publishing](skills/cinema-review/SKILL.md) | `cinema-review` |
| [Prepare API requests](skills/cinema-api/SKILL.md) | `cinema-api` |

Each skill has English instructions first and Italian below.

## Local MCP tools

| Tool | What it does | Example |
|---|---|---|
| `cinema_storyboard` | Works out when each scene starts and ends. Checks length, text and voice-over | [storyboard.json](examples/storyboard.json) |
| `cinema_subtitles` | Creates an SRT file and flags cues that are hard to read | [subtitles.json](examples/subtitles.json) |
| `cinema_request` | Compares a request with the API contract | [scene.json](examples/scene.json) |

The server only works on the data you pass to it. It does not connect to the internet, ask for keys, save files or create videos. Reading and speaking speeds are estimates you can change. Your assistant handles the conversation according to its own settings.

## Cinema AVSOF API and MCP

[openapi.json](openapi.json) describes five functions: projects, credits, quote, scene creation and status. You can import it into your own tools and check requests with `cinema_request`. An Italian copy is in [openapi.it.json](openapi.it.json).

**Status on 26 December 2026:** the contract is public, but the service is not open to the public yet and `/mcp` does not respond. To receive a key when it opens, write to [info@avsof.com](mailto:info@avsof.com). Creating videos uses credits and always requires an approved quote.

Once the service is open, you will connect it like this:

```sh
claude mcp add --transport http cinema https://cinema.avsof.com/mcp --header "Authorization: Bearer $CINEMA_KEY"
```

## For developers

```sh
npm ci
npm run build
npm test
```

`npm run build` generates the manifests and the server in `server/` and `plugins/`. Licences of the bundled libraries are in [THIRD-PARTY-LICENSES.txt](server/THIRD-PARTY-LICENSES.txt). Skills, tools and texts: © AVSOF di Enrico Bisco.

**Upgrading from 1.0.0:** skills, tools and fields now have English names. Reinstall the package.

---

## Italiano

**Hai 15 secondi: le scene ci stanno, i testi si leggono, la voce arriva in fondo?** Questo pacchetto ti accompagna dall'idea alla scaletta, controlla i tempi e prepara i sottotitoli. Funziona sul tuo computer, senza account Cinema.

**Installazione.** Usa i comandi in [Try it](#try-it): scegli un solo metodo. La singola skill contiene le istruzioni, il pacchetto completo aggiunge gli strumenti, che richiedono Node.js 22 o successivo. Poi chiedi, ad esempio: «Prepara la scaletta di un Reel di 15 secondi per un laboratorio di ceramica e controlla i tempi».

| Che cosa vuoi fare | Skill |
|---|---|
| Definire l'idea | `cinema-concept` |
| Dividere il video in scene | `cinema-storyboard` |
| Descrivere una scena | `cinema-shot` |
| Adattare il formato | `cinema-formats` |
| Scrivere testi e sottotitoli | `cinema-captions` |
| Controllare prima di pubblicare | `cinema-review` |
| Preparare le richieste API | `cinema-api` |

Ogni skill ha le istruzioni in inglese e, sotto, in italiano.

**Strumenti.** `cinema_storyboard` controlla i tempi delle scene, `cinema_subtitles` crea il file SRT, `cinema_request` confronta una richiesta con il contratto delle API. Lavorano soltanto sui dati che gli passi: non si collegano a internet, non chiedono chiavi, non salvano file e non creano video.

**API e MCP.** Il contratto in italiano è in [openapi.it.json](openapi.it.json). Al 26 dicembre 2026 il servizio non è ancora aperto al pubblico: per ricevere una chiave quando lo sarà scrivi a [info@avsof.com](mailto:info@avsof.com). La creazione di video usa crediti e richiede sempre un preventivo approvato.

**Aggiornamento dalla 1.0.0.** Skill, strumenti e campi hanno ora nomi inglesi: reinstalla il pacchetto.

[Cinema AVSOF](https://cinema.avsof.com/) · [AVSOF](https://avsof.com/) · [FatturaFluida for Claude and Codex](https://github.com/enrybisco/fatturafluida-skills)
