import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs'
const pkg = JSON.parse(readFileSync('package-lock.json', 'utf8'))
let notices = 'Third-party notices for the BranchCanvas browser build\n'
for (const [folder, metadata] of Object.entries(pkg.packages)) {
  if (!folder || metadata.dev || folder.startsWith('node_modules/@types/') || !existsSync(folder))
    continue
  const name = folder.replace('node_modules/', '')
  const license = readdirSync(folder).find((n) => /^licen[cs]e(\.(md|txt))?$/i.test(n))
  notices += '\n' + name + ' ' + metadata.version + '\n'
  notices += (license ? readFileSync(folder + '/' + license, 'utf8') : metadata.license) + '\n'
}
writeFileSync('THIRD-PARTY-NOTICES.txt', notices)
const path = 'dist/index.html'
const html = readFileSync(path, 'utf8')
if (/<script[^>]*\bsrc=|<link\b[^>]*href="(?!data:)|url\(\s*["']?https?:\/\//i.test(html))
  throw Error('Non-inline asset in dist/index.html')
writeFileSync(
  path,
  html.replace(
    '</body>',
    () =>
      '<template id="third-party-licenses">' +
      notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
      '</template>\n</body>'
  )
)
