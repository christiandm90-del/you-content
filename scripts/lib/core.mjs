// Logica della pipeline senza rete (quindi testabile): filtri, pertinenza, punteggio, quiz, pool e pacchetti.
import { LANGS } from '../topics.mjs'

export const PACK_VERSION = 1
// Generazione dei pacchetti: se cambia, il pool precedente viene scartato e ricostruito (serve quando cambiano i criteri di selezione)
export const GEN = 2
export const POOL_MAX = 200
export const SOURCE = { name: 'Wikipedia', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' }

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const round3 = (x) => Math.round(x * 1000) / 1000
export const fold = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// ---------- Testi ----------
export function cutAt(t, max) {
  if (t.length <= max) return t
  const c = t.slice(0, max), i = Math.max(c.lastIndexOf('. '), c.lastIndexOf('! '), c.lastIndexOf('? '))
  return i > max * 0.5 ? c.slice(0, i + 1) : c
}
const JUNK = {
  it: { title: /^(Lista|Elenco|Categoria|Cronologia|Template|Portale|Progetto|Wikipedia|Bibliografia|Filmografia|Discografia|Glossario|Indice)\b|\(disambigua\)/i, text: /^(Elenco|Lista|Cronologia|Glossario|Di seguito|Nell['’]elenco|Questa (?:è una )?(?:lista|voce|pagina))\b/i },
  en: { title: /^(List of|Lists of|Outline of|Index of|Timeline of|Glossary of|Bibliography of|Category:|Portal:)/i, text: /^(This (?:is a )?(?:list|article|page)|The following)\b/i },
  fr: { title: /^(Liste|Chronologie|Index|Glossaire|Catégorie|Portail)\b/i, text: /^(Cet article|Cette page|Voici)\b/i },
  es: { title: /^(Anexo|Lista de|Cronología|Glosario|Categoría|Portal)\b/i, text: /^(Esta (?:es una )?(?:lista|página)|Este artículo)\b/i },
}
const DISAMBIG = /può riferirsi a|may refer to|peut désigner|peut faire référence|puede referirse a|puede hacer referencia a|omonimia|disambigua/i

// Restituisce il testo pulito e accorciato, oppure null se la voce non è adatta (elenco, disambigua, troppo breve)
export function cleanExtract(lang, title, extract, min = 140) {
  const ex = String(extract || '').replace(/\s+/g, ' ').trim(), j = JUNK[lang]
  if (ex.length < min || j.title.test(title) || j.text.test(ex.slice(0, 160)) || DISAMBIG.test(ex.slice(0, 300))) return null
  return cutAt(ex, 1100)
}

// ---------- Che tipo di voce è (dalle categorie di Wikipedia) ----------
// Opere (film, album, serie, romanzi, videogiochi...), squadre e aziende non sono "l'argomento": si scartano. Persone e luoghi si limitano per argomento.
const WORK = /\b(film|album|singol[oi]|serie televisive|programmi televisivi|miniserie|sitcom|romanz[oi]|racconti|videogiochi|episodi|canzoni|brani musicali|gruppi musicali|discografia|fumetti|manga|anime|opere teatrali|musical|libri|saghe|opere letterarie|cartoni animati|trasmissioni|societa calcistiche|squadre|stagioni|stadi|festival|aziende|marchi|partiti politici|riviste|quotidiani|videogioco)\b/
const PERSON = /\b(nati|morti) (nel|a|in)\b|persone viventi/
const PLACE = /\b(comuni|stati|citta|capitali|regioni|province|nazioni|paesi|isole|fiumi|monti|laghi|frazioni|territori|penisole|arcipelaghi|vulcani)\b/
const LISTS = /\b(liste|elenchi)\b/
export function catInfo(categories = []) {
  const t = categories.map((c) => fold(String(c).replace(/^[^:]+:/, '')))
  const any = (re) => t.some((x) => re.test(x))
  return { work: any(WORK), person: any(PERSON), place: any(PLACE), list: any(LISTS) }
}

// ---------- Pertinenza ----------
const STOP = new Set(['del', 'della', 'delle', 'dei', 'degli', 'dello', 'dell', 'alla', 'alle', 'agli', 'nel', 'nella', 'nelle', 'sul', 'sulla', 'per', 'con', 'una', 'uno', 'gli', 'che', 'come'])
export const stems = (label) => fold(label).split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !STOP.has(w)).map((w) => (w.length >= 8 ? w.slice(0, 7) : w.length >= 6 ? w.slice(0, w.length - 1) : w))
const hit = (s, t, x) => (t.includes(s) ? 1 : x.includes(s) ? 0.6 : 0)
// 1 = l'argomento è nel titolo, 0.6 = solo nel testo, 0 = assente. Con "match" basta una delle radici indicate.
export function relevance(topic, title, extract) {
  const st = stems(topic.l.it), t = fold(title), x = fold(String(extract).slice(0, 600))
  const byLabel = st.length ? st.reduce((a, s) => a + hit(s, t, x), 0) / st.length : 1
  const byMatch = topic.match?.length ? Math.max(...topic.match.map((m) => hit(fold(m), t, x))) : 0
  return Math.max(byLabel, byMatch)
}

// Parole chiave dell'argomento (radici), pubblicate nel manifest: l'app le confronta con obiettivi e abitudini dell'utente
export function keywords(topic) {
  const out = new Set(stems(topic.l.it).filter((w) => w.length >= 4))
  for (const phrase of topic.match ?? []) { const w = stems(phrase); if (w.length === 1 && w[0].length >= 5) out.add(w[0]) } // solo parole singole scelte per la pertinenza: le frasi ("gestione del tempo") spezzate sarebbero troppo generiche
  return [...out].sort()
}

// ---------- Importanza e punteggio ----------
export const importance = (sitelinks) => clamp(Math.log(Math.max(1, sitelinks)) / Math.log(150))
export const difficulty = (sitelinks) => (sitelinks >= 80 ? 1 : sitelinks >= 40 ? 2 : 3)
const lengthQuality = (len) => (len > 0 ? clamp((Math.log(len) - Math.log(3000)) / (Math.log(80000) - Math.log(3000))) : 0.3)
// pertinenza 45%, importanza (quante edizioni di Wikipedia) 30%, sviluppo dell'articolo 15%, posizione nella ricerca 10%
export const scoreOf = ({ rel, sl, len, pos }) => round3(0.45 * rel + 0.3 * importance(sl) + 0.15 * lengthQuality(len) + 0.1 * (1 - pos))

// ---------- Pool di un argomento ----------
// Il pool è l'insieme delle card di un argomento con le traduzioni in tutte le lingue: viene ricostruito dai pacchetti già pubblicati.
export function poolFromPacks(packs) {
  const pool = new Map()
  for (const lang of LANGS) for (const c of packs[lang]?.cards ?? []) {
    const e = pool.get(c.id) ?? { id: c.id, sl: c.sitelinks ?? 0, s: c.score ?? 0, d: c.difficulty ?? 3, img: undefined, upd: c.updated ?? '1970-01-01', tr: {} }
    e.tr[lang] = { title: c.title, text: c.text, url: c.url }
    e.img ??= c.image
    if ((c.updated ?? '') > e.upd) e.upd = c.updated
    pool.set(c.id, e)
  }
  return pool
}
export function prunePool(pool, max = POOL_MAX) {
  const keep = [...pool.values()].filter((e) => e.tr.it).sort((a, b) => b.s - a.s).slice(0, max)
  return new Map(keep.map((e) => [e.id, e]))
}

// ---------- Quiz senza AI: "di quale voce parla questo testo?" ----------
function hash32(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
const rng = (seed) => { let a = hash32(seed); return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const shuffle = (arr, r) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
const titleWords = (title) => title.replace(/\s*\(.*?\)\s*/g, ' ').split(/[\s'’\-–]+/).filter((w) => w.length >= 4)
const wordStem = (w) => (w.length >= 7 ? w.slice(0, w.length - 2) : w)

export function firstSentence(text, max = 240) {
  const m = /^(.{40,}?[.!?])(?:\s|$)/s.exec(text)
  return m && m[1].length <= max ? m[1] : cutAt(text, max)
}
export function maskTitle(sentence, title) {
  const words = titleWords(title); if (!words.length) return null
  let count = 0, out = sentence
  for (const w of words) out = out.replace(new RegExp(`(?<![\\p{L}\\p{N}])${esc(wordStem(w))}\\p{L}*`, 'giu'), () => { count++; return '…' })
  return { text: out, count }
}
const related = (a, b) => titleWords(a).some((w) => fold(b).includes(fold(wordStem(w))))

export function makeQuiz(card, all) {
  const m = maskTitle(firstSentence(card.text), card.title)
  if (!m || m.count < 1 || m.text.replace(/…/g, '').trim().length < 40) return undefined
  const r = rng(card.id), picked = []
  for (const c of shuffle(all, r)) {
    if (picked.length === 3) break
    if (c.id === card.id || c.title === card.title || picked.includes(c.title) || related(card.title, c.title) || related(c.title, card.title)) continue
    picked.push(c.title)
  }
  if (picked.length < 3) return undefined
  const o = shuffle([card.title, ...picked], r)
  return { q: m.text, o, a: o.indexOf(card.title) }
}

// ---------- Pacchetti per lingua ----------
export function buildPacks(topicId, pool, built, day) {
  const packs = {}
  for (const lang of LANGS) {
    const cards = [...pool.values()].filter((e) => e.tr[lang]).sort((a, b) => b.s - a.s || (a.id < b.id ? -1 : 1)).map((e) => ({
      id: e.id, title: e.tr[lang].title, text: e.tr[lang].text, url: e.tr[lang].url, image: e.img, score: e.s, sitelinks: e.sl, difficulty: e.d,
      min: Math.max(1, Math.round(e.tr[lang].text.length / 900)), updated: e.upd,
    }))
    cards.forEach((c) => { const z = makeQuiz(c, cards); if (z) c.quiz = z })
    packs[lang] = { v: PACK_VERSION, gen: GEN, topic: topicId, lang, built, day, ...SOURCE, cards }
  }
  return packs
}
export const dayIndex = (d = new Date()) => Math.floor(d.getTime() / 864e5)
export const dateStr = (d = new Date()) => d.toISOString().slice(0, 10)
export { hash32 }