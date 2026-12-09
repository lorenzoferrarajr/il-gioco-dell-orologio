# Il gioco dell'orologio

Giochi interattivi per insegnare a un bambino o una bambina di 6 anni a leggere l'orologio analogico.
Pensato per **iPad** (touch), in HTML + JavaScript senza build, pubblicato su GitHub Pages.

**Gioca:** https://lorenzoferrarajr.github.io/il-gioco-dell-orologio/
(su iPad: Safari → Condividi → *Aggiungi alla schermata Home* per averlo a tutto schermo e offline).

## Scelte di progetto

- Il bambino o la bambina **sta imparando a leggere**: ogni consegna è detta a voce dalla mascotte **Tic il gufo**,
  e il fumetto è in STAMPATELLO MAIUSCOLO, con frasi brevi.
- Voce: clip **registrate con Amazon Polly** (engine *generative*), due voci a scelta: **Beatrice** e **Lorenzo**.
  Se una frase non ha la clip, Tic la dice con la sintesi vocale del dispositivo. Su iPad l'audio si sblocca con il pulsante *GIOCA* iniziale.
- **Chi gioca?** Al primo avvio (e dal pulsante in fondo al menu) si sceglie bimbo o bimba e la voce di Tic.
  Bimbo/bimba cambia le lodi: "Bravo!", "Sei bravissimo!" oppure "Brava!", "Sei bravissima!".
