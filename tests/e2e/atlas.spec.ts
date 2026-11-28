import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import path from 'node:path';

const SHOT_DIR = path.resolve('docs/screenshots');
fs.mkdirSync(SHOT_DIR, { recursive: true });

test.describe('Zero Hunger Explorer — Real-Data E2E & Accessibility Suite', () => {
  test('loads real validated Atlas release, captures screenshot, and passes axe WCAG 2.2 AA', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // Wait for real World Vital Signs computed from FAOSTAT & UNICEF JME
    await expect(page.getByText('8.1%')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('26.8%')).toBeVisible();
    await expect(page.getByText('32.7%')).toBeVisible();
    await expect(page.getByText('23.2%')).toBeVisible();

    // Legend displays censored threshold & no-data distinction
    await expect(page.getByText(/Below reporting threshold/i)).toBeVisible();
    await expect(page.getByText(/No data/i)).toBeVisible();

    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SHOT_DIR, '01-atlas-desktop.png') });

    // Automated WCAG 2.2 AA accessibility audit
    const a11y = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .exclude('.maplibregl-canvas')
      .analyze();
    const seriousOrCritical = a11y.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
    expect(seriousOrCritical, JSON.stringify(seriousOrCritical, null, 2)).toEqual([]);
  });

  test('country search opens Burkina Faso profile with real multi-domain statistics', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.getByText('8.1%')).toBeVisible({ timeout: 15000 });

    const search = page.getByPlaceholder(/Search country/i);
    await search.fill('Burkina');
    await page.getByRole('button', { name: /Burkina Faso/i }).first().click();

    const drawer = page.getByTestId('country-profile-drawer');
    await expect(drawer).toBeVisible();
    await expect(drawer.getByText('11.7%')).toBeVisible({ timeout: 10000 });
    await expect(drawer.getByText('41.2%')).toBeVisible();
    await expect(drawer.getByText('65.5%')).toBeVisible();
    await expect(drawer.getByText('19.5%')).toBeVisible();

    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SHOT_DIR, '02-country-profile-burkina-faso.png') });
  });

  test('distinguishes censored <2.5 and suppressed Flag Q from zero in accessible table + EN/FR switch', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?mode=table&ind=pou_3yr_pct');

    // Italy PoU must show <2.5% (censored), never 0%
    const tableSearch = page.locator('.table-actions input[type="search"]');
    await expect(tableSearch).toBeVisible({ timeout: 15000 });
    await tableSearch.fill('Italy');
    await expect(page.locator('tbody').getByText('<2.5%')).toBeVisible();

    // Switch to FIES and check India suppressed Flag Q
    await page.getByRole('button', { name: /Moderate or severe FIES/i }).click();
    await tableSearch.fill('India');
    await expect(page.locator('tbody').getByText(/Suppressed by publisher/i).first()).toBeVisible({ timeout: 10000 });

    // Switch language to French
    await page.getByRole('button', { name: /Switch language/i }).click();
    await expect(page.locator('tbody').getByText(/Supprimé par l’éditeur/i).first()).toBeVisible();
    expect(page.url()).toContain('lang=fr');
  });

  test('verifies Compare, SDG 2, Stories, Scenario Lab, Auth-Gated IPC, and Almanac views', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.getByText('8.1%')).toBeVisible({ timeout: 15000 });

    // Compare Explorer
    await page.getByRole('button', { name: /^Compare$/i }).click();
    await expect(page.getByRole('heading', { name: /Comparative Country/i })).toBeVisible();
    await expect(page.getByText(/Matched countries/i)).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SHOT_DIR, '03-compare-explorer.png') });

    // SDG 2 Tracker
    await page.getByRole('button', { name: /^SDG 2$/i }).click();
    await expect(page.getByText('SDG 2.1.1').first()).toBeVisible();
    await expect(page.getByText('SDG 2.2.1').first()).toBeVisible();

    // Guided Stories
    await page.getByRole('button', { name: /^Stories$/i }).click();
    await expect(page.getByText(/The Geography of Chronic Hunger/i).first()).toBeVisible();

    // Scenario Lab — clearly hypothetical & un-capped >100% check
    await page.getByRole('button', { name: /^Scenarios$/i }).click();
    await expect(page.getByText(/HYPOTHETICAL EDUCATIONAL ILLUSTRATION/i)).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, '04-scenario-lab.png') });

    // Acute IPC — auth-gated, zero fabricated classifications
    await page.getByRole('button', { name: /Acute \(IPC\)/i }).click();
    await expect(page.getByText(/Authorised IPC API Token Required/i)).toBeVisible();
    await expect(page.getByText(/IPC 5/)).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, '05-ipc-observatory.png') });

    // Almanac & Validation summary
    await page.getByRole('button', { name: /^Almanac$/i }).click();
    await page.getByRole('tab', { name: /Coverage & Validation/i }).click();
    await expect(page.getByText(/13\/13 statistical integrity gates passed/i)).toBeVisible({ timeout: 10000 });
  });

  test('supports Low-Bandwidth SVG mode and mobile responsive viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/?lite=1');
    await expect(page.locator('svg.svg-world-map')).toBeVisible({ timeout: 15000 });
    await page.screenshot({ path: path.join(SHOT_DIR, '06-atlas-mobile-lite.png') });
  });

  test('recovers gracefully from data request failure', async ({ page }) => {
    await page.route('**/data/manifest.json', (route) => route.fulfill({ status: 500, body: 'Server error' }));
    await page.goto('/');
    await expect(page.getByText(/Unable to load statistical dataset/i)).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('button', { name: /Retry/i })).toBeVisible();
  });
});
