import test from 'node:test'
import assert from 'node:assert/strict'
import { keywords, cleanExtract, relevance, stems, firstSentence, maskTitle, makeQuiz, poolFromPacks, prunePool, buildPacks, importance, difficulty, scoreOf, cutAt } from '../scripts/lib/core.mjs'
import { TOPICS } from '../scripts/topics.mjs'
const topic = (id) => TOPICS.find((t) => t.id === id)
const long = (s) => (s + ' ').repeat(4).trim()

test('scarta elenchi, disambigue e testi brevi in tutte le lingue', () => {
  assert.equal(cleanExtract('it', 'Personaggi del Mondo Emerso', long("Elenco dei principali personaggi dell'universo immaginario")), null)
  assert.equal(cleanExtract('it', 'Lista di film', long('Un testo qualunque abbastanza lungo da superare la soglia minima')), null)
  assert.equal(cleanExtract('it', 'Roma (disambigua)', long('Roma può riferirsi a')), null)
  assert.equal(cleanExtract('en', 'List of cities', long('A long enough text about many cities of the world')), null)
  assert.equal(cleanExtract('fr', 'Liste des villes', long('Un texte assez long sur de nombreuses villes du monde entier')), null)
  assert.equal(cleanExtract('es', 'Anexo:Ciudades', long('Un texto bastante largo sobre muchas ciudades del mundo entero')), null)
  assert.equal(cleanExtract('it', 'Breve', 'troppo corto'), null)
  assert.ok(cleanExtract('it', 'Memoria', long('La memoria è la capacità di conservare informazioni nel tempo')).length > 140)
})
test('taglia a fine frase entro 1100 caratteri', () => {
  const t = ('Frase numero uno è abbastanza lunga. ').repeat(60), c = cutAt(t, 1100)
  assert.ok(c.length <= 1100 && c.endsWith('.'))
})
test('pertinenza: il caso "Capitali del mondo"', () => {
  const t = topic('capitali-del-mondo')
  assert.ok(relevance(t, 'Parigi', long('Parigi è la capitale della Francia e la sua città più popolosa')) >= 0.6)
  assert.ok(relevance(t, 'Il Mondo di Sofia', long('Il mondo di Sofia è un romanzo di Jostein Gaarder')) < 0.6)
  assert.deepEqual(stems('Capitali del mondo'), ['capital', 'mondo'])
})
test('pertinenza con match: Proverbi', () => {
  assert.ok(relevance(topic('proverbi'), 'Chi dorme non piglia pesci', long('Detto popolare italiano sulla necessità di darsi da fare')) >= 0.6)
})
test('importanza, difficoltà, punteggio', () => {
  assert.ok(importance(150) === 1 && importance(1) === 0 && importance(40) > importance(10))
  assert.deepEqual([difficulty(120), difficulty(50), difficulty(5)], [1, 2, 3])
  assert.ok(scoreOf({ rel: 1, sl: 150, len: 80000, pos: 0 }) > scoreOf({ rel: 0.6, sl: 8, len: 4000, pos: 0.8 }))
})
test('quiz: la frase non contiene il titolo e la risposta è corretta', () => {
  const mk = (id, title, text) => ({ id, title, text })
  const cards = [
    mk('Q1', 'Costruttivismo (arte)', "Il costruttivismo è un movimento culturale d'avanguardia nato in Russia nel 1913, di poco precedente alla rivoluzione."),
    mk('Q2', 'Impressionismo', "L'impressionismo è stato un movimento pittorico nato in Francia nella seconda metà dell'Ottocento."),
    mk('Q3', 'Cubismo', 'Il cubismo è una corrente artistica nata a Parigi agli inizi del Novecento da Picasso e Braque.'),
    mk('Q4', 'Surrealismo', 'Il surrealismo è un movimento artistico e letterario fondato da André Breton nel 1924 a Parigi.'),
    mk('Q5', 'Futurismo', 'Il futurismo è stato un movimento artistico e culturale italiano fondato da Marinetti nel 1909.'),
  ]
  const z = makeQuiz(cards[0], cards)
  assert.ok(z && z.o.length === 4 && z.o[z.a] === cards[0].title)
  assert.ok(!/costruttiv/i.test(z.q) && z.q.includes('…'), z.q)
  assert.equal(new Set(z.o).size, 4)
  assert.deepEqual(makeQuiz(cards[0], cards), z, 'deterministico')
})
test('quiz: nessuno se mancano distrattori o la frase non nomina il titolo', () => {
  const a = { id: 'Q1', title: 'Luna', text: 'Un satellite naturale della Terra, il solo, e il quinto per dimensione del sistema solare.' }
  assert.equal(makeQuiz(a, [a]), undefined)
  assert.equal(maskTitle('Una frase che non nomina nulla di speciale e basta così.', 'Parigi').count, 0)
  assert.ok(firstSentence('Prima frase abbastanza lunga da essere una domanda valida. Seconda frase.').endsWith('valida.'))
})
test('pool: ricostruzione dai pacchetti, potatura e pacchetti per lingua', () => {
  const e = (n, s) => ({ id: 'Q' + n, sl: 50, s, d: 2, img: 'i' + n, upd: '2026-12-01', tr: { it: { title: 'Titolo' + n, text: long('Testo italiano della voce numero ' + n), url: 'u' }, ...(n % 2 ? { en: { title: 'Title' + n, text: long('English text of entry ' + n), url: 'u' } } : {}) } })
  const pool = new Map(Array.from({ length: 12 }, (_, i) => [`Q${i}`, e(i, i / 20)]))
  const packs = buildPacks('x', pool, '2026-12-06T00:00:00Z', '2026-12-06')
  assert.equal(packs.it.cards.length, 12); assert.equal(packs.en.cards.length, 6); assert.equal(packs.fr.cards.length, 0)
  assert.ok(packs.it.cards[0].score >= packs.it.cards[11].score)
  assert.equal(packs.it.license, 'CC BY-SA 4.0')
  const back = poolFromPacks(packs)
  assert.equal(back.size, 12); assert.equal(back.get('Q3').tr.en.title, 'Title3'); assert.equal(back.get('Q3').s, 3 / 20)
  assert.equal(prunePool(back, 5).size, 5)
})

test('parole chiave per collegare obiettivi e abitudini agli argomenti', () => {
  const kw = (id) => keywords(topic(id)), has = (id, word) => kw(id).some((k) => word.startsWith(k))
  assert.ok(has('public-speaking', 'public speaking') && has('public-speaking', 'oratoria') && !has('public-speaking', 'parlare'), 'parlare è troppo generico: ' + kw('public-speaking'))
  assert.ok(has('sonno-e-salute', 'insonnia') && has('sonno-e-salute', 'dormire') && has('sonno-e-salute', 'sonno'))
  assert.ok(has('arte', 'arte') && !has('arte', 'movimento') && !has('arte', 'partita'), 'arte: ' + kw('arte'))
  assert.ok(has('psicologia-oscura', 'manipolazione') && has('psicologia-oscura', 'narcisista'), 'psicologia oscura: ' + kw('psicologia-oscura'))
  assert.ok(has('finanza-personale', 'risparmio') && has('finanza-personale', 'investimenti'))
  assert.ok(!has('produttivita', 'personale') && !has('produttivita', 'gestione'), 'niente parole generiche: ' + kw('produttivita'))
  for (const t of TOPICS) { const k = keywords(t); assert.ok(k.length >= 1 && k.every((w) => w.length >= 4), t.id) }
})