- Colori fissi: lancetta **corta e rossa = ore** (con i numeri delle ore in rosso), lancetta **lunga e blu = minuti**
  (con l'anello dei minuti in blu).
- Le lancette sono **collegate** come in un orologio vero: girando i minuti avanza anche la lancetta delle ore.

## Percorso didattico

1. Ore intere → 2. mezz'ore → 3. quarti → 4. cinque minuti → 5. minuto esatto.

## Giochi

| Gioco | Stato |
|---|---|
| Esplora: muovi le lancette, Tic dice l'ora | ✅ |
| Che ore sono? (scegli la risposta giusta) | ✅ |
| Muovi le lancette (metti l'ora che dice Tic) | ✅ |
| La giornata di Tic: Tic racconta cosa fa e a che ora, si sceglie l'orologio giusto | ✅ |
| Giorno e notte: orologio e linea del giorno collegati, con sole, luna e le tappe della giornata | ✅ |
| Memory: coppie orologio ↔ ora scritta (Tic legge le scritte) | ✅ |
| Album degli adesivi: uno nuovo ogni 3 stelle guadagnate | ✅ |

**Giorno e notte.** Sotto l'orologio c'è la linea del giorno, da mezzanotte a mezzanotte: girando le lancette
il cursore scorre (un giro della lancetta corta = 12 ore), e trascinando il dito sulla linea girano le lancette.
Il sole sta in cielo tra alba e tramonto, calcolati per la data di oggi in Italia (con l'ora legale); di notte c'è la luna.
Sulla linea (con gli orari scritti a 12 ore, come sull'orologio) ci sono le tappe: colazione 7:00, entrata a scuola 8:20,
pranzo a mensa 12:30, uscita 16:20, cena 19:00, favola 20:30 (in `js/core/dayline.js`); toccandone una le lancette girano fino a quell'ora.
Con *Gioca* Tic chiede l'ora di ogni tappa: se le lancette sono giuste ma di 12 ore sbagliate, lo dice.

I giochi a quiz hanno 4 livelli (ore, mezz'ore, quarti, 5 minuti) e turni da 5 domande.
Stella dorata = giusta al primo colpo. Alla fine da 1 a 3 stelle (almeno una sempre), salvate per livello.
Gli errori non sono puniti: Tic dà un suggerimento su quale lancetta guardare; in "Muovi le lancette",
al secondo errore compaiono le lancette trasparenti da seguire. Le frasi di lode sono al maschile o al femminile secondo chi gioca.

## Avvio in locale

```sh
python3 tools/serve.py   # oppure: npm start  (porta diversa: python3 tools/serve.py 8123)
```

Apri http://localhost:8000. Serve un server: i moduli ES non funzionano aprendo il file con `file://`.
Il server di sviluppo disattiva la cache, così l'iPad vede subito le modifiche; all'avvio stampa anche l'indirizzo da usare sull'iPad.

**Prova sull'iPad:** con il PC e l'iPad sulla stessa rete Wi-Fi, apri in Safari `http://<IP-del-PC>:8000`.
Se non senti i suoni, controlla che l'iPad non sia in modalità silenziosa (la voce funziona comunque).
Per il "tutto schermo": Condividi → *Aggiungi alla schermata Home*.

## Test

```sh
node --test tests/   # oppure: npm test
```

Coprono la logica pura: angoli delle lancette, aggancio e frasi italiane ("le quattro meno un quarto", "è l'una e mezza", …).

## Voci (Amazon Polly)

Tutte le frasi di Tic stanno in `js/core/lines.js`. Ogni testo viene diviso in frasi (`js/core/clips.js`) e ogni frase
ha una clip MP3 per voce in `assets/voci/<voce>/<id>.mp3`; `assets/voci/frasi.json` elenca le frasi registrate.
Gli orari sono frasi intere ("Sono le tre e ventisette"), così la voce suona naturale.

Dopo aver aggiunto o cambiato una frase:

```sh
node tools/genera-voci.mjs --prova     # quante clip mancano, senza chiamare Polly
node tools/genera-voci.mjs             # genera solo quelle che mancano (profilo AWS: polly-voice-generation)
node tools/genera-voci.mjs --pulisci   # e cancella quelle non più usate
```

Un test controlla che ogni frase possibile abbia la sua clip, e che i giochi non scrivano frasi fuori da `lines.js`.

## Struttura

```
index.html, manifest.webmanifest, css/main.css
js/main.js            router (hash) e avvio
js/core/time.js       logica del tempo (pura, testata)
js/core/speech-it.js  orario → frase italiana (pura, testata)
js/core/clock.js      orologio SVG riutilizzabile, lancette trascinabili
js/core/questions.js  livelli, domande, risposte sbagliate plausibili, suggerimenti (pura, testata)
js/core/game-kit.js   pezzi comuni dei quiz: scelta livello, stelline, risultati
js/core/feedback.js   coriandoli e frasi di lode
js/core/day.js        attività della giornata e frasi "alle sette di sera" (pura, testata)
js/core/dayline.js    linea del giorno: tappe, alba e tramonto, "sono le sette di sera" (pura, testata)
js/core/stickers.js   adesivi e salvadanaio delle stelle
js/core/mascot.js     Tic il gufo: fumetto + voce + animazioni
js/core/lines.js      tutte le frasi di Tic, lodi al maschile/femminile
js/core/clips.js      frase → clip audio
js/core/voice.js      riproduzione delle clip (ripiego: sintesi vocale)
js/core/sfx.js        effetti sonori (Web Audio)
js/core/store.js      salvataggio in localStorage
js/core/update.js     aggiornamento automatico (ricarica in un momento tranquillo)
js/games/*.js         una schermata per gioco
assets/voci/          clip MP3 delle voci Beatrice e Lorenzo
tools/serve.py        server di sviluppo senza cache
tools/genera-voci.mjs genera le clip con Amazon Polly
tools/versione.mjs    aggiorna l'impronta VERSION in sw.js
```

## Pannello genitori

Tenendo premuto l'ingranaggio ⚙️ in alto a destra per 1,5 secondi (un tocco veloce non basta) si apre il pannello:
scelta della voce (Beatrice o Lorenzo), di bimbo o bimba e della velocità, effetti sonori on/off, tabella delle stelle per gioco e livello, azzeramento dei progressi.

## Offline e aggiornamenti

Su https (GitHub Pages) un service worker mette in cache tutto il gioco: dopo la prima apertura funziona anche senza rete.
Le clip della voce scelta (circa 15 MB) si scaricano in sottofondo dopo l'avvio, in una cache a parte che resta tra una versione e l'altra;
cambiando voce si scaricano quelle dell'altra.

**Aggiornamento automatico.** In `sw.js` c'è `VERSION`, un'impronta di tutti i file del gioco. Dopo aver cambiato un file:

```sh
node tools/versione.mjs   # aggiorna VERSION (npm test segnala se manca)
```

Quando l'app torna in primo piano (e ogni 30 minuti) controlla se `sw.js` è cambiato; se sì scarica la nuova versione intera
in sottofondo e la pagina si ricarica da sola in un momento tranquillo: subito se l'app è in background o si è sul menu,
altrimenti al ritorno al menu, per non interrompere una partita. Dopo il ricaricamento sopra *GIOCA* compare "✨ Novità!".

In locale il service worker non viene registrato, per non avere problemi di cache durante lo sviluppo;
per provarlo aprire `http://localhost:8000/?sw`.
Se si aggiunge un file in `js/`, `css/` o `assets/` va aggiunto anche ad `ASSETS` in `sw.js`: `npm test` lo segnala.

## Pubblicazione

GitHub → Settings → Pages → *Deploy from a branch* → `main` / root.
Tutti i percorsi sono relativi, quindi il sito funziona anche sotto `/il-gioco-dell-orologio/`.
