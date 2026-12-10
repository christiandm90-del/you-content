// Raccolta notturna: per ogni argomento cerca nuove voci su Wikipedia, le valuta (pertinenza, importanza, qualità),
// le traduce con le edizioni in en/fr/es della stessa voce, prepara i quiz e scrive i pacchetti in site/.
// Ripartendo da quanto già pubblicato, il pool di ogni argomento cresce ogni notte fino a 200 card.
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { TOPICS, CATS, LANGS } from './topics.mjs'
import { createClient, searchPages, getSitelinks, getExtracts, getPrev, getDetails, hubLinks } from './lib/wiki.mjs'
import { legalFiles } from './lib/legal.mjs'
import { GEN, PACK_VERSION, POOL_MAX, SOURCE, buildPacks, catInfo, cleanExtract, dateStr, dayIndex, difficulty, hash32, keywords, poolFromPacks, prunePool, relevance, scoreOf } from './lib/core.mjs'

const DEFAULT_BASE = 'https://christiandm90-del.github.io/you-content'
const OTHER = LANGS.filter((l) => l !== 'it')
const STALE_DAYS = 30, REFRESH_PER_NIGHT = 40
const daysBetween = (a, b) => Math.floor((Date.parse(b) - Date.parse(a)) / 864e5)

// Voci "madre" dell'argomento: si prendono le voci a cui puntano (introduzione + "Voci correlate"), poi si tolgono opere, liste e luoghi fuori tema
async function collectHubs(topic, ctx, stats) {
  const { client, log } = ctx, order = new Map()
  const add = (links) => links.forEach((t) => { if (!order.has(t)) order.set(t, order.size) })
  for (const h of topic.hubs) {
    try { const r = await hubLinks(client, h); if (r.missing) stats.hubMissing.push(h); else { stats.hubsOk++; add(r.links) } } catch (e) { stats.hubsFailed++; log(`  ! voce madre "${h}": ${e.message}`) }
  }
  const det = order.size ? await getDetails(client, [...order.keys()]).catch((e) => { log(`  ! dettagli voci madre: ${e.message}`); return new Map() }) : new Map()
  if (topic.deep && det.size) { // secondo livello: dalle voci più lunghe (di solito gruppi) si prendono i loro rimandi
    const before = order.size
    for (const p of [...det.values()].sort((a, b) => b.length - a.length).slice(0, 20)) { try { const r = await hubLinks(client, p.title, []); if (!r.missing) add(r.links) } catch { /* si prosegue */ } }
    const extra = [...order.keys()].slice(before)
    if (extra.length) for (const [k, v] of await getDetails(client, extra).catch(() => new Map())) det.set(k, v)
  }
  const rows = []
  for (const [title, p] of det) {
    stats.hubCandidates++
    if (!p.qid || p.disambig) continue
    const text = cleanExtract('it', p.title, p.extract); if (!text) continue
    const cat = catInfo(p.categories)
    if (cat.work || cat.list) { stats.worksDropped++; continue }
    if (cat.place && !topic.places) { stats.placesDropped++; continue }
    rows.push({ p, text, pos: Math.min(1, (order.get(title) ?? 0) / 400), rel: 1, hub: true, person: cat.person })
  }
  return rows
}

