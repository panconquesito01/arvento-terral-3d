import { test, expect, ready, seekShot } from './helpers'

const SIZES = [[360, 800], [390, 844], [430, 932], [768, 1024], [1024, 768], [1366, 768], [1920, 1080], [2560, 1440]]

for (const [width, height] of SIZES)
  test(`capturas y desbordes ${width}x${height}`, async ({ page }) => {
    test.setTimeout(60000)
    await page.setViewportSize({ width, height })
    await page.goto('/'); await ready(page)
    const dir = `screenshots/${width}x${height}`
    for (let i = 0; i < 7; i++) { await seekShot(page, i); await page.screenshot({ path: `${dir}/plano-${i}.png` }) }
    for (const paint of ['Perla', 'Grafito']) {
      await page.getByRole('radio', { name: paint }).check({ force: true }); await page.waitForTimeout(1500)
      await page.screenshot({ path: `${dir}/${paint.toLowerCase()}.png` })
    }
    await page.locator('#prueba').scrollIntoViewIfNeeded(); await page.waitForTimeout(1200)
    await page.locator('#prueba').screenshot({ path: `${dir}/prueba.png` })
    const report = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      broken: [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src),
    }))
    expect(report).toEqual({ overflow: 0, broken: [] })
  })
