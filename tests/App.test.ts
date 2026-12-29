import { chromium, type Browser, type Page } from 'playwright-core'
import { createServer, type ViteDevServer } from 'vite'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from 'vitest'

// Use an isolated browser profile and a free local port, independent of npm run dev.
let server: ViteDevServer
let browser: Browser
let page: Page

beforeAll(async () => {
  server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false } })
  await server.listen()
  browser = await chromium.launch({ channel: 'chrome' })
}, 30_000)

afterAll(async () => {
  await browser?.close()
  await server?.close()
})

beforeEach(async () => {
  page = await browser.newPage()
  page.setDefaultTimeout(3_000)
  const url = server.resolvedUrls?.local[0]
  if (!url) throw new Error('Vite did not provide a local address for the browser tests.')
  await page.goto(url)
  await page.getByRole('heading', { name: 'Compare two purchases' }).waitFor()
})

afterEach(async () => {
  await page?.close()
})

describe('ETF VGLA annual return after inflation', () => {
  test.each([
    { language: 'en', help: 'How it works', range: '0% to 100%', error: 'Enter an annual return after inflation' },
    { language: 'sk', help: 'Ako to funguje', range: '0 % do 100 %', error: 'Zadajte ročný výnos po zohľadnení inflácie' },
  ])('The $language form, results, formula and help use the full fund name and explain the allowed range', async ({ language, help, range, error }) => {
    await page.getByRole('combobox').selectOption(language)
    const rate = page.locator('.rate input')
    expect(await page.locator('.rate').innerText()).toContain('ETF VGLA')
    expect(await page.locator('.rate').innerText()).toContain(range)
    for (const selector of ['dl', 'thead', '.formula']) {
      expect(await page.locator(selector).textContent()).toContain('ETF VGLA')
    }
    expect(await page.locator('tbody td').nth(3).getAttribute('data-label')).toContain('ETF VGLA')
    await page.getByRole('button', { name: help }).click()
    const instructions = await page.getByRole('dialog').innerText()
    expect(instructions).toContain('ETF VGLA')
    expect(instructions).toContain(range)
    await page.keyboard.press('Escape')
    expect(await rate.getAttribute('min')).toBe('0')
    expect(await rate.getAttribute('max')).toBe('100')
    for (const invalid of ['-0.01', '100.01', '']) {
      await rate.fill(invalid)
      const message = await page.getByRole('status').innerText()
      expect(message).toContain(error)
      expect(message).toContain(range)
      expect(await page.getByRole('table').count()).toBe(0)
    }
    for (const valid of ['0', '4.5', '100']) {
      await rate.fill(valid)
      expect(await rate.evaluate(input => input.checkValidity())).toBe(true)
      expect(await page.getByRole('table').count()).toBe(1)
    }
  })
})

describe('Language selection', () => {
  test('On a narrow screen Slovak results show the year, amounts and replacement shortfall in Slovak', async () => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.getByRole('combobox').selectOption('sk')
    expect(await page.locator('tbody th').first().evaluate(cell =>
      cell.ownerDocument.defaultView?.getComputedStyle(cell, '::before').content)).toContain('Rok')
    expect(await page.locator('body').evaluate(body => body.scrollWidth)).toBeLessThanOrEqual(375)
    await page.getByLabel(/Kúpna cena/).first().fill('1000')
    await page.getByLabel(/Kúpna cena/).last().fill('900')
    await page.getByLabel(/Predajná cena/).first().fill('0')
    await page.getByLabel(/Predajná cena/).last().fill('0')
    await page.getByLabel(/Interval výmeny v rokoch pre Grand Scénic/).fill('1')
    expect(await page.getByRole('status').innerText()).toMatch(/po 1\. roku.*796,00\s€/)
    expect(await page.getByRole('cell', { name: 'Koniec po 1. roku' }).count()).toBe(5)
  })

  test('Switching languages preserves edits and the horizon. Reloading remembers the selected language', async () => {
    const language = page.getByRole('combobox', { name: 'LANGUAGE / JAZYK' })
    await page.getByLabel('Item name').last().fill('Zafira')
    await page.getByLabel(/Annual return/).fill('0')
    await page.getByRole('button', { name: '20 years' }).click()
    await language.selectOption({ label: 'Slovenčina' })
    expect(await page.locator('html').getAttribute('lang')).toBe('sk')
    expect(await page.title()).toContain('Porovnanie')
    expect(await page.getByRole('heading', { name: 'Porovnanie dvoch nákupov' }).count()).toBe(1)
    expect(await page.getByLabel('Názov položky').last().inputValue()).toBe('Zafira')
    expect(await page.getByLabel(/Ročný výnos/).inputValue()).toBe('0')
    expect(await page.getByRole('button', { name: '20 rokov' }).getAttribute('aria-pressed')).toBe('true')
    expect(await page.locator('strong').innerText()).toMatch(/22\s560,00\s€/)
    expect(await page.locator('canvas + div').innerText()).toContain('Dnes')
    expect(await page.locator('tbody td').first().getAttribute('data-label')).toContain('Výdavky')
    await language.selectOption({ label: 'English' })
    expect(await page.locator('strong').innerText()).toBe('€22,560.00')
    await language.selectOption('sk')
    await page.reload()
    await page.getByRole('heading', { name: 'Porovnanie dvoch nákupov' }).waitFor()
  })

  test('Slovak help, missing resale price, invalid interval and equality messages use the selected language', async () => {
    await page.getByRole('combobox').selectOption('sk')
    await page.getByRole('button', { name: 'Ako to funguje' }).click()
    expect(await page.getByRole('dialog').innerText()).toContain('po zohľadnení inflácie')
    await page.getByRole('button', { name: 'Zavrieť' }).click()
    const resale = page.getByLabel(/Predajná cena/).last()
    await resale.fill('')
    expect(await page.getByRole('status').innerText()).toContain('Zadajte predajnú cenu')
    await resale.fill('17100')
    const interval = page.getByLabel('Interval výmeny v rokoch pre Grand Scénic')
    await interval.fill('0')
    expect(await page.getByRole('status').innerText()).toContain('kladné celé číslo')
    await interval.fill('5')
    await page.getByLabel(/Kúpna cena/).last().fill('26990')
    expect(await page.getByRole('status').innerText()).toBe('Obe možnosti sú rovnaké.')
  })
})

