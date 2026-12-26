---
name: cinema-api
description: "Prepare and check requests for the Cinema AVSOF API and MCP connection: projects, credits, quote, scene creation and status. Italiano: Prepara e controlla le richieste per le API e il collegamento MCP di Cinema AVSOF: progetti, crediti, preventivo, creazione della scena e stato."
---

# Use the Cinema API

**Cinema · AVSOF Bisco Enrico** · Reply in the user's language.

## English

The contract is in [openapi.json](https://github.com/enrybisco/cinema-avsof-skills/blob/main/openapi.json). The service needs a key issued by AVSOF. Before setting up a connection, check that `https://cinema.avsof.com/openapi.json` responds. If it returns 404, the service is not open yet: stop at preparing and checking the data.

1. Fill in the request starting from [scene.json](https://github.com/enrybisco/cinema-avsof-skills/blob/main/examples/scene.json).
2. Check it with `cinema_request`, if installed. The tool runs on your computer and sends nothing.
3. Read the projects and the credits available.
4. Ask for a quote. Show the person the credits in `customerCredits` and wait for an explicit yes.
5. Create the scene with the same data, the approved `quoteDigest` and a new code in `Idempotency-Key`.
6. If the response is interrupted, repeat with the same code to avoid a duplicate.
7. Read the status until it is `READY` or `FAILED`, with longer and longer pauses.

### Rules

- Do not use credits without approval. An approved quote is valid for that scene only.
- The confirmations in `rights` belong to the person using the video. Do not set them to `true` on their behalf.
- Keep the key in an environment variable on the server. Do not ask for it in chat or write it in the code.
- Show the error code you receive. Do not call a video ready unless it is `READY`.

## Italiano

### Usa le API di Cinema

Il contratto è in [openapi.json](https://github.com/enrybisco/cinema-avsof-skills/blob/main/openapi.json). Per usare il servizio serve una chiave rilasciata da AVSOF. Prima di preparare un collegamento verifica che `https://cinema.avsof.com/openapi.json` risponda. Se risponde 404, il servizio non è ancora attivo: fermati alla preparazione e alla verifica dei dati.

1. Compila la richiesta partendo da [scene.json](https://github.com/enrybisco/cinema-avsof-skills/blob/main/examples/scene.json).
2. Controllala con `cinema_request`, se è installato. Lo strumento lavora sul computer e non invia nulla.
3. Leggi progetti e crediti disponibili.
4. Chiedi il preventivo. Mostra alla persona i crediti in `customerCredits` e attendi un sì esplicito.
5. Crea la scena con gli stessi dati, il `quoteDigest` approvato e un codice nuovo in `Idempotency-Key`.
6. Se la risposta si interrompe, ripeti con lo stesso codice: eviti un doppione.
7. Leggi lo stato fino a `READY` o `FAILED`, con pause crescenti.

#### Regole

- Non usare crediti senza approvazione. Un preventivo approvato vale soltanto per quella scena.
- Le conferme in `rights` spettano a chi usa il video. Non impostarle a `true` per conto suo.
- Tieni la chiave in una variabile d'ambiente sul server. Non chiederla in chat e non scriverla nel codice.
- Mostra il codice di errore ricevuto. Non dichiarare pronto un video che non è `READY`.
