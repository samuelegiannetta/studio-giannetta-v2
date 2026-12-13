# Studio Giannetta, v2 (la casa da dentro)

Sito con una casa 3D procedurale (three.js, nessun file di modello). Lo scroll porta la camera dall'alto, dentro la porta, attraverso le stanze (ingresso, soggiorno, cucina, studio, bagno) e fuori sul giardino. In "Una casa, tutte le pratiche" il tetto si apre e si ruota la casa trascinando.

```
npm install
npm run dev      # http://127.0.0.1:5174
npm run build    # dist/, pronto da servire con qualsiasi server statico
```

- Casa, materiali e arredi: `src/house.js`, `src/furniture.js`, `src/materials.js`, `src/textures.js`
- Percorso di camera (7 tappe, p da 0 a 1): `src/path.js`
- Scena nella pagina: `src/stage.js`
- Pagina di revisione (solo sviluppo): `/inspect.html?p=0.5`; con `&save=hero` salva lo scatto in `public/img`
- Foto dei cantieri: `public/img/lavori` (copiate dal v1)

**Dove finisce il modulo contatti:** il pulsante apre il programma di posta del visitatore con un messaggio già scritto per info@studiogiannetta.com. Il sito non salva nulla.

Pubblicazione esclusa, come concordato: tutto resta in locale.
