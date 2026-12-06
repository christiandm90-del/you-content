# You · contenuti

Raccolta notturna dei contenuti per la sezione **Crescita** dell'app You. Ogni notte (alle 03:17 in Italia) GitHub esegue lo script, che:

1. cerca nuove voci su Wikipedia per ognuno dei 50 argomenti;
2. scarta elenchi, pagine di disambigua e voci poco pertinenti;
3. valuta ogni voce per **pertinenza**, **importanza** (in quante lingue di Wikipedia esiste) e **sviluppo dell'articolo**;
4. prende il testo della stessa voce in italiano, inglese, francese e spagnolo (nessuna traduzione automatica, nessuna AI);
5. prepara per ogni card un quiz ("di quale voce parla questo testo?");
6. pubblica pacchetti JSON leggeri su GitHub Pages. Ogni argomento tiene fino a 200 card e il pool cresce notte dopo notte; ogni card viene riletta almeno ogni 30 giorni.

Costo: zero (GitHub Actions e GitHub Pages gratuiti per repository pubblici).

## Messa in funzione (una volta sola)

1. **Il repository deve essere pubblico** (Settings → General → in fondo, *Change visibility*).
2. **Carica i file**: estrai lo zip sul computer, apri il repository su GitHub, *Add file → Upload files* e **trascina dentro tutti i file e le cartelle** (compresa `.github`). Poi *Commit changes*.
   Se la cartella `.github` non viene caricata: *Add file → Create new file*, scrivi come nome `.github/workflows/nightly.yml` e incolla il contenuto del file.
3. **Attiva Pages**: Settings → Pages → *Build and deployment* → *Source*: **GitHub Actions**.
4. **Prima prova**: scheda *Actions* → *Raccolta notturna* → *Run workflow* → modalità **test** (2 argomenti, pochi minuti).
5. Quando è verde, apri `https://christiandm90-del.github.io/you-content/manifest.json`: se vedi l'elenco degli argomenti funziona.
6. **Prima raccolta completa**: di nuovo *Run workflow*, modalità **full** (tutti gli argomenti, circa 10-20 minuti). Da lì in poi si aggiorna da sola ogni notte.

## Come leggere il risultato

Aprendo una corsa nella scheda *Actions*, in fondo alla pagina c'è il **riepilogo**: per ogni argomento quante card ci sono, in quali lingue, quanti quiz, le card migliori, le ultime tenute e alcune scartate per pertinenza. Serve per mettere a punto gli argomenti (vedi sotto).
Se troppi argomenti falliscono (più del 30%) o i contenuti calano in modo anomalo, la corsa **si ferma senza pubblicare**: il sito precedente resta com'è. Se un solo argomento fallisce, in quel caso si tiene il suo pacchetto precedente.

## Mettere a punto un argomento

Gli argomenti sono in `scripts/topics.mjs`. Per ognuno si possono indicare:
- `seeds`: le ricerche da fare su Wikipedia (se mancano si usa il nome);
- `match`: radici di parole che rendono pertinente una voce.

Gli `id` non vanno mai cambiati. Dopo una modifica, *Run workflow* → full.

## Struttura dei pacchetti (versione 1)

- `manifest.json`: argomenti, categorie, etichette nelle 4 lingue, numero di card per lingua, `h` (cambia quando il pacchetto cambia).
- `v1/{it|en|fr|es}/{argomento}.json`: `cards` con `id` (codice Wikidata, uguale in tutte le lingue), `title`, `text`, `url`, `image`, `score`, `sitelinks`, `difficulty` (1 facile · 3 difficile), `min`, `quiz`, `updated`.

## Contenuti e licenza

Testi e immagini provengono da Wikipedia e sono disponibili con licenza **CC BY-SA 4.0**: l'app deve mostrare l'attribuzione ("Wikipedia, CC BY-SA 4.0") e il link alla voce originale, già presente in ogni card (`url`). Il codice di questo repository è a disposizione del proprietario.

## Prove in locale (facoltativo)

`npm test` esegue i test automatici con un Wikipedia simulato (serve Node 22). `node scripts/build.mjs` con `MODE=test` esegue una raccolta vera.
