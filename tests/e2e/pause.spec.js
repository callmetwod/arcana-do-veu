import { expect, test } from '@playwright/test';

test('a pausa mostra os atributos e os volumes mudam separados', async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem('arcana-veu-v1', JSON.stringify({ tutorial: true, eco: 2, calm: false })),
  );
  await page.goto('/?test');
  await page.getByRole('button', { name: 'Atravessar o Véu' }).tap();
  await page.locator('[data-map="1"]').tap();
  await page.locator('[data-id=celeste]').tap();
  await page.locator('[data-a=go]').tap();
  await page.locator('[data-id=mare]').tap();
  await expect(page.locator('#screen')).toBeHidden();
  await page
    .getByRole('button', { name: 'Pular tutorial' })
    .tap({ trial: false, timeout: 3000 })
    .catch(() => {});
  await page
    .getByRole('button', { name: 'Quero saber' })
    .tap({ timeout: 3000 })
    .catch(() => {});
  await page.keyboard.press('Escape');
  await expect(page.locator('.stats')).toContainText('Ataques por segundo');
  await page.screenshot({ path: '/home/claude/shots/pausa.png' });
  await page.locator('[data-vol=musicVol]').fill('40');
  await page.locator('[data-vol=sfxVol]').fill('160');
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('arcana-veu-v1')));
  expect([save.musicVol, save.sfxVol]).toEqual([40, 160]);
  await page.locator('[data-vol=sfxVol]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: '/home/claude/shots/pausa2.png' });
});
