// Finto Wikipedia/Wikidata per provare la pipeline senza rete. Risponde nel formato delle API vere (formatversion=2).
import fs from 'node:fs'
import path from 'node:path'

const SYL = ['ka', 'lo', 'vi', 'mer', 'tal', 'so', 'ren', 'di', 'po', 'qua', 'bel', 'nor', 'fu', 'zan', 'gri', 'mo']
const word = (n) => { let w = '', x = (n * 2654435761) >>> 0; for (let i = 0; i < 3; i++) { w += SYL[x % SYL.length]; x = Math.floor(x / SYL.length) + 7 * (i + 1) } return w[0].toUpperCase() + w.slice(1) }
export const itTitle = (pid) => `${word(pid)} ${word(pid + 5000)}`
const T2P = new Map() // titolo -> numero della voce (registro condiviso: i test girano nello stesso processo)
const reg = (title, pid) => { T2P.set(title, pid); return title }
const LABEL = { it: 'psicologia', en: 'psychology', fr: 'psychologie', es: 'psicología' }
const seedBase = (s) => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 9000; return 10000 + h * 100 }
const res = (obj, status = 200) => ({ status, ok: status >= 200 && status < 300, headers: { get: () => null }, json: async () => obj })
const body = (title, lang, topic) => ({
  it: `${title} è un concetto molto studiato nell'ambito della ${topic}, con applicazioni pratiche nella vita quotidiana. `,
  en: `${title} is a widely studied concept in ${topic}, with practical applications in everyday life. `,
  fr: `${title} est un concept très étudié en ${topic}, avec des applications pratiques au quotidien. `,
  es: `${title} es un concepto muy estudiado en ${topic}, con aplicaciones prácticas en la vida cotidiana. `,
}[lang]).repeat(4).trim()

export function makeFake({ prevDir = null, prevBase = 'https://example.test/pages', failSearchFor = [], prev500 = false, flaky = false } = {}) {
  const log = []; let flakyDone = false
  const fetchImpl = async (url) => {
    log.push(url)
    if (flaky && !flakyDone) { flakyDone = true; return res({}, 429) }
    if (url.startsWith(prevBase)) {
      if (prev500) return res({}, 500)
      const f = prevDir && path.join(prevDir, url.slice(prevBase.length + 1))
      return f && fs.existsSync(f) ? res(JSON.parse(fs.readFileSync(f, 'utf8'))) : res({}, 404)
    }
    const u = new URL(url), g = (k) => u.searchParams.get(k)
    if (u.hostname === 'www.wikidata.org') {
      if (u.searchParams.has('maxlag')) return res({ error: { code: 'maxlag', info: 'Waiting for a database server: 9 seconds lagged.' } })
      const entities = {}
      for (const qid of g('ids').split('|')) {
        const n = Number(qid.slice(1)), sitelinks = { commonswiki: { site: 'commonswiki', title: 'x' } }
        for (let i = 0; i < 3 + ((n * 7) % 120); i++) sitelinks[`x${i}wiki`] = { site: `x${i}wiki`, title: 't' }
        sitelinks.itwiki = { site: 'itwiki', title: reg(itTitle(n), n) }
        if (n % 7) sitelinks.enwiki = { site: 'enwiki', title: reg(`${word(n)} en`, n) }
        if (n % 5) sitelinks.frwiki = { site: 'frwiki', title: reg(`${word(n)} fr`, n) }
        if (n % 9) sitelinks.eswiki = { site: 'eswiki', title: reg(`${word(n)} es`, n) }
        entities[qid] = { id: qid, sitelinks }
      }
      return res({ entities })
    }
    const lang = u.hostname.split('.')[0]
    if (g('generator') === 'search') {
      const seed = g('gsrsearch'), off = Number(g('gsroffset'))
      if (failSearchFor.some((t) => seed.toLowerCase().includes(t))) return res({}, 500)
      const pages = Array.from({ length: 20 }, (_, i) => {
        const pid = seedBase(seed) + off + i, k = (off + i) % 20, base = itTitle(pid); reg(base, pid)
        let extract = body(base, 'it', seed.toLowerCase()), props = { wikibase_item: 'Q' + pid }, title = base
        if (k === 9) { title = 'Elenco di ' + base; extract = 'Elenco dei principali personaggi della saga. ' + extract }
        if (k === 13) props = { ...props, disambiguation: '' }
        if (k === 3) props = undefined
        if (k === 17) extract = `${base} è una cosa qualsiasi senza alcun legame con l'argomento cercato. `.repeat(4)
        return { pageid: pid, ns: 0, title, index: i + 1, extract, length: 4500 + ((pid * 37) % 60000), fullurl: `https://it.wikipedia.org/wiki/${encodeURIComponent(title)}`, ...(pid % 2 ? { thumbnail: { source: `https://upload.example/${pid}.jpg` } } : {}), ...(props ? { pageprops: props } : {}) }
      })
      return res({ batchcomplete: true, query: { pages } })
    }
    const pages = [], redirects = []
    for (const t of g('titles').split('|')) {
      const pid = T2P.get(t); if (pid === undefined) { pages.push({ title: t, missing: true }); continue }
      let title = t
      if (lang !== 'it' && pid % 11 === 0) { title = t + ' (redirect)'; redirects.push({ from: t, to: title }) }
      if (lang !== 'it' && pid % 13 === 0) { pages.push({ title, missing: true }); continue }
      pages.push({ pageid: pid, title, extract: body(title, lang, LABEL[lang]), length: 6000, fullurl: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title)}`, ...(pid % 3 ? { thumbnail: { source: `https://upload.example/${lang}${pid}.jpg` } } : {}) })
    }
    return res({ batchcomplete: true, query: { ...(redirects.length ? { redirects } : {}), pages } })
  }
  return { fetchImpl, log }
}
