import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {writeFileSync, renameSync, existsSync} from 'node:fs'
import {randomUUID, createHash, createHmac} from 'node:crypto'
import {screens} from './browser.mjs'
const {BASE_URL: base, ADMIN_TOKEN: owner, LNBITS_CORE_PATH: core} = process.env
assert.ok(base.startsWith('http://127.0.0.1:'))
async function checkHttp(res) {
  if (res.ok) return
  const body = await res.json().catch(() => ({}))
  const reason =
    typeof body.detail === 'string' &&
    /^(WASM |Invalid storage|Storage |Payment |HTTP request )/.test(body.detail)
      ? body.detail.replace(/[a-zA-Z0-9._-]{12,}/g, '[redacted]').slice(0, 160)
      : 'unavailable'
  throw new Error('HTTP ' + res.status + ' ' + reason)
}
async function http(path, method = 'GET', body, token = owner, key = null) {
  const res = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? {Authorization: 'Bearer ' + token} : {}),
      ...(key ? {'X-Api-Key': key} : {})
    },
    body: JSON.stringify(body)
  })
  await checkHttp(res)
  return res.json()
}
const endpoint = '/api/v1/ext/bleskatm'
async function call(path, method, body, token, ok = true) {
  const res = await http(endpoint + path, method, body, token)
  assert.equal(res.ok, ok, path + ': ' + (res.error || 'invalid response'))
  return res.data
}
const password = randomUUID()
await http('/users/api/v1/user', 'POST', {
  username: 'player',
  password,
  password_repeat: password
})
const {access_token: visitor} = await http(
  '/api/v1/auth',
  'POST',
  {username: 'player', password},
  null
)
await http('/api/v1/extension/bleskatm/enable', 'PUT', undefined, visitor)
const guestWallet = (await http('/api/v1/auth', 'GET', undefined, visitor))
  .wallets[0]
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
const folder = process.env.LNBITS_DATA_FOLDER
const fault = mode => writeFileSync(folder + '/fault', mode)
async function command(action) {
  const cmd = folder + '/command'
  writeFileSync(cmd + '.tmp', action)
  renameSync(cmd + '.tmp', cmd)
  for (let i = 0; i < 200 && existsSync(cmd); i++) await wait(100)
  assert.ok(!existsSync(cmd), 'Fixture did not acknowledge command')
}
const options = await call('/options')
const {value: wallet} = options.wallets[0]
const params = {
  wallet,
  name: 'Station ATM',
  origin: base,
  fiat_currency: 'EUR',
  exchange_rate_provider: 'coinbase',
  fee: '2.50'
}
const grant = max_amount =>
  http('/api/v1/extension/bleskatm/permissions/background-payment', 'POST', {
    wallet_id: wallet,
    max_amount,
    destination_policy: 'external_allowed'
  })
await http('/users/api/v1/balance', 'PUT', {id: wallet, amount: 200000})
const atm = await call('/bleskomat', 'POST', params)
assert.match(atm.id, /^[a-f0-9]{16}$/)
for (const v of [
  {wallet: guestWallet.id},
  {fee: -5},
  {fee: '100'},
  {fiat_currency: 'ZZZ'},
  {exchange_rate_provider: 'http://localhost'},
  {origin: 'https://test.example/path'}
])
  await call('/bleskomat', 'POST', {...params, ...v}, owner, false)
const path = '/bleskomat/' + atm.id
await call('/bleskomat', 'POST', params, visitor, false)
for (const method of ['GET', 'PUT', 'DELETE'])
  await call(
    path,
    method,
    method === 'PUT' ? {...params, wallet: guestWallet.id} : undefined,
    visitor,
    false
  )
assert.equal((await call('/bleskomats', 'GET', undefined, visitor)).total, 0)
for (const provider of options.providers)
  await call(path, 'PUT', {...params, exchange_rate_provider: provider})
