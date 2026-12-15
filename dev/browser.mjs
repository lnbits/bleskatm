import assert from 'node:assert/strict'
import {createRequire} from 'node:module'

export async function screens({base, core, owner, original, conf, call}) {
  const {chromium} = createRequire(core + '/package.json')('playwright')
  const browser = await chromium.launch()
  try {
    for (const width of [1440, 390])
      for (const dark of [false, true])
        for (const prior of original ? [true, false] : [false]) {
          const ctx = await browser.newContext({
            viewport: {width, height: width === 390 ? 844 : 960},
            timezoneId: 'UTC'
          })
          const errors = []
          const page = await ctx.newPage()
          page.setDefaultTimeout(15000)
          page.on('pageerror', e => errors.push(e.message))
          page.on('console', m => {
            if (
              m.type() === 'error' ||
              /content security policy/i.test(m.text())
            )
              errors.push(m.text().slice(0, 120))
          })
          await page.addInitScript(() => {
            if (window === window.top && location.protocol === 'http:')
              localStorage.setItem('lnbits.disclaimerShown', 'true')
          })
          await ctx.addCookies([
            {name: 'cookie_access_token', value: owner, url: base},
            {name: 'is_lnbits_user_authorized', value: 'true', url: base}
          ])
          const root = prior ? '/bleskomat/' : '/ext/bleskatm'
          const name =
            (prior ? 'original' : 'bleskatm') +
            '-' +
            width +
            '-' +
            (dark ? 'dark' : 'light')
          const capture = async view => {
            await page.waitForTimeout(380)
            await page.screenshot({path: 'dist/' + name + '-' + view + '.png'})
          }
          try {
            await page.goto(base + root + '?dark=' + dark)
            const frame = prior
              ? page
              : page.frameLocator('iframe.wasm-extension-frame')
            await frame.getByText('Station ATM', {exact: true}).waitFor()
            await frame
              .locator(dark ? 'body.body--dark' : 'body.body--light')
              .waitFor()
            await capture('admin')
            await frame.getByText('Setup guide', {exact: true}).click()
            await frame
              .getByText('Connect Your Bleskomat ATM', {exact: true})
              .waitFor()
            await capture('guide')
            await frame.getByText('Setup guide', {exact: true}).click()
            await frame.getByRole('button', {name: 'Add Bleskomat'}).click()
            const dialog = frame.locator('.q-dialog')
            await dialog.getByLabel('Name *').waitFor()
            await capture('form')
            if (!prior && width === 1440 && !dark) {
              await dialog.locator('.q-select').first().click()
              await frame.getByRole('option', {name: 'LNbits wallet'}).click()
              await dialog.getByLabel('Name *').fill('Test device')
              await dialog.getByRole('button', {name: 'Add Bleskomat'}).click()
              await frame.getByText('Test device', {exact: true}).waitFor()
              const row = frame
                .locator('tbody tr')
                .filter({hasText: 'Test device'})
              await row.getByRole('button', {name: 'Edit', exact: true}).click()
              await dialog.getByLabel('Name *').fill('Spare')
              await dialog
                .getByRole('button', {name: 'Update Bleskomat'})
                .click()
              const spare = frame.locator('tbody tr').filter({hasText: 'Spare'})
              await spare
                .getByRole('button', {name: 'Delete', exact: true})
                .click()
              await frame.getByRole('button', {name: 'OK', exact: true}).click()
              await spare.waitFor({state: 'hidden'})
              assert.equal((await call('/bleskomats')).total, 1)
              const popup = ctx.waitForEvent('page')
              await frame
                .getByRole('button', {name: 'Export configuration'})
                .click()
              await page.getByRole('button', {name: 'Open New Tab'}).click()
              const tab = await popup
              await tab.waitForLoadState()
              assert.ok(tab.url().endsWith('/bleskomat.conf'))
              assert.ok((await tab.locator('body').innerText()).trim() === conf)
              await tab.close()
              console.log(
                'PASS device creation, edit, deletion and exact authenticated SD configuration'
              )
            } else
              await dialog
                .getByRole('button', {name: 'Cancel', exact: true})
                .click()
            if (!prior) assert.deepEqual(errors, [])
            console.log('PASS', name)
          } catch (e) {
            if (!prior)
              console.error(
                'Browser errors',
                errors.map(m => m.replace(/[a-zA-Z0-9._-]{16,}/g, '[redacted]'))
              )
            throw e
          } finally {
            await ctx.close()
          }
        }
  } finally {
    await browser.close()
  }
}