async function processTopic(topic, prev, ctx) {
  const { client, test, day, today, built } = ctx
  const pool = prev.it?.gen === GEN ? poolFromPacks(prev) : new Map() // pacchetti di una generazione precedente: si riparte da zero con i criteri nuovi
  const seeding = pool.size < 80
  const windows = test ? [0, 20, 40] : seeding ? Array.from({ length: 20 }, (_, i) => i * 20) : [(day * 40) % 400, (day * 40 + 20) % 400]
  const capNew = test ? 40 : seeding ? POOL_MAX : 40
  const stats = { poolBefore: pool.size, searched: 0, searchFailed: 0, candidates: 0, relevant: 0, added: 0, refreshed: 0, rejectedSamples: [], hubsOk: 0, hubsFailed: 0, hubMissing: [], hubCandidates: 0, hubRows: 0, worksDropped: 0, placesDropped: 0, peopleCapped: 0 }

  // 1. voci madre (alla prima raccolta e poi una volta a settimana per argomento)
  const doHubs = topic.hubs.length > 0 && (seeding || test || (day + (hash32(topic.id) % 7)) % 7 === 0)
  const hubRows = doHubs ? await collectHubs(topic, ctx, stats) : []
  stats.hubRows = hubRows.length

  // 2. ricerca per parole (di appoggio): le voci trovate solo così devono avere l'argomento nel titolo o nel testo
  const found = new Map()
  const results = await Promise.all(topic.seeds.flatMap((seed) => windows.map(async (off) => {
    stats.searched++
    try { return { off, pages: await searchPages(client, seed, off) } } catch (e) { stats.searchFailed++; ctx.log(`  ! ricerca "${seed}" @${off}: ${e.message}`); return { off, pages: [] } }
  })))
  if (stats.searchFailed === stats.searched && !hubRows.length) throw new Error('tutte le ricerche sono fallite')
  for (const { off, pages } of results) pages.forEach((p, i) => {
    if (!p.qid || p.disambig) return
    const pos = Math.min(1, (off + i) / 400), old = found.get(p.qid)
    if (!old || pos < old.pos) found.set(p.qid, { p, pos })
  })
  const rows = []
  for (const { p, pos } of found.values()) {
    const text = cleanExtract('it', p.title, p.extract); if (!text) continue
    const cat = catInfo(p.categories)
    if (cat.work || cat.list) { stats.worksDropped++; continue }
    if (cat.place && !topic.places) { stats.placesDropped++; continue }
    rows.push({ p, text, pos, rel: relevance(topic, p.title, p.extract), person: cat.person })
  }
  stats.candidates = rows.length
  const strict = hubRows.length >= 40 // con molte voci madre, la ricerca serve solo se l'argomento è nel titolo
  const thr = strict ? 0.9 : rows.filter((r) => r.rel >= 0.6).length >= 15 ? 0.6 : 0.4
  stats.rejectedSamples = rows.filter((r) => r.rel < thr).slice(0, 5).map((r) => r.p.title)
  const merged = new Map()
  rows.filter((r) => r.rel >= thr).forEach((r) => merged.set(r.p.qid, r))
  hubRows.forEach((r) => merged.set(r.p.qid, r)) // la voce madre ha la precedenza
  const good = [...merged.values()].filter((r) => !pool.has(r.p.qid))
  stats.relevant = good.length

  // 3. importanza: in quante edizioni di Wikipedia esiste la voce
  const sl = good.length ? await getSitelinks(client, good.map((r) => r.p.qid)) : new Map()
  let cands = good.filter((r) => sl.get(r.p.qid)).map((r) => ({ ...r, sl: sl.get(r.p.qid) }))
  const strong = cands.filter((c) => c.sl.count >= 8)
  cands = (strong.length >= 15 ? strong : cands.filter((c) => c.sl.count >= 4)).map((c) => ({ ...c, s: Math.max(0, Math.min(1, scoreOf({ rel: c.rel, sl: c.sl.count, len: c.p.length, pos: c.pos }) + (c.hub ? 0.12 : 0) - (c.person ? 0.15 : 0))) }))
  cands.sort((a, b) => b.s - a.s)
  const maxPeople = Math.ceil(capNew * (topic.people ?? 0.2)), top = []; let people = 0
  for (const c of cands) { // le persone sono una quota limitata dell'argomento
    if (top.length >= capNew) break
    if (c.person) { if (people >= maxPeople) { stats.peopleCapped++; continue } people++ }
    top.push(c)
  }

  // 4. nuove card con le traduzioni (stessa voce nelle altre edizioni di Wikipedia, nessuna AI)
  const fresh = top.map((c) => ({ id: c.p.qid, sl: c.sl.count, s: c.s, d: difficulty(c.sl.count), img: c.p.image, upd: today, tr: { it: { title: c.p.title, text: c.text, url: c.p.url } }, titles: c.sl.titles }))
  await translate(client, fresh, ctx)
  stats.added = fresh.length
  fresh.forEach((e) => { delete e.titles; pool.set(e.id, e) })

  // 5. revisione: ogni card viene riletta e ritradotta almeno ogni 30 giorni (modifiche, nuove traduzioni)
  const stale = [...pool.values()].filter((e) => daysBetween(e.upd, today) >= STALE_DAYS).sort((a, b) => (a.upd < b.upd ? -1 : 1)).slice(0, REFRESH_PER_NIGHT)
  if (stale.length) {
    try {
      const links = await getSitelinks(client, stale.map((e) => e.id))
      stale.forEach((e) => { const l = links.get(e.id); if (l) { e.sl = l.count; e.d = difficulty(l.count); e.titles = l.titles } })
      await translate(client, stale.filter((e) => e.titles), ctx, true, LANGS)
      stale.forEach((e) => { e.upd = today; delete e.titles })
      stats.refreshed = stale.length
    } catch (e) { ctx.log(`  ! revisione: ${e.message}`); stale.forEach((x) => delete x.titles) }
  }

  const final = prunePool(pool)
  if (!final.size) throw new Error('nessuna card disponibile')
  const packs = buildPacks(topic.id, final, built, today)
  const ranked = [...final.values()]
  stats.poolAfter = final.size
  stats.perLang = Object.fromEntries(LANGS.map((l) => [l, packs[l].cards.length]))
  stats.quizzes = packs.it.cards.filter((c) => c.quiz).length
  stats.top = ranked.slice(0, 5).map((e) => e.tr.it.title)
  stats.bottom = ranked.slice(-5).map((e) => e.tr.it.title)
  return { packs, stats }
}

