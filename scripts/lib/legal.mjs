// Pagine pubbliche generate da legal/legal.json: informativa privacy, termini, eliminazione account.
// Gli indirizzi (…/privacy.html, …/terms.html, …/delete.html) servono per la scheda dell'app su Google Play.
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const CSS = `:root{color-scheme:light dark;--bg:#fff;--fg:#1a1a1a;--mut:#666;--ln:#e4e4e4;--ac:#8a6e2f}@media(prefers-color-scheme:dark){:root{--bg:#0e0e11;--fg:#ece8df;--mut:#9a958a;--ln:#26262b;--ac:#c9a84c}}
body{font:16px/1.65 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:var(--bg);color:var(--fg);margin:0}main{max-width:44rem;margin:0 auto;padding:2rem 1.2rem 4rem}
h1{font:600 2rem/1.2 Georgia,serif;margin:0 0 .3rem}h2{font-size:1.1rem;margin:2rem 0 .4rem;color:var(--ac)}p,li{margin:.5rem 0}ul{padding-left:1.2rem}.mut{color:var(--mut);font-size:.9rem}nav{margin-top:2.5rem;padding-top:1rem;border-top:1px solid var(--ln);font-size:.9rem}a{color:var(--ac)}`
const NAMES = { privacy: 'Privacy', terms: 'Termini', deletion: 'Eliminazione account' }, FILES = { privacy: 'privacy.html', terms: 'terms.html', deletion: 'delete.html' }

export function renderDoc(data, key) {
  const d = data.docs[key]
  const body = [`<h1>${esc(d.title)}</h1>`, `<p class="mut">${esc(data.app)} · versione ${esc(data.version)} · aggiornato il ${esc(data.updated)}</p>`, ...d.intro.map((t) => `<p>${esc(t)}</p>`)]
  for (const s of d.sections) { body.push(`<h2>${esc(s.h)}</h2>`); (s.p ?? []).forEach((t) => body.push(`<p>${esc(t)}</p>`)); if (s.ul) body.push('<ul>' + s.ul.map((t) => `<li>${esc(t)}</li>`).join('') + '</ul>') }
  body.push('<nav>' + Object.keys(FILES).map((k) => k === key ? `<strong>${NAMES[k]}</strong>` : `<a href="${FILES[k]}">${NAMES[k]}</a>`).join(' · ') + '</nav>')
  return `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(d.title)} · ${esc(data.app)}</title><meta name="robots" content="index"><style>${CSS}</style></head><body><main>${body.join('\n')}</main></body></html>`
}
export const legalFiles = (data) => Object.entries(FILES).map(([key, file]) => ({ file, html: renderDoc(data, key) }))
