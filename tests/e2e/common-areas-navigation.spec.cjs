const {test,expect}=require('@playwright/test');
const {randomBytes}=require('node:crypto');

test('Core, Alanlarım and Settings links preserve the note, history and narrow layout',async({page})=>{
  const scope=randomBytes(12).toString('hex');
  await page.setViewportSize({width:320,height:640});
  await page.goto(`/runs/${scope}/index.html`);
  await expect.poll(()=>page.evaluate(()=>TodayStartup.getStatus().phase)).toBe('ready');
  await page.locator('#btnStart').click();
  await expect.poll(()=>page.evaluate(()=>TodayRouter.getState().route)).toBe('pick');
  const note='Sentetik ortak gezinme notu';
  await page.locator('#note').fill(note);
  await page.locator('#btnSettingsFromPick').click();
  await expect.poll(()=>page.evaluate(()=>TodayRouter.getState().route)).toBe('settings');
  await page.locator('[data-settings-route="settingsSecurity"]').click();
  await expect(page.locator('#btnBackupLaunch')).toBeVisible();
  await page.locator('#settingsSecurityPane [data-settings-back]').click();
  await page.goBack();
  await expect.poll(()=>page.evaluate(()=>TodayRouter.getState().route)).toBe('pick');
  await page.locator('#btnHomeFromPick').click();
  await expect.poll(()=>page.evaluate(()=>TodayRouter.getState().route)).toBe('modules');
  await page.locator('#btnSettingsFromModules').click();
  await expect.poll(()=>page.evaluate(()=>TodayRouter.getState().route)).toBe('settings');
  await page.goBack();
  await expect.poll(()=>page.evaluate(()=>TodayRouter.getState().route)).toBe('modules');
  await page.goForward();
  await expect.poll(()=>page.evaluate(()=>TodayRouter.getState().route)).toBe('settings');
  await page.locator('#btnCoreFromSettings').click();
  await expect.poll(()=>page.evaluate(()=>TodayRouter.getState().route)).toBe('pick');
  await expect(page.locator('#note')).toHaveValue(note);
  await page.locator('#btnCalendar').click();
  await expect.poll(()=>page.evaluate(()=>TodayRouter.getState().route)).toBe('calendar');
  await page.locator('#btnOpenSettings').click();
  await expect.poll(()=>page.evaluate(()=>TodayRouter.getState().route)).toBe('settings');
  await page.locator('#btnModulesFromSettings').click();
  await expect.poll(()=>page.evaluate(()=>TodayRouter.getState().route)).toBe('modules');
  await page.evaluate(()=>{document.documentElement.style.fontSize='200%';});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('settings has four separate categories with working back and persistent preferences', async ({ page }) => {
  const scope = randomBytes(12).toString('hex');
  await page.goto(`/runs/${scope}/index.html`);
  await expect.poll(() => page.evaluate(() => TodayStartup.getStatus().phase)).toBe('ready');
  await page.locator('#btnStart').click();
  await page.locator('#btnSettingsFromPick').click();
  const menu = page.locator('#settingsCards');
  await expect(menu.locator('strong')).toHaveText(['İstatistik', 'Ayarlar', 'Güvenlik ve Gizlilik', 'Kişisel Öneri']);
  await menu.locator('[data-settings-route="settingsGeneral"]').click();
  await expect(menu).toBeHidden();
  await expect(page.locator('#settingsGeneralTitle')).toBeFocused();
  await page.locator('#themeSelect').selectOption('dark');
  await page.goBack();
  await expect(menu).toBeVisible();
  for (const [route, target, back] of [
    ['settingsStatistics', '#chart', '#settingsStatisticsBack'],
    ['settingsSecurity', '#todaySecuritySettings', '#settingsSecurityPane [data-settings-back]'],
    ['settingsSuggestions', '#aiContextPanel', '#settingsSuggestionsPane [data-settings-back]']
  ]) {
    await menu.locator(`[data-settings-route="${route}"]`).click();
    await expect(page.locator(target)).toBeVisible();
    await page.locator(back).click();
    await expect(menu).toBeVisible();
  }
  await menu.locator('[data-settings-route="settingsGeneral"]').click();
  await expect(page.locator('#themeSelect')).toHaveValue('dark');
});

test('browser Back returns keyboard focus to the settings menu after opening general settings', async ({ page }) => {
  const scope = randomBytes(12).toString('hex');
  await page.goto(`/runs/${scope}/index.html`);
  await expect.poll(() => page.evaluate(() => TodayStartup.getStatus().phase)).toBe('ready');
  await page.locator('#btnStart').press('Enter');
  await page.locator('#btnSettingsFromPick').press('Enter');
  await page.locator('#settingsCards [data-settings-route="settingsGeneral"]').press('Enter');
  await expect(page.locator('#settingsGeneralTitle')).toBeFocused();

  await page.goBack();
  await expect(page.locator('#settingsCards')).toBeVisible();
  await expect(page.locator('#accSettingsHead')).toBeFocused();
});
