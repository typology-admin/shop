import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const ARTIFACTS = '/opt/cursor/artifacts';
const MOBILE = { width: 390, height: 844 };
const DESKTOP = { width: 1280, height: 800 };

mkdirSync(ARTIFACTS, { recursive: true });

async function prepare(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('typology-cookie-consent-v1', 'essential');
  });
}

function box(locator: Awaited<ReturnType<Page['locator']>>) {
  return locator.boundingBox();
}

function gapBelow(topBox: { y: number; height: number }, bottomBox: { y: number }) {
  return bottomBox.y - (topBox.y + topBox.height);
}

function overlaps(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

test.describe('chrome layout', () => {
  test('mobile logged-out: rail clears hamburger and about does not cover sign in', async ({
    page,
  }) => {
    await prepare(page);
    await page.setViewportSize(MOBILE);
    await page.goto('/?e2eSignIn=1');
    await expect(page.locator('.site-chrome .chrome-menu-toggle')).toBeVisible();

    const hamburger = page.locator('.site-chrome .chrome-menu-toggle');
    const rail = page.locator('.scroll-rail');
    await expect(rail).toBeAttached();

    const hamburgerBox = await box(hamburger);
    const railBox = await box(rail);
    expect(hamburgerBox).toBeTruthy();
    expect(railBox).toBeTruthy();
    expect(gapBelow(hamburgerBox!, railBox!)).toBeGreaterThanOrEqual(24);

    await page.screenshot({
      path: path.join(ARTIFACTS, 'chrome-mobile-logged-out.png'),
      fullPage: false,
    });

    await hamburger.click();
    const actions = page.locator('.chrome-actions.is-open');
    await expect(actions).toBeVisible();
    await actions.locator('.chrome-contact > .chrome-pill').click();
    const about = page.locator('.chrome-about-menu');
    await expect(about).toBeVisible();
    await expect(about).toHaveCSS('position', 'static');
    await expect(about).toHaveCSS('text-align', 'left');
    await expect(about.locator('p').first()).toHaveCSS('text-align', 'left');
    await expect(about.locator('.chrome-about-legal')).toHaveCSS('text-align', 'left');

    const aboutBox = await box(about);
    const actionsBox = await box(actions);
    expect(aboutBox).toBeTruthy();
    expect(actionsBox).toBeTruthy();
    expect(actionsBox!.y + actionsBox!.height).toBeGreaterThanOrEqual(aboutBox!.y + aboutBox!.height - 1);

    const signIn = actions.locator('a.chrome-pill[href="/login"]');
    if ((await signIn.count()) > 0) {
      await expect(signIn).toBeVisible();
      const signInBox = await box(signIn);
      expect(signInBox).toBeTruthy();
      expect(overlaps(aboutBox!, signInBox!)).toBe(false);
      expect(signInBox!.y).toBeGreaterThan(aboutBox!.y + aboutBox!.height - 1);
    }

    await page.screenshot({
      path: path.join(ARTIFACTS, 'chrome-mobile-logged-out-about.png'),
      fullPage: false,
    });
  });

  test('mobile logged-in: single-row header and rail clears it', async ({ page }) => {
    await prepare(page);
    await page.setViewportSize(MOBILE);
    await page.goto('/?e2eSignedIn=1');
    const header = page.locator('header.account-bar');
    await expect(header).toBeVisible();
    await expect(header.locator('.admin-tabs a', { hasText: 'home' })).toBeVisible();
    await expect(header.locator('.admin-tabs a', { hasText: 'boards' })).toBeVisible();
    await expect(header.locator('.chrome-menu-toggle')).toBeVisible();
    await expect(header.locator('.account-menu-trigger')).toBeVisible();

    const headerBox = await box(header);
    expect(headerBox).toBeTruthy();
    expect(headerBox!.height).toBeLessThanOrEqual(56);

    const extras = header.locator('.admin-bar-extras');
    await expect(extras.locator('.chrome-search-toggle')).toHaveCount(1);
    await expect(extras).toBeHidden();

    const rail = page.locator('.scroll-rail');
    const railBox = await box(rail);
    expect(railBox).toBeTruthy();
    expect(gapBelow(headerBox!, railBox!)).toBeGreaterThanOrEqual(24);

    await page.screenshot({
      path: path.join(ARTIFACTS, 'chrome-mobile-logged-in.png'),
      fullPage: false,
    });

    await header.locator('.chrome-menu-toggle').click();
    await expect(extras).toBeVisible();
    await expect(extras.locator('.chrome-search-toggle')).toBeVisible();
    await expect(extras.locator('.chrome-pill', { hasText: 'about' })).toBeVisible();

    const headerAfter = await box(header);
    expect(headerAfter!.height).toBeLessThanOrEqual(56);

    await page.screenshot({
      path: path.join(ARTIFACTS, 'chrome-mobile-logged-in-menu.png'),
      fullPage: false,
    });
  });

  test('desktop logged-out: rail stays below chrome', async ({ page }) => {
    await prepare(page);
    await page.setViewportSize(DESKTOP);
    await page.goto('/');
    await expect(page.locator('.site-chrome .chrome-menu-toggle')).toBeHidden();
    await expect(page.locator('.chrome-actions .chrome-search-toggle')).toBeVisible();

    const search = page.locator('.chrome-actions .chrome-search-toggle');
    const rail = page.locator('.scroll-rail');
    const searchBox = await box(search);
    const railBox = await box(rail);
    expect(searchBox).toBeTruthy();
    expect(railBox).toBeTruthy();
    expect(gapBelow(searchBox!, railBox!)).toBeGreaterThanOrEqual(12);

    await page.screenshot({
      path: path.join(ARTIFACTS, 'chrome-desktop-logged-out.png'),
      fullPage: false,
    });
  });

  test('desktop logged-in: single-row header, extras inline, rail below bar', async ({
    page,
  }) => {
    await prepare(page);
    await page.setViewportSize(DESKTOP);
    await page.goto('/?e2eSignedIn=1');
    const header = page.locator('header.account-bar');
    await expect(header).toBeVisible();
    await expect(header.locator('.chrome-menu-toggle')).toBeHidden();
    await expect(header.locator('.admin-bar-extras .chrome-search-toggle')).toBeVisible();
    await expect(header.locator('.admin-bar-extras .chrome-pill', { hasText: 'about' })).toBeVisible();

    const headerBox = await box(header);
    expect(headerBox).toBeTruthy();
    expect(headerBox!.height).toBeLessThanOrEqual(56);

    const rail = page.locator('.scroll-rail');
    const railBox = await box(rail);
    expect(railBox).toBeTruthy();
    expect(gapBelow(headerBox!, railBox!)).toBeGreaterThanOrEqual(16);

    await page.screenshot({
      path: path.join(ARTIFACTS, 'chrome-desktop-logged-in.png'),
      fullPage: false,
    });
  });
});
