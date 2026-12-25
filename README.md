# Cinema per Claude e Codex

**AVSOF · Bisco Enrico** · 7 skill, 3 strumenti MCP locali e il contratto delle API · versione 1.0.0

**Hai 15 secondi: le scene ci stanno, i testi si leggono, la voce arriva in fondo?** Questo pacchetto ti accompagna dall'idea alla scaletta, controlla i tempi e prepara i sottotitoli. Funziona sul tuo computer, senza account Cinema.

*Plan short videos with Claude Code or Codex: concept, storyboard, shot list, timing checks, SRT subtitles and a pre-publication review.*

## Prova subito

In Claude Code, il pacchetto completo:

```text
/plugin marketplace add enrybisco/cinema-avsof-skills
/plugin install cinema-avsof@cinema-avsof
```

In Codex:

```sh
codex plugin marketplace add enrybisco/cinema-avsof-skills
codex plugin add cinema-avsof@cinema-avsof
```

Una sola skill, con Node.js:

```sh
npx skills add enrybisco/cinema-avsof-skills --skill cinema-scaletta -a claude-code
```

Per Codex sostituisci `claude-code` con `codex`. Scegli un solo metodo. La singola skill contiene le istruzioni, il pacchetto completo aggiunge gli strumenti. Per gli strumenti serve Node.js 22 o successivo.

Poi chiedi, ad esempio: «Prepara la scaletta di un Reel di 15 secondi per un laboratorio di ceramica e controlla i tempi».

## Scegli il lavoro

| Che cosa vuoi fare | Skill | English |
|---|---|---|
| [Definire l'idea](skills/cinema-idea/SKILL.md) | `cinema-idea` | Video concept and brief |
| [Dividere il video in scene](skills/cinema-scaletta/SKILL.md) | `cinema-scaletta` | Storyboard and shot list |
| [Descrivere una scena](skills/cinema-scena/SKILL.md) | `cinema-scena` | Single shot description |
| [Adattare il formato](skills/cinema-formati/SKILL.md) | `cinema-formati` | Aspect ratios for social |
| [Scrivere testi e sottotitoli](skills/cinema-testi/SKILL.md) | `cinema-testi` | On-screen copy and SRT |
| [Controllare prima di pubblicare](skills/cinema-controllo/SKILL.md) | `cinema-controllo` | Video review checklist |
| [Preparare le richieste API](skills/cinema-api/SKILL.md) | `cinema-api` | Cinema AVSOF API and MCP |

## Strumenti MCP locali

| Strumento | Che cosa fa | Esempio |
|---|---|---|
| `cinema_scaletta` | Calcola inizio e fine delle scene. Verifica durata, testi e voce | [scaletta.json](esempi/scaletta.json) |
| `cinema_sottotitoli` | Crea un file SRT e segnala le battute difficili da leggere | [sottotitoli.json](esempi/sottotitoli.json) |
| `cinema_richiesta` | Confronta una richiesta con il contratto delle API | [scena.json](esempi/scena.json) |

Il server lavora soltanto sui dati che gli passi. Non si collega a internet, non chiede chiavi, non salva file e non crea video. Le velocità di lettura e voce sono stime che puoi cambiare. Il tuo assistente tratta la conversazione secondo le proprie impostazioni.

## API e MCP di Cinema AVSOF

[openapi.json](openapi.json) descrive cinque funzioni: progetti, crediti, preventivo, creazione di una scena e stato. Puoi importarlo nei tuoi strumenti e verificare le richieste con `cinema_richiesta`.

**Stato al 25 dicembre 2026:** il contratto è pubblico, ma il servizio non risponde ancora agli indirizzi `/api/v1` e `/mcp`. Per ricevere una chiave quando sarà attivo scrivi a [info@avsof.com](mailto:info@avsof.com). La creazione di video usa crediti e richiede sempre un preventivo approvato.

Quando il servizio sarà attivo, il collegamento sarà:

```sh
claude mcp add --transport http cinema https://cinema.avsof.com/mcp --header "Authorization: Bearer $CINEMA_KEY"
```

## Per chi sviluppa

```sh
npm ci
npm run build
npm test
```

I manifesti e il server in `server/` e `plugins/` sono generati da `npm run build`. Le licenze delle librerie incluse sono in [LICENZE-LIBRERIE.txt](server/LICENZE-LIBRERIE.txt). Skill, strumenti e testi: © AVSOF di Enrico Bisco.

[Cinema AVSOF](https://cinema.avsof.com/) · [AVSOF](https://avsof.com/) · [FatturaFluida per Claude e Codex](https://github.com/enrybisco/fatturafluida-skills)
