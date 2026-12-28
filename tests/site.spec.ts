import AxeBuilder from '@axe-core/playwright'
import { test, expect, ready, seekShot, revealAll, jump } from './helpers'

test('la navegación lleva a cada sección', async ({ page }) => {
  await page.goto('/')
  for (const [name, id] of [['Cifras', 'cifras'], ['Detalle', 'detalle'], ['Pintura', 'pintura'], ['Pedir prueba', 'prueba']]) {
    await jump(page, 0)
    await page.getByRole('navigation').getByRole('link', { name, exact: true }).click()
    await expect(page).toHaveURL(new RegExp(`#${id}$`))
    await expect.poll(() => page.locator(`#${id}`).evaluate((e) => Math.abs(e.getBoundingClientRect().top)), { timeout: 8000 }).toBeLessThan(4)
  }
})

test('el menú móvil abre, cierra con Escape y navega', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const button = page.getByRole('button', { name: 'Menú' })
  await button.click()
  await expect(page.getByRole('navigation')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('navigation')).toBeHidden()
  await button.click()
  await page.getByRole('link', { name: 'Pintura', exact: true }).click()
  await expect(page.getByRole('navigation')).toBeHidden()
  await expect(page.locator('#pintura')).toBeInViewport()
})

test('el scroll mueve la cámara en ambos sentidos', async ({ page }) => {
  await page.goto('/'); await ready(page)
  const film = page.locator('[data-film]')
  const shot = () => page.locator('canvas').screenshot()
  await seekShot(page, 0)
  const first = await shot()
  for (const [i, id] of [[1, 'detalle'], [3, 'velocidad'], [6, 'pintura']] as const) {
    await seekShot(page, i)
    await expect(film).toHaveAttribute('data-active', id)
    expect((await shot()).equals(first)).toBe(false)
  }
  await seekShot(page, 0)
  await expect(film).toHaveAttribute('data-active', 'inicio')
  await expect(page.locator('[data-word]')).toHaveCSS('opacity', '1')
})

test('sin WebGL se ven las imágenes fijas y el texto', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null })
  page.on('console', () => {})
  await page.goto('/'); await page.waitForTimeout(2500)
  await seekShot(page, 5)
  await expect(page.locator('[data-poster]')).toHaveAttribute('src', /zaga-d/)
  await expect(page.locator('[data-poster]')).toHaveCSS('opacity', '1')
  await expect(page.getByRole('heading', { name: 'Así lo verá casi todo el mundo.' })).toBeVisible()
})

test('el coche gira con los botones y arrastrando', async ({ page }) => {
  await page.goto('/'); await ready(page); await seekShot(page, 6); await page.waitForTimeout(500)
  const clip = { x: 700, y: 200, width: 400, height: 350 }
  const a = await page.screenshot({ clip })
  await page.getByRole('button', { name: 'Girar a la derecha' }).click(); await page.waitForTimeout(1200)
  const b = await page.screenshot({ clip })
  expect(b.equals(a)).toBe(false)
  await page.mouse.move(900, 350); await page.mouse.down(); await page.mouse.move(700, 350, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(1200)
  expect((await page.screenshot({ clip })).equals(b)).toBe(false)
})

test('formulario: errores, corrección y éxito sin enviar datos', async ({ page }) => {
  await page.goto('/#prueba')
  const posts: string[] = []
  page.on('request', (r) => { if (r.method() !== 'GET') posts.push(r.url()) })
  await page.getByRole('button', { name: /Pedir prueba en/ }).click()
  await expect(page.locator('[id$=-error]')).toHaveCount(4)
  await expect(page.getByLabel('Nombre')).toBeFocused()
  await page.getByLabel('Nombre').fill('Ana')
  await page.getByLabel('Correo').fill('ana@mal')
  await page.getByLabel('Ciudad').selectOption('Bilbao')
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: /Pedir prueba en/ }).click()
  await expect(page.locator('[id$=-error]')).toHaveCount(1)
  await expect(page.getByLabel('Correo')).toBeFocused()
  await page.getByLabel('Correo').fill('ana@ejemplo.com')
  await page.getByRole('button', { name: /Pedir prueba en/ }).click()
  await expect(page.getByRole('status')).toContainText('Todo correcto, Ana')
  expect(posts).toEqual([])
})

test('la pintura se elige con teclado y cambia sala y formulario', async ({ page }) => {
  await page.goto('/#pintura')
  const sala = page.locator('.sala')
  const before = await sala.evaluate((e) => getComputedStyle(e).backgroundColor)
  await page.getByRole('radio', { name: 'Carmín' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(sala).toHaveAttribute('data-pintura', 'perla')
  await expect(page.getByRole('button', { name: 'Pedir prueba en perla' })).toBeVisible()
  await expect.poll(() => sala.evaluate((e) => getComputedStyle(e).backgroundColor)).not.toBe(before)
})

test('componentes React Bits: SplitText, CountUp y Magnet', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('Terral')
  const cta = page.getByRole('link', { name: 'Pedir una prueba' })
  const x0 = (await cta.boundingBox())!
  await page.mouse.move(x0.x + x0.width + 20, x0.y + x0.height / 2)
  await expect.poll(async () => (await cta.boundingBox())!.x).toBeGreaterThan(x0.x + 2)
  await seekShot(page, 2)
  await expect(page.locator('[data-caption] .sr-only').filter({ hasText: /^[\d.]+$/ })).toHaveText(['612', '334', '1.290'])
})

test('movimiento reducido: sin film anclado, con todo el contenido', async ({ browser }) => {
  const page = await (await browser.newContext({ reducedMotion: 'reduce' })).newPage()
  await page.goto('http://127.0.0.1:4317/')
  await expect(page.locator('[data-film=still]')).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(0)
  for (const t of ['Mira de frente.', 'Así lo verá casi todo el mundo.']) await expect(page.getByRole('heading', { name: t })).toBeVisible()
  await expect(page.locator('[data-film] .sr-only').filter({ hasText: /^[\d.]+$/ })).toHaveText(['612', '334', '1.290'])
})

test('teclado: enlace de salto y foco visible', async ({ page }) => {
  await page.goto('/')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Saltar al contenido' })).toBeFocused()
  await page.keyboard.press('Tab')
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle)
  expect(outline).toBe('solid')
})

for (const paint of ['Carmín', 'Perla', 'Grafito'])
  for (const width of [390, 1366])
    test(`axe WCAG AA: ${paint} a ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 820 })
      await page.goto('/')
      await revealAll(page)
      await page.getByRole('radio', { name: paint }).check({ force: true })
      await page.getByRole('button', { name: /Pedir prueba en/ }).click()
      await page.waitForTimeout(1300)
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze()
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([])
    })
