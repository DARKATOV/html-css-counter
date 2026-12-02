import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('keep')) localStorage.clear()
  })
  page.on('dialog', (dialog) => dialog.accept())
  await page.goto('/')
})

test('counts with buttons and keyboard', async ({ page }) => {
  const output = page.locator('#value')
  await page.getByRole('button', { name: 'Sumar 1' }).click()
  await page.getByRole('button', { name: 'Sumar 1' }).click()
  await expect(output).toHaveText('2')
  await page.keyboard.press('ArrowDown')
  await expect(output).toHaveText('1')
  await page.keyboard.press('Control+z')
  await expect(output).toHaveText('2')
  await page.keyboard.press('0')
  await expect(output).toHaveText('0')
  await expect(page.getByRole('button', { name: 'Restar 1' })).toBeDisabled()
})

test('uses steps and negative numbers', async ({ page }) => {
  await page.getByRole('button', { name: '±100' }).click()
  await page.keyboard.press('+')
  await expect(page.locator('#value')).toHaveText('100')
  await page.getByLabel('Permitir negativos').check()
  await page.keyboard.press('-')
  await page.keyboard.press('-')
  await expect(page.locator('#value')).toHaveText('-100')
})

test('manages several named counters', async ({ page }) => {
  await page.locator('#name').fill('Cafés')
  await page.locator('#name').press('Enter')
  await page.keyboard.press('+')
  await page.getByRole('button', { name: 'Añadir contador' }).click()
  await page.locator('#name').fill('Vueltas')
  await page.locator('#name').press('Enter')
  const tabs = page.getByRole('tab')
  await expect(tabs).toHaveCount(2)
  await expect(tabs.nth(0)).toContainText('Cafés1')
  await tabs.nth(0).click()
  await expect(page.locator('#value')).toHaveText('1')
  await page.getByRole('button', { name: 'Borrar contador' }).click()
  await expect(tabs).toHaveCount(1)
  await expect(tabs.first()).toContainText('Vueltas')
})

test('remembers counters after a reload', async ({ page }) => {
  await page.evaluate(() => sessionStorage.setItem('keep', '1'))
  await page.keyboard.press('+')
  await page.keyboard.press('+')
  await page.reload()
  await expect(page.locator('#value')).toHaveText('2')
})

test('fits small screens', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Añadir contador' }).click()
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(0)
})
