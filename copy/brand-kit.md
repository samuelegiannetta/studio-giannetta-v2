# Brand kit v2 — Studio Geometra Giannetta, «la casa da dentro»

Seconda versione del sito. Il v1 resta intatto in `../v1`. Stesso studio, stessi contatti, stessa palette carbone su gesso; cambia l'idea: una casa 3D realistica che si attraversa scorrendo. Nessuna pubblicazione (Fase 6 esclusa). Higgsfield (sola lettura, 10 crediti) non può generare: la casa è modellata in codice con three.js.

## 1. Brand name
Studio Geometra Giannetta (breve: Studio Giannetta). Gabriele Giannetta, geometra, Albo di Padova dal 2008, n. 4420.

## 2. Slogan
«Ti seguiamo dalla prima verifica alla consegna.»

## 3. Positioning
Studio tecnico di Padova con un unico referente per tutta la pratica: edilizia, catasto, APE, progetto, perizie, topografia. Qui il posizionamento è «conosciamo la tua casa stanza per stanza».

## 4. Target audience
Privati che vendono, comprano, sanano o ristrutturano; imprese; enti e Tribunali; condomìni.

## 5. Brand personality
Vicino, sereno, preciso, chiaro, affidabile, concreto, attento, domestico. Un tecnico che entra in casa tua e ti spiega le cose senza burocrazia.

## 6. Color palette
| Ruolo | Hex |
|---|---|
| Sfondo | `#F1F0EC` (bianco gesso) |
| Superficie | `#FBFAF8` |
| Testo e linee | `#1A1A18` (carbone) |
| Testo secondario | `#5B5B56` |
| Bordi | `#D3D1CA` |
| Accento (marcatori, quote, luce calda delle finestre) | `#D96D1F` |
| Logo, solo la riga | `#2F8F4E` |

Mai nero o bianco puro, niente marrone come colore di interfaccia. Dentro la scena 3D i materiali sono realistici (legno, intonaco, pietra), ma la luce resta calda-neutra e l'accento arancio compare solo come luce di lampade e marcatori.

## 7. Typography
Playfair Display (titoli 400/700) e Open Sans (testo 400/600/700).

## 8. Logo direction
Wordmark in HTML/SVG: «Studio Geometra» sopra, riga verde, «GIANNETTA» in grassetto.

## 9. Product / service description
APE da 130 € (in media 2 giorni lavorativi dal sopralluogo); pratiche edilizie e sanatorie; catasto e regolarità edilizia; progettazione e direzione lavori; perizie e CTU; topografia e CAD. Ogni servizio abita una stanza della casa.

## 10. Key benefits
Un solo referente; esperienza dal 2008; prezzi chiari; tempi dichiarati; preventivo senza impegno dopo il sopralluogo; Nord-Est, da Cortina a Trieste.

## 11. Visual mood
Casa moderna italiana, luce naturale del mattino che entra dalle finestre, pavimenti in rovere e microcemento, intonaco gesso, ombre morbide, profondità di campo leggera. Atmosfera: pulviscolo dorato nei raggi di sole. Camera lenta e continua, mai a scatti. Le foto reali dei cantieri stanno nella sezione Lavori come lastre incorniciate.

## 12. Website goal
Far chiamare, scrivere su WhatsApp o chiedere un preventivo: «Raccontaci il caso: ti rispondiamo entro 24 ore.»

## 13. Contact & links
Via Leonardo Eulero 2, 35143 Padova · 349 452 0171 (`tel:+393494520171`, `https://wa.me/393494520171`) · info@studiogiannetta.com · Recensioni: https://maps.app.goo.gl/ixjLrS8yDQGxY7By5 · nessun social. Il form usa `mailto:`.

## 14. Landing page sections
1. Il viaggio nella casa (hero + 6 tappe)
2. Chi siamo
3. Servizi (righe di un fascicolo, non card uguali)
4. Esplora la casa in 3D (trascinabile, marcatori, 3 luci: Mattino, Pomeriggio, Sera)
5. Cantieri e lavori (foto reali da `v1/Lavori`)
6. Come lavoriamo
7. Recensioni
8. CTA preventivo
9. Footer con contatti e privacy

## 15. The story — il percorso nella casa
Casa a due livelli con giardino, pianta a L. Lo scroll è un unico movimento: vista dall'alto con il tetto, il tetto si apre, la camera scende nell'interno, poi attraversa le stanze una dopo l'altra. Ogni tappa ha un testo sul lato libero.

1. **Dall'alto** (testo a sinistra): la casa nel suo lotto, tetto, giardino, vialetto. H1 «Ti seguiamo dalla prima verifica alla consegna.»
2. **Ingresso** (destra): il tetto e il piano alto si sfumano, la camera scende e entra dalla porta. «Si parte dal sopralluogo.» (Verifica preliminare)
3. **Soggiorno** (sinistra): divano, libreria, finestra grande. «Catasto e regolarità: la casa deve coincidere con le carte.» 
4. **Cucina** (destra): isola, piano lavoro. «Sanatorie e pratiche edilizie, dal progetto al deposito in Comune.»
5. **Studio / camera** (sinistra): scrivania, tavola di progetto. «Progetto e direzione lavori, con un solo referente.»
6. **Bagno** (destra): «APE da 130 €, in media in due giorni.»
7. **Giardino** (destra): la camera esce dalla finestra del bagno e si ferma davanti alla casa, tetto richiuso. «Raccontaci il caso. Ti rispondiamo entro 24 ore.»

Close-up solo su elementi solidi (isola, divano, scrivania), mai su oggetti sottili.

## 16. Hero still brief
Scatto della scena WebGL stessa: casa vista dall'alto-tre-quarti con tetto, luce bassa del mattino, ombre lunghe, giardino curato, un solo elemento fisico (raggio di sole con pulviscolo), lato sinistro calmo per il titolo. Leggibile in miniatura.

## 17. Design bans
No sfondo crema; no parole in corsivo nei titoli; no numeri di sezione «01/02»; no etichette monospace; no pulsanti a pillola; no titoli con gradiente; no emoji come icone; no tre card identiche in fila; no gradienti viola-blu; no vetro su ogni card; no etichetta maiuscola su ogni titolo; no hero con due pulsanti affiancati come unica idea; il testo delle tappe non copre mai la stanza.

## 18. Experience (Fase 3 fatta: casa costruita, 7 tappe p=0..1, vedi src/path.js)
**Opzione A adattata, modello procedurale.** Fondo WebGL fisso con la casa modellata in codice: muri con spessore e aperture reali, serramenti, pavimenti in rovere, arredi (divano, libreria, isola cucina, tavolo, letto, scrivania, sanitari), luci da finestra, ombre morbide, ambient occlusion, riflessi da ambiente generato. Scroll = una spline di camera continua (alto → ingresso → stanze → esterno), il tetto e il piano alto si dissolvono scendendo. Esplora: trascinando si ruota la casa a sezione, marcatori sui servizi. Telefono: qualità ridotta, camera centrata. Fallback: poster (scatto della scena).

Fase 3 adattata: al posto della generazione 3D costruisco la casa, la guardo da sei punti di camera e la mostro.