// Aggiunge a ogni voce il testo nelle altre lingue. Se una lingua non risponde le altre restano valide.
async function translate(client, entries, ctx, overwrite = false, langs = OTHER) {
  for (const lang of langs) {
    const list = entries.filter((e) => e.titles?.[lang])
    if (!list.length) continue
    let ex
    try { ex = await getExtracts(client, lang, list.map((e) => e.titles[lang])) } catch (e) { ctx.log(`  ! traduzioni ${lang}: ${e.message}`); continue }
    for (const e of list) {
      const r = ex.get(e.titles[lang]); if (!r) continue
      const text = cleanExtract(lang, r.title, r.extract, 100); if (!text) continue
      if (e.tr[lang] && !overwrite) continue
      e.tr[lang] = { title: r.title, text, url: r.url }; e.img ??= r.image
    }
  }
}

export async function run(opts = {}) {
  const o = { out: 'site', prevBase: process.env.PREV_BASE, mode: process.env.MODE || 'full', topics: process.env.TOPICS, now: new Date(), log: console.log, allowFresh: process.env.ALLOW_FRESH === '1', ...opts }
  const client = o.client ?? createClient()
  const prevBase = (o.prevBase || DEFAULT_BASE).replace(/\/$/, ''), test = o.mode === 'test'
  const sel = o.topics ? o.topics.split(',').map((s) => s.trim()).filter(Boolean) : test ? ['psicologia', 'arte'] : null
  const todo = TOPICS.filter((t) => !sel || sel.includes(t.id))
  if (!todo.length) throw new Error('Nessun argomento corrisponde a: ' + sel)
  const built = o.now.toISOString(), today = dateStr(o.now), day = dayIndex(o.now)
  o.log(`Modalità ${o.mode}: ${todo.length} argomenti su ${TOPICS.length}. Base precedente: ${prevBase}`)

  // Cosa è già pubblicato: serve per far crescere il pool e per non perdere gli argomenti che non aggiorniamo stasera
  const prev = {}; let prevTotal = 0
  await Promise.all(TOPICS.flatMap((t) => LANGS.map(async (l) => {
    try { (prev[t.id] ??= {})[l] = await getPrev(client, `${prevBase}/v${PACK_VERSION}/${l}/${t.id}.json`) } catch (e) {
      if (!o.allowFresh) throw new Error(`Impossibile leggere il pacchetto precedente ${l}/${t.id} (${e.message}). Per sicurezza non pubblico: riprova più tardi.`)
      ;(prev[t.id] ??= {})[l] = null
    }
  })))
  TOPICS.forEach((t) => { prevTotal += prev[t.id].it?.cards?.length ?? 0 })

  const out = path.resolve(o.out)
  fs.rmSync(out, { recursive: true, force: true })
  for (const l of LANGS) fs.mkdirSync(path.join(out, `v${PACK_VERSION}`, l), { recursive: true })
  const write = (l, id, pack) => { const s = JSON.stringify(pack); fs.writeFileSync(path.join(out, `v${PACK_VERSION}`, l, id + '.json'), s); return s }

  const ctx = { client, test, day, today, built, log: o.log }
  const report = [], final = {}
  for (const t of TOPICS) {
    let packs = prev[t.id], status = 'invariato'
    if (todo.includes(t)) {
      o.log(`• ${t.id}`)
      try { const r = await processTopic(t, prev[t.id], ctx); packs = r.packs; status = 'aggiornato'; report.push({ id: t.id, status, ...r.stats }); o.log(`  pool ${r.stats.poolBefore} → ${r.stats.poolAfter} (+${r.stats.added}, rivisti ${r.stats.refreshed}), quiz ${r.stats.quizzes}`) }
      catch (e) { status = packs.it ? 'errore (tenuto il precedente)' : 'errore (nessun dato)'; report.push({ id: t.id, status, error: e.message }); o.log(`  ✗ ${e.message}`) }
    }
    if (packs.it) { final[t.id] = Object.fromEntries(LANGS.map((l) => [l, packs[l] ?? { v: PACK_VERSION, topic: t.id, lang: l, built, ...SOURCE, cards: [] }])) }
  }

  // Scrittura dei pacchetti e dell'indice
  const topics = []
  for (const t of TOPICS) {
    const p = final[t.id]; if (!p) continue
    const n = {}; let hIt = ''
    for (const l of LANGS) { const s = write(l, t.id, p[l]); n[l] = p[l].cards.length; if (l === 'it') hIt = hash32(s).toString(16) }
    topics.push({ id: t.id, cat: t.cat, l: t.l, n, h: hIt, kw: keywords(t) })
  }
  const newTotal = topics.reduce((a, t) => a + t.n.it, 0)
  const manifest = { v: PACK_VERSION, built, ...SOURCE, langs: LANGS, base: `v${PACK_VERSION}`, cats: CATS.map((c) => ({ id: c.id, l: c.l })), topics }
  fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest))
  fs.writeFileSync(path.join(out, '.nojekyll'), '')
  const legalJson = path.resolve('legal/legal.json')
  if (fs.existsSync(legalJson)) for (const { file, html } of legalFiles(JSON.parse(fs.readFileSync(legalJson, 'utf8')))) fs.writeFileSync(path.join(out, file), html) // informativa privacy, termini, eliminazione account
  const pub = path.resolve('public'); if (fs.existsSync(pub)) fs.cpSync(pub, out, { recursive: true }) // eventuali altre pagine fisse
  fs.writeFileSync(path.join(out, 'index.html'), `<!doctype html><meta charset="utf-8"><title>You · contenuti</title><body style="font-family:system-ui;max-width:42rem;margin:3rem auto;padding:0 1rem;line-height:1.5"><h1>You · contenuti</h1><p>Pacchetti di contenuti per la sezione Crescita. Ultimo aggiornamento: ${built}.</p><p>Testi e immagini da <a href="https://www.wikipedia.org">Wikipedia</a>, disponibili con licenza <a href="${SOURCE.licenseUrl}">${SOURCE.license}</a>: ogni scheda rimanda alla voce originale con l'elenco degli autori.</p><p><a href="manifest.json">manifest.json</a></p></body>`)

  const failed = report.filter((r) => r.status.startsWith('errore')).length
  const regress = prevTotal > 200 && newTotal < prevTotal * 0.5
  const ok = failed <= Math.floor(todo.length * 0.3) && !regress && topics.length > 0
  const md = summary(report, { prevTotal, newTotal, failed, regress, ok, mode: o.mode })
  o.log(md)
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n')
  return { ok, failed, report, manifest, prevTotal, newTotal, out }
}