describe('Comparison form', () => {
  test('Entering the original Golf and Zafira example shows €45,000 contributed, €61,602.76 invested and €47,602.76 more wealth after 10 years', async () => {
    const [golf, zafira] = await page.getByRole('group').filter({ has: page.getByLabel('Item name') }).all()
    await golf.getByLabel(/Purchase price/).fill('35000')
    await golf.getByLabel(/Resale price/).fill('16000')
    await zafira.getByLabel('Item name').fill('Zafira')
    await zafira.getByLabel(/Purchase price/).fill('9000')
    await zafira.getByLabel(/Resale price/).fill('2000')
    expect(await page.locator('tbody tr').first().getByRole('cell').allTextContents()).toEqual([
      '€54,000.00', '€9,000.00', '€45,000.00', '€61,602.76', '€47,602.76',
    ])
    expect(await page.getByText('ahead with Zafira after 10 years').count()).toBe(1)
  })

  test('A 1.5-year replacement interval blocks results until corrected to a whole year', async () => {
    const interval = page.getByLabel('Golf replacement interval in years')
    await interval.fill('1.5')
    expect(await page.getByRole('status').innerText()).toContain('positive whole number of years')
    expect(await page.getByRole('table').count()).toBe(0)
    await interval.fill('5')
    expect(await page.getByRole('table').count()).toBe(1)
  })

  test('Two different purchases named Golf stay distinguishable as Golf (A) and Golf (B)', async () => {
    await page.getByLabel('Item name').last().fill('Golf')
    const headers = await page.getByRole('columnheader').allTextContents()
    expect(headers[1]).toContain('Golf (A)')
    expect(headers[2]).toContain('Golf (B)')
    expect(await page.getByText('ahead with Golf (B) after 10 years').count()).toBe(1)
  })

  test('The default 10-year result shows both cars, €24,980 contributed and €20,669.58 more wealth with the Grand Scénic', async () => {
    const table = page.getByRole('table')
    const headers = await table.getByRole('columnheader').allTextContents()
    expect(headers[1]).toContain('Golf')
    expect(headers[2]).toContain('Grand Scénic')
    const rows = table.locator('tbody tr')
    expect(await rows.getByRole('rowheader').allTextContents()).toEqual(['10', '20', '30', '50', '100'])
    expect(await rows.first().getByRole('cell').allTextContents()).toEqual([
      '€36,880.00', '€11,900.00', '€24,980.00', '€34,369.58', '€20,669.58',
    ])
    expect(await page.getByText('ahead with Grand Scénic after 10 years').count()).toBe(1)
  })

  test('Selecting 100 years and setting the return to 0% updates the balance. Reset restores 10 years at 4%', async () => {
    const century = page.getByRole('button', { name: '100 years' })
    await century.click()
    expect(await page.locator('strong').innerText()).toBe('€2,130,679.51')
    const rate = page.getByLabel(/Annual return/)
    await rate.fill('0')
    expect(await page.locator('strong').innerText()).toBe('€112,800.00')
    await page.getByRole('button', { name: 'Reset' }).click()
    expect(await rate.inputValue()).toBe('4')
    expect(await page.getByRole('button', { name: '10 years' }).getAttribute('aria-pressed')).toBe('true')
    expect(await page.locator('strong').innerText()).toBe('€20,669.58')
  })

  test('Clearing the Golf resale price hides old results. Entering €0 restores them', async () => {
    const resale = page.getByLabel(/Resale price/).first()
    await resale.fill('')
    expect(await page.getByRole('status').innerText()).toContain('Enter the resale price for Golf')
    expect(await page.getByRole('table').count()).toBe(0)
    await resale.fill('0')
    expect(await page.locator('strong').innerText()).toBe('€58,574.35')
  })

  test('Identical options show only the equality message and skip the results table', async () => {
    await page.getByLabel(/Purchase price/).last().fill('26990')
    await page.getByLabel(/Resale price/).last().fill('17100')
    await page.getByLabel(/Grand Scénic replacement interval/).fill('5')
    expect(await page.getByRole('status').innerText()).toBe('Both options are equal.')
    expect(await page.getByRole('table').count()).toBe(0)
  })

  test('A €796 shortfall after year 1 disables every later horizon and hides future balances', async () => {
    const prices = page.getByLabel(/Purchase price/)
    const resale = page.getByLabel(/Resale price/)
    await prices.first().fill('1000')
    await prices.last().fill('900')
    await resale.first().fill('0')
    await resale.last().fill('0')
    await page.getByLabel(/Golf replacement interval/).fill('3')
    await page.getByLabel(/Grand Scénic replacement interval/).fill('1')
    expect(await page.getByRole('status').innerText()).toContain('year 1. The investment was €796.00 short')
    expect(await page.locator('button:disabled').count()).toBe(5)
    expect(await page.getByRole('cell', { name: 'Stopped after year 1' }).count()).toBe(5)
  })
})
