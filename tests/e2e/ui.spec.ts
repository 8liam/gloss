import { expect, test, type Page } from '@playwright/test';

const LAB = '/ui-lab.html';

// New headless mode. The separate headless-shell build hangs on screenshots and
// stalls actionability checks on this macOS host.
test.use({ channel: 'chromium' });

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('requestfailed', (request) => errors.push(`request failed: ${request.url()}`));
  return errors;
}

test('ui-lab loads every screen with no console errors', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto(`${LAB}?screen=boot`);
  await expect(page.getByTestId('gloss-ui')).toBeVisible();
  for (const screen of ['title', 'settings', 'hud', 'pause', 'photo', 'credits', 'credits-flat', 'boot']) {
    await page.locator(`.lab__btn[data-lab-screen="${screen}"]`).click();
    await expect(page.getByTestId('gloss-ui')).toHaveAttribute('data-current-screen', screen);
  }
  await page.evaluate(() => document.fonts.ready);
  expect(errors).toEqual([]);
});

test('boot prompt offers "Allow" twice and either one continues', async ({ page }) => {
  await page.goto(`${LAB}?screen=boot&fast`);
  const allow = page.getByRole('button', { name: 'Allow', exact: true });
  await expect(allow).toHaveCount(2);
  await expect(page.getByText('Do you want to allow GLOSS to make changes to your afternoon?')).toBeVisible();
  await allow.nth(1).click();
  await expect(page.getByTestId('gloss-ui')).toHaveAttribute('data-current-screen', 'title');
});

test('boot is skippable once it has been seen', async ({ page }) => {
  await page.goto(`${LAB}?screen=boot&fast`);
  await page.getByRole('button', { name: 'Allow', exact: true }).first().click();
  await page.goto(`${LAB}?screen=boot`);
  await page.getByRole('button', { name: 'Skip' }).click();
  await expect(page.getByTestId('gloss-ui')).toHaveAttribute('data-current-screen', 'title');
});

test('settings physics rows are locked', async ({ page }) => {
  await page.goto(`${LAB}?screen=settings`);
  await page.getByRole('tab', { name: 'Physics' }).click();
  const rows = page.getByTestId('physics-row');
  await expect(rows).toHaveCount(8);
  const inputs = rows.locator('input');
  const count = await inputs.count();
  expect(count).toBe(8);
  for (let i = 0; i < count; i += 1) await expect(inputs.nth(i)).toBeDisabled();
});

test('settings persist across reloads', async ({ page }) => {
  await page.goto(`${LAB}?screen=settings`);
  await page.getByRole('tab', { name: 'Accessibility' }).click();
  await page.getByLabel('Photosensitive mode').check();
  await page.reload();
  await page.getByRole('tab', { name: 'Accessibility' }).click();
  await expect(page.getByLabel('Photosensitive mode')).toBeChecked();
  await expect(page.getByTestId('gloss-ui')).toHaveClass(/ui-photosensitive/);
});

test('keybinds rebind by capture', async ({ page }) => {
  await page.goto(`${LAB}?screen=settings`);
  await page.getByRole('tab', { name: 'Controls' }).click();
  const jump = page.locator('.settings__key[data-action="jump"]');
  await jump.click();
  await page.keyboard.press('KeyF');
  await expect(jump).toHaveText('F');
});

test('pause Minimize makes Pip talk, and escalates', async ({ page }) => {
  await page.goto(`${LAB}?screen=pause`);
  const bubble = page.getByTestId('pip-bubble');
  await expect(bubble).toBeHidden();
  const minimize = page.getByRole('button', { name: 'Minimize', exact: true });
  await minimize.click();
  await expect(bubble).toBeVisible();
  const first = await bubble.innerText();
  await minimize.click();
  await expect(bubble).not.toHaveText(first);
});

test('menus are keyboard navigable', async ({ page }) => {
  await page.goto(`${LAB}?screen=pause`);
  await expect(page.getByRole('button', { name: 'Resume' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByTestId('gloss-ui').getByRole('button', { name: 'Settings' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('gloss-ui')).toHaveAttribute('data-current-screen', 'settings');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('gloss-ui')).toHaveAttribute('data-current-screen', 'pause');
});
