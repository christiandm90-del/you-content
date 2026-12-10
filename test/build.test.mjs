import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { run } from '../scripts/build.mjs'
import { createClient } from '../scripts/lib/wiki.mjs'
import { makeFake } from './fake.mjs'

const tmp = (n) => fs.mkdtempSync(path.join(os.tmpdir(), 'yc-' + n + '-'))
const quiet = () => {}
const client = (f) => createClient({ fetchImpl: f.fetchImpl, gap: 0, retries: 3, sleep: async () => {} })
const read = (out, lang, id) => JSON.parse(fs.readFileSync(path.join(out, 'v1', lang, id + '.json'), 'utf8'))
const go = (f, out, extra = {}) => run({ out, client: client(f), log: quiet, mode: 'test', prevBase: 'https://example.test/pages', now: new Date('2026-12-06T03:00:00Z'), ...extra })

test('prima corsa: pacchetti validi, filtri applicati, traduzioni e quiz', async () => {
  const f = makeFake(), out = tmp('a'), r = await go(f, out)
  assert.ok(r.ok, JSON.stringify(r.report))
  assert.deepEqual(r.manifest.topics.map((t) => t.id).sort(), ['arte', 'psicologia'])
  const it = read(out, 'it', 'psicologia'), en = read(out, 'en', 'psicologia')
  assert.ok(it.cards.length >= 25, 'card italiane: ' + it.cards.length)
  assert.ok(en.cards.length > 10 && en.cards.length < it.cards.length, 'en: ' + en.cards.length)
  for (const c of it.cards) {
    assert.match(c.id, /^Q\d+$/); assert.ok(c.text.length >= 140 && c.text.length <= 1100)
    assert.ok(!/^Elenco/i.test(c.title) && !/^Elenco/.test(c.text), 'elenco passato: ' + c.title)
    assert.ok(c.sitelinks >= 4 && [1, 2, 3].includes(c.difficulty) && c.min >= 1)
    assert.match(c.url, /^https:\/\/it\.wikipedia\.org\//)
  }
  const scores = it.cards.map((c) => c.score); assert.deepEqual(scores, [...scores].sort((a, b) => b - a), 'ordinate per punteggio')
  assert.equal(new Set(it.cards.map((c) => c.id)).size, it.cards.length, 'niente doppioni')
  const withQuiz = it.cards.filter((c) => c.quiz); assert.ok(withQuiz.length > it.cards.length * 0.7, 'quiz: ' + withQuiz.length)
  for (const c of withQuiz) { assert.equal(c.quiz.o[c.quiz.a], c.title); assert.equal(c.quiz.o.length, 4); assert.ok(c.quiz.q.includes('…')) }
  assert.equal(it.license, 'CC BY-SA 4.0'); assert.equal(it.lang, 'it'); assert.equal(it.v, 1)
  // le lingue mancanti per alcune voci (sitelink assente o pagina inesistente) non rompono nulla; i redirect sono seguiti
  assert.ok(en.cards.some((c) => c.title.endsWith('(redirect)')), 'redirect seguiti')
  assert.ok(fs.existsSync(path.join(out, 'manifest.json')) && fs.existsSync(path.join(out, '.nojekyll')) && fs.existsSync(path.join(out, 'index.html')))
  assert.ok(r.manifest.topics.every((t) => t.h && t.n.it > 0 && Array.isArray(t.kw) && t.kw.length > 0), 'manifest con parole chiave')
})

test('da un pool piccolo la raccolta completa lo fa crescere; gli altri argomenti restano uguali', async () => {
  const f1 = makeFake(), out1 = tmp('b1'); await go(f1, out1)
  const before = read(out1, 'it', 'psicologia'), artBefore = fs.readFileSync(path.join(out1, 'v1', 'it', 'arte.json'), 'utf8')
  const f2 = makeFake({ prevDir: out1 }), out2 = tmp('b2')
  const r = await go(f2, out2, { topics: 'psicologia', mode: 'full', now: new Date('2026-12-07T03:00:00Z') })
  assert.ok(r.ok)
  const after = read(out2, 'it', 'psicologia')
  assert.ok(after.cards.length > before.cards.length && after.cards.length <= 200, `${before.cards.length} → ${after.cards.length}`)
  assert.equal(new Set(after.cards.map((c) => c.id)).size, after.cards.length)
  assert.equal(fs.readFileSync(path.join(out2, 'v1', 'it', 'arte.json'), 'utf8'), artBefore, 'argomento non selezionato invariato')
  assert.equal(r.manifest.topics.length, 2)
})

test('corsa notturna normale: le migliori card restano, il pool non supera 200 e non ci sono doppioni', async () => {
  const f1 = makeFake(), out1 = tmp('n1'); await go(f1, out1, { mode: 'full', topics: 'psicologia' })
  const before = read(out1, 'it', 'psicologia'); assert.ok(before.cards.length >= 80, 'pool di partenza ' + before.cards.length)
  const f2 = makeFake({ prevDir: out1 }), out2 = tmp('n2')
  const r = await go(f2, out2, { mode: 'full', topics: 'psicologia', now: new Date('2026-12-07T03:00:00Z') })
  assert.ok(r.ok && r.report[0].searched <= 20 && r.report[0].added <= 40, JSON.stringify({ s: r.report[0].searched, a: r.report[0].added }))
  const after = read(out2, 'it', 'psicologia'), ids = new Set(after.cards.map((c) => c.id))
  assert.ok(after.cards.length <= 200 && ids.size === after.cards.length)
  assert.ok(before.cards.slice(0, 60).every((c) => ids.has(c.id)), 'le 60 migliori card precedenti sono ancora presenti')
})

test('un argomento che fallisce mantiene il pacchetto precedente e blocca la pubblicazione', async () => {
  const f1 = makeFake(), out1 = tmp('c1'); await go(f1, out1)
  const artBefore = fs.readFileSync(path.join(out1, 'v1', 'it', 'arte.json'), 'utf8')
  const f2 = makeFake({ prevDir: out1, failSearchFor: ['arte'], failHubs: ['arte', 'storia dell', 'pittura', 'scultura', 'rinascimento', 'impressionismo', 'cubismo', 'barocco'] }), out2 = tmp('c2')
  const r = await go(f2, out2, { now: new Date('2026-12-07T03:00:00Z') })
  assert.equal(r.report.find((x) => x.id === 'arte').status, 'errore (tenuto il precedente)')
  assert.equal(fs.readFileSync(path.join(out2, 'v1', 'it', 'arte.json'), 'utf8'), artBefore)
  assert.equal(r.ok, false); assert.equal(r.failed, 1)
})

test('se solo alcune ricerche falliscono si prosegue con le altre', async () => {
  const f = makeFake({ failSearchFor: ['procrastin'] }), r = await go(f, tmp('c3'), { topics: 'produttivita' })
  assert.ok(r.ok && r.report[0].searchFailed === 3, JSON.stringify(r.report[0]))
})

test('se non riesce a leggere il pubblicato precedente si ferma (non cancella nulla)', async () => {
  const f = makeFake({ prev500: true })
  await assert.rejects(go(f, tmp('d')), /Impossibile leggere il pacchetto precedente/)
})

test('429 e maxlag vengono ritentati', async () => {
  const f = makeFake({ flaky: true }), r = await go(f, tmp('e'), { topics: 'psicologia' })
  assert.ok(r.ok)
})

test('prima corsa completa: 20 finestre di ricerca; poi 2 al giorno', async () => {
  const f1 = makeFake(), out1 = tmp('f1'); const r1 = await go(f1, out1, { mode: 'full', topics: 'psicologia' })
  assert.equal(r1.report[0].searched, 20)
  assert.ok(r1.report[0].poolAfter >= 60 && r1.report[0].poolAfter <= 200, 'pool ' + r1.report[0].poolAfter)
  const f2 = makeFake({ prevDir: out1 }), r2 = await go(f2, tmp('f2'), { mode: 'full', topics: 'psicologia', now: new Date('2026-12-07T03:00:00Z') })
  assert.ok(r2.report[0].searched <= 20)
})

test('dopo 30 giorni le card vengono riviste e ritradotte', async () => {
  const f1 = makeFake(), out1 = tmp('g1'); await go(f1, out1, { topics: 'psicologia' })
  const f2 = makeFake({ prevDir: out1 }), out2 = tmp('g2')
  const r = await go(f2, out2, { topics: 'psicologia', now: new Date('2027-01-20T03:00:00Z') })
  assert.ok(r.report[0].refreshed > 0, 'riviste: ' + r.report[0].refreshed)
  const it = read(out2, 'it', 'psicologia')
  assert.ok(it.cards.some((c) => c.updated === '2027-01-20'))
})

test('Wikidata che rifiuta sempre il parametro maxlag non blocca la raccolta (caso reale)', async () => {
  const f = makeFake(), r = await go(f, tmp('h'), { topics: 'psicologia' })
  assert.ok(r.ok, JSON.stringify(r.report[0]))
  assert.ok(!f.log.some((u) => u.includes('wikidata.org') && u.includes('maxlag')), 'nessun maxlag verso Wikidata')
})

test('un errore di rete indica quale sito non risponde', async () => {
  const f = makeFake({ prev500: true })
  await assert.rejects(go(f, tmp('i')), /example\.test/)
})

// ===== v2: voci madre, filtro per tipo, quota persone, generazione =====
import { catsOf, kindOfPid } from './fake.mjs'
const pidOf = (c) => Number(c.id.slice(1))

test('voci madre: entrano, ma opere e luoghi fuori tema no; le persone restano entro la quota', async () => {
  const f = makeFake(), out = tmp('v2a'), r = await go(f, out, { topics: 'psicologia' })
  assert.ok(r.ok, JSON.stringify(r.report[0]))
  const st = r.report[0], it = read(out, 'it', 'psicologia')
  assert.ok(st.hubsOk >= 4 && st.hubMissing.length === 0 && st.hubRows > 30, JSON.stringify({ ok: st.hubsOk, rows: st.hubRows }))
  assert.ok(it.cards.some((c) => pidOf(c) >= 200000), 'ci sono card arrivate dalle voci madre')
  assert.ok(it.cards.every((c) => !['work', 'place'].includes(kindOfPid(pidOf(c)))), 'nessuna opera o luogo: ' + it.cards.filter((c) => ['work', 'place'].includes(kindOfPid(pidOf(c)))).map((c) => c.title).join())
  assert.ok(st.worksDropped > 0 && st.placesDropped > 0, `scartate ${st.worksDropped} opere, ${st.placesDropped} luoghi`)
  const persons = it.cards.filter((c) => kindOfPid(pidOf(c)) === 'person').length
  assert.ok(persons <= Math.ceil(40 * 0.35), `persone ${persons} entro la quota`)
  // le voci a cui punta la voce madre hanno la precedenza sulla ricerca
  const hubShare = it.cards.filter((c) => pidOf(c) >= 200000).length / it.cards.length
  assert.ok(hubShare >= 0.5, 'quota da voci madre ' + hubShare.toFixed(2))
})

test('categorie oltre la prima risposta (continuazione) vengono lette: nessuna opera sfugge', async () => {
  const f = makeFake(), out = tmp('v2b'); await go(f, out, { topics: 'psicologia' })
  assert.ok(f.log.some((u) => u.includes('clcontinue')), 'la risposta a più parti è stata seguita')
  const it = read(out, 'it', 'psicologia')
  assert.ok(!it.cards.some((c) => kindOfPid(pidOf(c)) === 'work'), 'tra le voci dopo la decima non ci sono opere')
})

test('voce madre inesistente: segnalata, il resto procede', async () => {
  const f = makeFake(), r = await go(f, tmp('v2c'), { topics: 'capitali-del-mondo' })
  const st = r.report[0]
  assert.ok(r.ok && st.hubMissing.includes("Capitali dell'Europa") && st.hubsOk >= 1, JSON.stringify({ miss: st.hubMissing, ok: st.hubsOk }))
})

test('pacchetti di una generazione precedente: il pool vecchio viene scartato e ricostruito', async () => {
  const f1 = makeFake(), out1 = tmp('v2d1'); await go(f1, out1, { topics: 'psicologia' })
  for (const l of ['it', 'en', 'fr', 'es']) { const fp = path.join(out1, 'v1', l, 'psicologia.json'), j = JSON.parse(fs.readFileSync(fp, 'utf8')); delete j.gen; fs.writeFileSync(fp, JSON.stringify(j)) }
  const f2 = makeFake({ prevDir: out1 }), r = await go(f2, tmp('v2d2'), { topics: 'psicologia', now: new Date('2026-12-07T03:00:00Z') })
  assert.equal(r.report[0].poolBefore, 0, 'pool ripartito da zero')
  const it = read(r.out, 'it', 'psicologia'); assert.equal(it.gen, 2)
})

test('privacy, termini ed eliminazione account finiscono nel sito come pagine web', async () => {
  const f = makeFake(), out = tmp('v2e'); await go(f, out, { topics: 'psicologia' })
  for (const [file, titolo] of [['privacy.html', 'Informativa sulla privacy'], ['terms.html', 'Termini e condizioni'], ['delete.html', 'Eliminazione dell']]) {
    const h = fs.readFileSync(path.join(out, file), 'utf8'); assert.ok(h.includes(titolo) && h.includes('<html lang="it">') && h.includes('viewport'), file)
  }
  const p = fs.readFileSync(path.join(out, 'privacy.html'), 'utf8')
  assert.ok(p.includes('Accesso dell&#39;amministratore') || p.includes("Accesso dell'amministratore"), 'dichiara l\'accesso dell\'amministratore')
  assert.ok(!/<script/i.test(p) && !p.includes('undefined'), 'pagina pulita')
})

test('argomento senza persone (animali): nessuna persona, nemmeno tra le voci di secondo livello', async () => {
  const f = makeFake(), out = tmp('v2f'), r = await go(f, out, { topics: 'animali' })
  assert.ok(r.ok, JSON.stringify(r.report[0]))
  const it = read(out, 'it', 'animali')
  assert.equal(it.cards.filter((c) => kindOfPid(pidOf(c)) === 'person').length, 0)
  assert.ok(it.cards.length >= 30 && r.report[0].hubsOk >= 7, 'secondo livello: ' + r.report[0].hubCandidates + ' candidate')
})
