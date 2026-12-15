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

test('dialogue choice: keyboard picks an option, emits choice/made, queue held until then', async ({ page }) => {
  await page.goto(`${LAB}?screen=hud`);
  await page.getByRole('button', { name: 'Choice dialogue' }).click();
  const options = page.locator('.dialogue__option');
  await expect(options).toHaveCount(2, { timeout: 15000 });
  await expect(page.getByText('Where does the shine go?')).toBeVisible();
  // Held: the box stays open well past the normal hold time.
  await page.waitForTimeout(2500);
  await expect(options).toHaveCount(2);
  await expect(options.first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(options.nth(1)).toBeFocused();
  await page.keyboard.press('Enter');
  const log = page.getByTestId('lab-log');
  await expect(log).toContainText('choice/made lab-fork=update');
  await expect(log).toContainText('dialogue/ended lab-choice');
  await expect(page.getByTestId('dialogue')).toBeHidden();
});

test('dialogue choice: mouse click works', async ({ page }) => {
  await page.goto(`${LAB}?screen=hud`);
  await page.getByRole('button', { name: 'Choice dialogue' }).click();
  // The lab panel sits over the dialogue box; collapse it so the mouse can reach the options.
  await page.locator('.lab__collapse').click();
  await page.locator('.dialogue__option', { hasText: 'Back to the archive' }).click({ timeout: 15000 });
  await expect(page.getByTestId('lab-log')).toContainText('choice/made lab-fork=archive');
});

test('settings window traps Tab and restores focus to the opener', async ({ page }) => {
  await page.goto(`${LAB}?screen=pause`);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('gloss-ui')).toHaveAttribute('data-current-screen', 'settings');
  const win = page.locator('section[aria-modal="true"]');
  for (let i = 0; i < 40; i += 1) {
    await page.keyboard.press('Tab');
    expect(await win.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  }
  for (let i = 0; i < 40; i += 1) {
    await page.keyboard.press('Shift+Tab');
    expect(await win.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  }
});

test('title: closing settings returns focus to the Settings button', async ({ page }) => {
  await page.goto(`${LAB}?screen=title`);
  const settings = page.getByTestId('gloss-ui').getByRole('button', { name: 'Settings', exact: true });
  await settings.focus();
  await settings.press('Enter');
  await expect(page.getByTestId('gloss-ui')).toHaveAttribute('data-current-screen', 'settings');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('gloss-ui')).toHaveAttribute('data-current-screen', 'title');
  await expect(settings).toBeFocused();
});

test('keybind capture ignores modifiers and announces swaps', async ({ page }) => {
  await page.goto(`${LAB}?screen=settings`);
  await page.getByRole('tab', { name: 'Controls' }).click();
  const forward = page.locator('.settings__key[data-action="forward"]');
  await forward.click();
  await page.keyboard.press('Shift');
  await page.keyboard.press('Control');
  await expect(forward).toHaveClass(/is-capturing/);
  await page.keyboard.press('KeyS');
  await expect(forward).not.toHaveClass(/is-capturing/);
  await expect(forward).toHaveText('S');
  await expect(page.locator('.settings__key[data-action="back"]')).toHaveText('W');
  await expect(page.getByTestId('settings-live')).toHaveText(/^Swapped with /);
});

test('locked physics rows are focusable and describe the lock', async ({ page }) => {
  await page.goto(`${LAB}?screen=settings`);
  await page.getByRole('tab', { name: 'Physics' }).click();
  const rows = page.getByTestId('physics-row');
  await expect(rows.first()).toHaveAttribute('tabindex', '0');
  await expect(rows.first()).toHaveAttribute('aria-describedby', 'settings-physics-note');
  await expect(page.locator('#settings-physics-note')).toBeAttached();
});

test('photosensitive mode removes animation', async ({ page }) => {
  await page.goto(`${LAB}?screen=settings`);
  await page.getByRole('tab', { name: 'Accessibility' }).click();
  await page.getByLabel('Photosensitive mode').check();
  await page.locator('.lab__btn[data-lab-screen="boot"]').click();
  const orbAnimation = await page.locator('.boot__orb').evaluate((el) => getComputedStyle(el).animationName);
  expect(orbAnimation).toBe('none');
});