await call(path, 'PUT', params)
fault('offline')
await call(path, 'PUT', params, owner, false)
fault('')
const configPath = base + endpoint + path + '/bleskomat.conf'
const config = token =>
  fetch(configPath, {headers: token ? {Authorization: 'Bearer ' + token} : {}})
assert.ok(!(await config(null)).ok)
assert.ok(!(await config(visitor)).ok)
const cfg = await config(owner)
assert.ok(cfg.ok)
assert.equal(cfg.headers.get('cache-control'), 'no-store')
const conf = await cfg.text()
const fields = Object.fromEntries(conf.split('\n').map(line => line.split('=')))
assert.equal(fields['apiKey.id'], atm.id)
assert.equal(fields['apiKey.encoding'], 'hex')
assert.equal(fields.fiatCurrency, 'EUR')
assert.equal(fields.shorten, 'true')
assert.equal(fields.callbackUrl, base + endpoint + '/u')
const key = fields['apiKey.key']
assert.ok(/^[a-f0-9]{64}$/.test(key))
for (const row of [atm, await call(path), await call('/bleskomats')])
  assert.ok(!JSON.stringify(row).includes(key))
console.log(
  'PASS CRUD, five providers, policy validation, owner-only SD export'
)
const original = Boolean(process.env.BLESKOMAT_SOURCE)
if (original) {
  const account = await http('/api/v1/auth')
  const adminKey = account.wallets.find(w => w.id === wallet).adminkey
  const {name, fiat_currency, exchange_rate_provider, fee} = params
  const previous = await http(
    '/bleskomat/api/v1/bleskomat',
    'POST',
    {name, fiat_currency, exchange_rate_provider, fee},
    null,
    adminKey
  )
  await command('align:' + previous.id + ':' + atm.id)
  const priorConf = conf
    .replace(key, previous.api_key_secret)
    .replace(fields.callbackUrl, base + '/bleskomat/u')
  const payload = priorConf + '\n\n4294967295\n1.25\nCafé + / ~!\n'
  const priorURL = execFileSync('./dist/signer', [], {
    input: payload,
    encoding: 'utf8'
  }).split('\n')[0]
  const priorQuote = await scan(priorURL)
  assert.equal(priorQuote.maxWithdrawable, 1950000)
  assert.equal(priorQuote.minWithdrawable, 1950000)
  assert.equal(priorQuote.defaultDescription, 'Café + / ~!')
  console.log('PASS matching quote on original Python extension')
}
await grant(10000)
// Visual comparisons run before withdrawals, with matching synthetic fixtures.
await screens({base, core, owner, original, conf, call})
const signed = (n, value = '1.25', short = true, description = '') => {
  const input =
    conf.replace('shorten=true', 'shorten=' + short) +
    '\n\n' +
    n +
    '\n' +
    value +
    '\n' +
    description +
    '\n'
  const [url, bech32] = execFileSync('./dist/signer', [], {
    input,
    encoding: 'utf8'
  })
    .trim()
    .split('\n')
  assert.ok(bech32.toLowerCase().startsWith('lnurl1') && bech32.length <= 1023)
  assert.ok(url.startsWith(fields.callbackUrl + '?'))
  return url
}
async function scan(url) {
  const res = await fetch(url)
  await checkHttp(res)
  return res.json()
}
const balance = async () =>
  (await http('/api/v1/auth', 'GET', undefined, visitor)).wallets[0]
    .balance_msat
const invoice = async amount =>
  (
    await http(
      '/api/v1/payments',
      'POST',
      {out: false, amount, memo: 'ATM fixture'},
      null,
      guestWallet.inkey
    )
  ).payment_request
const redeem = (quote, pr) =>
  quote.callback + '?' + new URLSearchParams({k1: quote.k1, pr})
