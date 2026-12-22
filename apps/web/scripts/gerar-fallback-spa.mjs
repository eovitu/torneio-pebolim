import { readFile, writeFile } from 'node:fs/promises'
import ts from 'typescript'

const htmlPath = new URL('../dist/index.html', import.meta.url)
const fallbackPath = new URL('../dist/index-no-canonical.html', import.meta.url)
const html = await readFile(htmlPath, 'utf8')
const canonicalTag =
  /<link\b(?=[^>]*\brel="canonical")(?=[^>]*\bhref="https:\/\/torneio-pebolim\.vercel\.app\/"\s*\/?>)[^>]*>/gi
const ogUrlTag =
  /<meta\b(?=[^>]*\bproperty="og:url")(?=[^>]*\bcontent="https:\/\/torneio-pebolim\.vercel\.app\/"\s*\/?>)[^>]*>/gi
const landingContent = /\s*<!-- INITIAL_HOME_START -->[\s\S]*?<!-- INITIAL_HOME_END -->/g
const canonicalMatches = [...html.matchAll(canonicalTag)]
const ogUrlMatches = [...html.matchAll(ogUrlTag)]
const landingMatches = [...html.matchAll(landingContent)]

if (canonicalMatches.length !== 1 || ogUrlMatches.length !== 1 || landingMatches.length !== 1) {
  throw new Error(
    `Esperava remover uma canonical, um og:url e o conteúdo inicial da landing; encontrei ${canonicalMatches.length}, ${ogUrlMatches.length} e ${landingMatches.length}.`,
  )
}

const fallbackHtml = html
  .replace(canonicalTag, '')
  .replace(ogUrlTag, '')
  .replace(landingContent, '')
await writeFile(fallbackPath, fallbackHtml, 'utf8')

// /rules é a única tela interna cujo conteúdo é fixo e público, então ela vai
// pronta no HTML: quem não executa JavaScript também lê o regulamento. O texto
// sai de `RULES`, a mesma fonte que a tela usa.
const rulesSource = await readFile(
  new URL('../../../packages/domain/src/rules.ts', import.meta.url),
  'utf8',
)
const { outputText } = ts.transpileModule(rulesSource, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
})
const { RULES } = await import(
  `data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`
)

const escapar = (texto) =>
  texto.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
const titulo = 'Regras oficiais do pebolim | Torneio Pebolim'
const descricao =
  'Regras do torneio de pebolim: duração da partida, quando o gol vale, gol de goleiro valendo 2, gol contra, pontuação, desempate, mata-mata e gol de ouro.'
const url = 'https://torneio-pebolim.vercel.app/rules'
const conteudo = `<main><h1>Regras oficiais</h1>${RULES.map(
  (secao) =>
    `<section><h2>${escapar(secao.title)}</h2><ul>${secao.items
      .map((item) => `<li>${escapar(item)}</li>`)
      .join('')}</ul></section>`,
).join('')}</main>`

const substituir = (texto, padrao, novo) => {
  if (!padrao.test(texto)) throw new Error(`Não encontrei ${padrao} ao gerar rules.html.`)
  return texto.replace(padrao, () => novo)
}

let rulesHtml = fallbackHtml
rulesHtml = substituir(rulesHtml, /<title>[^<]*<\/title>/, `<title>${titulo}</title>`)
rulesHtml = substituir(
  rulesHtml,
  /<\/head>/,
  `  <link rel="canonical" href="${url}" />\n    <meta property="og:url" content="${url}" />\n  </head>`,
)
for (const [atributo, valor] of [
  ['name="description"', descricao],
  ['property="og:description"', descricao],
  ['name="twitter:description"', descricao],
  ['property="og:title"', titulo],
  ['name="twitter:title"', titulo],
]) {
  rulesHtml = substituir(
    rulesHtml,
    new RegExp(`<meta\\s+${atributo}\\s+content="[^"]*"\\s*/?>`),
    `<meta ${atributo} content="${valor}" />`,
  )
}
rulesHtml = substituir(rulesHtml, /<div id="root">\s*<\/div>/, `<div id="root">${conteudo}</div>`)
await writeFile(new URL('../dist/rules.html', import.meta.url), rulesHtml, 'utf8')
