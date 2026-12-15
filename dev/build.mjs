import {compile} from '@vue/compiler-dom'
import {readFileSync, writeFileSync} from 'node:fs'

const read = path => readFileSync(path, 'utf8')
const {code} = compile(read('dev/index.html'), {
  mode: 'function',
  prefixIdentifiers: true,
  hoistStatic: true
})
writeFileSync(
  'static/app.js',
  'const render = (()=>{\n' + code + '\n})()\n' + read('dev/app.js')
)
