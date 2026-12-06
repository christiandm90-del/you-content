// Accesso a Wikipedia e Wikidata. Regole di buona educazione Wikimedia: User-Agent che identifica il progetto,
// poche richieste in parallelo, pausa tra una e l'altra, parametro maxlag e ripresa dopo 429/5xx.
import { LANGS } from '../topics.mjs'

export const UA = 'YouContentBot/1.0 (https://github.com/christiandm90-del/you-content)'
const WIKIDATA = 'https://www.wikidata.org/w/api.php'
const WP = (lang) => `https://${lang}.wikipedia.org/w/api.php`
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const qs = (o) => Object.entries(o).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')
const pagesOf = (j) => { const p = j?.query?.pages; return Array.isArray(p) ? p : Object.values(p ?? {}) }
// siti Wikidata che finiscono in "wiki" ma non sono edizioni linguistiche di Wikipedia
const NOT_LANG = new Set(['commonswiki', 'wikidatawiki', 'specieswiki', 'metawiki', 'mediawikiwiki', 'foundationwiki', 'incubatorwiki', 'outreachwiki', 'sourceswiki', 'testwiki', 'test2wiki'])

export function createClient({ fetchImpl = globalThis.fetch, concurrency = 3, gap = 150, retries = 5, sleep = wait } = {}) {
  let active = 0, last = 0; const queue = []
  const pump = () => { while (active < concurrency && queue.length) { const job = queue.shift(); active++; job().finally(() => { active--; pump() }) } }
  const schedule = (fn) => new Promise((res, rej) => { queue.push(() => fn().then(res, rej)); pump() })

  const getJson = (url) => schedule(async () => {
    let lastErr = new Error('richiesta fallita')
    for (let a = 0; a <= retries; a++) {
      const pause = last + gap - Date.now(); if (pause > 0) await sleep(pause); last = Date.now()
      try {
        const r = await fetchImpl(url, { headers: { 'User-Agent': UA, 'Api-User-Agent': UA, Accept: 'application/json' } })
        if (r.status === 429 || r.status >= 500) { const ra = Number(r.headers?.get?.('retry-after')); await sleep(ra > 0 ? ra * 1000 : 1000 * 2 ** a); lastErr = new Error('HTTP ' + r.status); continue }
        if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { status: r.status, fatal: true })
        const j = await r.json()
        if (j?.error?.code === 'maxlag') { await sleep(2000 * (a + 1)); lastErr = new Error('maxlag'); continue }
        if (j?.error) throw Object.assign(new Error(`${j.error.code}: ${j.error.info ?? ''}`), { fatal: true })
        return j
      } catch (e) { if (e.fatal) throw e; lastErr = e; await sleep(500 * 2 ** a) }
    }
    const host = (() => { try { return new URL(url).hostname } catch { return '?' } })()
    throw new Error(`${lastErr.message} (${host})`)
  })
  return { getJson }
}

// Una finestra di risultati di ricerca su it.wikipedia, con introduzione, immagine, dimensione dell'articolo e codice Wikidata
export async function searchPages(client, seed, offset, limit = 20) {
  const j = await client.getJson(`${WP('it')}?` + qs({
    action: 'query', format: 'json', formatversion: 2, maxlag: 5, generator: 'search', gsrsearch: seed, gsrnamespace: 0, gsrlimit: limit, gsroffset: offset,
    prop: 'extracts|pageimages|info|pageprops', ppprop: 'wikibase_item|disambiguation', exintro: 1, explaintext: 1, exsentences: 8, exlimit: 'max', piprop: 'thumbnail', pithumbsize: 900, inprop: 'url',
  }))
  return pagesOf(j).map((p) => ({
    pageid: p.pageid, title: p.title, extract: p.extract || '', length: p.length || 0, url: p.fullurl, image: p.thumbnail?.source,
    qid: p.pageprops?.wikibase_item, disambig: !!p.pageprops && 'disambiguation' in p.pageprops, index: p.index ?? 0,
  })).sort((a, b) => a.index - b.index)
}

// Per ogni codice Wikidata: in quante edizioni di Wikipedia esiste (misura di importanza) e il titolo nelle nostre lingue
export async function getSitelinks(client, qids) {
  const out = new Map()
  for (let i = 0; i < qids.length; i += 50) {
    const j = await client.getJson(`${WIKIDATA}?` + qs({ action: 'wbgetentities', format: 'json', ids: qids.slice(i, i + 50).join('|'), props: 'sitelinks' }))
    for (const [qid, e] of Object.entries(j.entities ?? {})) {
      const sl = e?.sitelinks ?? {}, titles = {}
      for (const l of LANGS) if (sl[l + 'wiki']?.title) titles[l] = sl[l + 'wiki'].title
      out.set(qid, { count: Object.keys(sl).filter((k) => k.endsWith('wiki') && !NOT_LANG.has(k)).length, titles })
    }
  }
  return out
}

// Introduzione, immagine e indirizzo per una lista di titoli in una lingua (20 per richiesta, gestendo normalizzazioni e redirect)
export async function getExtracts(client, lang, titles) {
  const out = new Map()
  for (let i = 0; i < titles.length; i += 20) {
    const batch = titles.slice(i, i + 20)
    const j = await client.getJson(`${WP(lang)}?` + qs({
      action: 'query', format: 'json', formatversion: 2, maxlag: 5, titles: batch.join('|'), redirects: 1,
      prop: 'extracts|pageimages|info', exintro: 1, explaintext: 1, exsentences: 8, exlimit: 'max', piprop: 'thumbnail', pithumbsize: 900, inprop: 'url',
    }))
    const norm = new Map((j.query?.normalized ?? []).map((n) => [n.from, n.to])), red = new Map((j.query?.redirects ?? []).map((r) => [r.from, r.to]))
    const byTitle = new Map(pagesOf(j).map((p) => [p.title, p]))
    for (const t of batch) {
      let x = norm.get(t) ?? t; x = red.get(x) ?? x
      const p = byTitle.get(x)
      if (p && !p.missing && p.extract) out.set(t, { title: p.title, extract: p.extract, length: p.length || 0, url: p.fullurl, image: p.thumbnail?.source })
    }
  }
  return out
}

// Pacchetto pubblicato nella corsa precedente: null se non esiste ancora (404), errore per qualsiasi altro problema
export async function getPrev(client, url) {
  try { return await client.getJson(url) } catch (e) { if (e.status === 404) return null; throw e }
}