function summary(report, s) {
  const rows = report.map((r) => r.error
    ? `| ${r.id} | ${r.status} | ${r.error} |  |  |`
    : `| ${r.id} | ${r.poolBefore} → ${r.poolAfter} (+${r.added}) | it ${r.perLang.it} · en ${r.perLang.en} · fr ${r.perLang.fr} · es ${r.perLang.es} | quiz ${r.quizzes} | ${r.top.slice(0, 3).join(', ')} |`)
  const detail = report.filter((r) => !r.error).map((r) => `**${r.id}**\n- migliori: ${r.top.join('; ')}\n- ultime tenute: ${r.bottom.join('; ')}\n- voci madre: ${r.hubsOk} lette, ${r.hubMissing.length ? 'NON TROVATE: ' + r.hubMissing.join(', ') : 'tutte trovate'}${r.hubsFailed ? `, ${r.hubsFailed} in errore` : ''} · candidate ${r.hubCandidates} · scartate: ${r.worksDropped} opere/liste, ${r.placesDropped} luoghi, ${r.peopleCapped} persone oltre la quota\n- scartate per pertinenza (ricerca): ${r.rejectedSamples.join('; ') || '—'}`)
  return [`## Raccolta ${s.mode}: ${s.ok ? 'riuscita' : 'DA CONTROLLARE'}`, `Card (italiano): ${s.prevTotal} → ${s.newTotal} · argomenti in errore: ${s.failed}${s.regress ? ' · **calo anomalo, non pubblicare**' : ''}`, '', '| Argomento | Pool | Lingue | Quiz | Esempi |', '|---|---|---|---|---|', ...rows, '', '### Dettaglio per la messa a punto', ...detail].join('\n')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  run().then((r) => { if (!r.ok) { console.error('Raccolta non conforme: non si pubblica.'); process.exit(1) } }).catch((e) => { console.error(e.message); process.exit(1) })
}