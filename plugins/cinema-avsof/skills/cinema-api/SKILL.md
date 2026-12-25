---
name: cinema-api
description: "Prepara e controlla le richieste per le API e il collegamento MCP di Cinema AVSOF: progetti, crediti, preventivo, creazione della scena e stato. Cinema AVSOF video API and remote MCP integration."
---

# Usa le API di Cinema

**Cinema · AVSOF Bisco Enrico**

Il contratto è in [openapi.json](https://github.com/enrybisco/cinema-avsof-skills/blob/main/openapi.json). Per usare il servizio serve una chiave rilasciata da AVSOF. Prima di preparare un collegamento verifica che `https://cinema.avsof.com/openapi.json` risponda. Se risponde 404, il servizio non è ancora attivo: fermati alla preparazione e alla verifica dei dati.

1. Compila la richiesta partendo da [scena.json](https://github.com/enrybisco/cinema-avsof-skills/blob/main/esempi/scena.json).
2. Controllala con `cinema_richiesta`, se è installato. Lo strumento lavora sul computer e non invia nulla.
3. Leggi progetti e crediti disponibili.
4. Chiedi il preventivo. Mostra alla persona i crediti in `customerCredits` e attendi un sì esplicito.
5. Crea la scena con gli stessi dati, il `quoteDigest` approvato e un codice nuovo in `Idempotency-Key`.
6. Se la risposta si interrompe, ripeti con lo stesso codice: eviti un doppione.
7. Leggi lo stato fino a `READY` o `FAILED`, con pause crescenti.

## Regole

- Non usare crediti senza approvazione. Un preventivo approvato vale soltanto per quella scena.
- Le conferme in `rights` spettano a chi usa il video. Non impostarle a `true` per conto suo.
- Tieni la chiave in una variabile d'ambiente sul server. Non chiederla in chat e non scriverla nel codice.
- Mostra il codice di errore ricevuto. Non dichiarare pronto un video che non è `READY`.