const url = signed('4294967295', '1.25', true, 'Café + / ~!')
const altered = new URL(url)
altered.searchParams.set('pn', '0.25')
assert.equal((await scan(altered)).status, 'ERROR')
const duplicate = new URL(url)
duplicate.searchParams.set('nonce', '123')
assert.equal((await scan(duplicate)).status, 'ERROR')
const [q, same] = await Promise.all([
  scan(url),
  scan(signed('4294967295', '1.25', false, 'Café + / ~!'))
])
assert.equal(q.tag, 'withdrawRequest')
assert.ok(JSON.stringify(q) === JSON.stringify(same))
assert.equal(q.maxWithdrawable, 1950000)
assert.equal(q.minWithdrawable, 1950000)
assert.equal(q.defaultDescription, 'Café + / ~!')
const sig = new URL(url).searchParams.get('s')
assert.ok(
  q.k1 ===
    createHash('sha256')
      .update(atm.id + '-' + sig)
      .digest('hex')
)
await command(url)
fault('offline')
assert.equal((await scan(url)).minWithdrawable, 1950000)
assert.equal((await scan(signed('10001'))).status, 'ERROR')
fault('')
assert.equal((await scan(signed('4294967295', '2.50'))).status, 'ERROR')
console.log(
  'PASS C++ full and shortened URLs, local resolution, rate freeze and nonce replay'
)
const pr = await invoice(1950)
assert.equal((await scan(redeem({...q, k1: 'wrong'}, pr))).status, 'ERROR')
assert.equal((await scan(redeem(q, 'bad'))).status, 'ERROR')
assert.equal((await scan(redeem(q, pr + ',' + pr))).status, 'ERROR')
for (const n of [1949, 1951])
  assert.equal((await scan(redeem(q, await invoice(n)))).status, 'ERROR')
await grant(100)
assert.equal((await scan(redeem(q, pr))).status, 'ERROR')
assert.equal(await balance(), 0)
await grant(10000)
const race = await Promise.all(
  [pr, await invoice(1950)].map(p => scan(redeem(q, p)))
)
assert.equal(race.filter(r => r.status === 'OK').length, 1)
assert.equal(await balance(), 1950000)
assert.equal((await scan(redeem(q, pr))).status, 'ERROR')
assert.equal((await scan(url)).status, 'ERROR')
console.log(
  'PASS exact payout, concurrent claims, grant refusal, invalid and replayed invoices'
)
const fixed = {
  id: atm.id,
  tag: 'withdrawRequest',
  nonce: 'fixed',
  minWithdrawable: '1000',
  maxWithdrawable: '2000',
  defaultDescription: 'fixed'
}
const payload = Object.keys(fixed)
  .sort()
  .map(k => k + '=' + encodeURIComponent(fixed[k]))
  .join('&')
const mac = createHmac('sha256', Buffer.from(key, 'hex'))
  .update(payload)
  .digest('hex')
const raw = await scan(fields.callbackUrl + '?' + payload + '&signature=' + mac)
assert.equal(raw.minWithdrawable, 1000)
assert.equal(raw.maxWithdrawable, 2000)
await command(redeem(raw, await invoice(2)))
assert.equal(await balance(), 1952000)
for (const mode of ['pending', 'uncertain']) {
  const quote = await scan(signed(mode))
  const before = await balance()
  const pay = redeem(quote, await invoice(1950))
  fault(mode)
  assert.equal((await scan(pay)).status, 'ERROR')
  fault('')
  await command('recover')
  await command('recover')
  const id = quote.callback.split('/').pop()
  const audit = await call('/withdrawals/' + id, 'POST', {})
  assert.equal(audit.status, mode === 'pending' ? 'paid' : 'pending')
  assert.equal((await scan(pay)).status, 'ERROR')
  assert.equal((await scan(redeem(quote, await invoice(1950)))).status, 'ERROR')
  assert.equal((await balance()) - before, 1950000)
  assert.equal((await call('/withdrawals', 'GET', undefined, visitor)).total, 0)
  console.log('PASS payment recovery', mode)
}
const cancelled = await scan(signed('close'))
await call(path, 'DELETE')
assert.equal(
  (await scan(redeem(cancelled, await invoice(1950)))).status,
  'ERROR'
)
assert.equal((await call('/bleskomats')).total, 0)
console.log('PASS ATM revocation')
