const { test, expect } = require('@playwright/test');
const { randomBytes } = require('node:crypto');

async function open(page) {
  await page.goto(`/runs/${randomBytes(12).toString('hex')}/index.html`);
  await expect.poll(() => page.evaluate(() => window.TodayStartup?.getStatus().phase)).toBe('ready');
}

test('Real module bootstrap reads the dictionary without rebuilding controls', async ({ page, context }) => {
  await context.addInitScript(() => Object.defineProperty(navigator, 'serviceWorker', { value: undefined }));
  await context.route('**/modules/locales/core-tr.mjs', async route => {
    const response = await route.fetch();
    const source = (await response.text()).replace('Bugün sende ne oldu?', 'Sentetik sözlük sorusu');
    await route.fulfill({ response, body: source });
  });
  await open(page);
  await page.locator('#btnStart').click();
  await expect(page.locator('#pickTitle')).toHaveText('Sentetik sözlük sorusu');
  await expect(page.locator('#btnHomeFromPick svg')).toHaveCount(1);
  await expect(page.locator('#btnCalendar span')).toHaveCount(1);
  await page.locator('#note').fill('Sentetik bağlama taslağı 🌸');
  const preserved = await page.evaluate(async () => {
    const note = document.querySelector('#note');
    note.focus(); note.setSelectionRange(2, 6);
    const { applyCoreStaticCopy } = await import('./modules/core-static-copy.mjs');
    applyCoreStaticCopy(document); applyCoreStaticCopy(document);
    return { same: note === document.querySelector('#note'), value: note.value,
      focused: document.activeElement === note, selection: [note.selectionStart, note.selectionEnd] };
  });
  expect(preserved).toEqual({ same: true, value: 'Sentetik bağlama taslağı 🌸', focused: true, selection: [2, 6] });
  await page.locator('#btnHomeFromPick').click();
  await page.locator('#btnCoreFromModules').click();
  await expect(page.locator('#note')).toHaveValue('Sentetik bağlama taslağı 🌸');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('today_store_v2')).days[TodayDay.todayKey()]?.note)).toBe('Sentetik bağlama taslağı 🌸');
});

test('Dictionary load failure preserves Turkish fallback and working Core actions', async ({ page, context, browserName }) => {
  await context.addInitScript(() => Object.defineProperty(navigator, 'serviceWorker', { value: undefined }));
  await context.route('**/modules/locales/core-tr.mjs', route => route.abort('failed'));
  await open(page);
  const notice = page.locator('#todayErrorNotice');
  // WebKit reports a dependency failure on the entry script to the existing
  // central resource-error surface. Acknowledge it through the real user action.
  if (browserName === 'webkit' || await notice.isVisible()) {
    await expect(notice).toBeVisible();
    await expect(page.locator('#todayErrorNoticeCode')).toHaveText('Hata kodu: TODAY-RUNTIME-003');
    await notice.getByRole('button', { name: 'Kapat', exact: true }).click();
    await expect(notice).toHaveAttribute('aria-hidden', 'true');
  }
  await page.locator('#btnStart').click();
  await expect(page.locator('#pickTitle')).toHaveText('Bugün sende ne oldu?');
  await expect(page.locator('#btnHomeFromPick')).toHaveAttribute('aria-label', 'Modülleri aç');
  await page.locator('[data-choice="B"]').click();
  await page.locator('[data-color="mint"]').click();
  await page.locator('#note').fill('Sentetik yükleme hatasında kayıt');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('today_store_v2')).days[TodayDay.todayKey()])).toMatchObject({
    choice: 'B', color: 'mint', note: 'Sentetik yükleme hatasında kayıt'
  });
  await page.locator('#btnHomeFromPick').click();
  await page.locator('#btnCoreFromModules').click();
  await expect(page.locator('#note')).toHaveValue('Sentetik yükleme hatasında kayıt');
  await page.locator('#btnHomeFromPick').click();
  await expect(page.locator('#moduleHealthDesc')).toHaveText('Beslenme, spor ve yaşam');
  await page.locator('#btnCoreFromModules').click();
  await page.locator('#btnCalendar').click(); await page.locator('#btnOpenSettings').click();
  await expect(page.locator('label[for="themeSelect"]')).toHaveText('Tema');
  await page.locator('#themeSelect').selectOption('dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('Offline reload runs the cached binding dependency chain and preserves saved notes', async ({ page, context }) => {
  await open(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  const cached = await page.evaluate(async () => {
    const cache = await caches.open('today-cache-today-v2-foundation-117');
    return Promise.all(['core-static-copy-ui.mjs', 'core-static-copy.mjs', 'date-presentation.mjs', 'locales/core-tr.mjs']
      .map(async name => Boolean(await cache.match(new URL('./modules/' + name, location.href)))));
  });
  expect(cached).toEqual([true, true, true, true]);
  await page.locator('#btnStart').click();
  await page.locator('#note').fill('Sentetik çevrimdışı not');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('today_store_v2')).days[TodayDay.todayKey()]?.note)).toBe('Sentetik çevrimdışı not');
  // Alter fallback during parsing: only the actual deferred binder repairs it.
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      const title = document.querySelector('#pickTitle');
      if (!title) return;
      observer.disconnect(); title.textContent = 'Sentetik eski fallback'; window.__fallbackAltered = true;
    });
    observer.observe(document, { childList: true, subtree: true });
  });
  await context.setOffline(true);
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.TodayStartup?.getStatus().phase)).toBe('ready');
  expect(await page.evaluate(() => window.__fallbackAltered)).toBe(true);
  await expect(page.locator('#pickTitle')).toHaveText('Bugün sende ne oldu?');
  await page.locator('#btnStart').click();
  await expect(page.locator('#note')).toHaveValue('Sentetik çevrimdışı not');
  expect(await page.evaluate(() => document.documentElement.lang)).toBe('tr');
});


test('UX-01A: minimal home, Core and module cards preserve actions and saved note', async ({ page, context }) => {
  await context.addInitScript(() => Object.defineProperty(navigator, 'serviceWorker', { value: undefined }));
  await open(page);
  await expect(page.locator('#homeTitle')).toHaveText('Today II');
  await expect(page.locator('[data-view="home"] > .sub')).toBeHidden();
  await expect(page.locator('#buildTag')).toBeHidden();
  await expect(page.locator('#btnTodayIIPreview')).toHaveText('Gözlemler (örnek)');
  await page.locator('#btnStart').click();
  await expect(page.locator('#coreModulesHint')).toBeHidden();
  await expect(page.locator('.choice .cdesc').first()).toBeHidden();
  await expect(page.locator('[data-view="pick"] .colors + .mini')).toBeHidden();
  await expect(page.locator('#choices [role="radio"]')).toHaveCount(3);
  await expect(page.locator('[data-view="pick"] .cbtn')).toHaveCount(12);
  await page.locator('#note').fill('UX sentetik kayıt');
  await page.locator('#btnHomeFromPick').click();
  await expect(page.locator('[data-view="modules"] .moduleCard')).toHaveCount(7);
  for (const desc of await page.locator('[data-view="modules"] .moduleText small').all()) await expect(desc).toBeHidden();
  await page.locator('#btnCoreFromModules').click();
  await expect(page.locator('#note')).toHaveValue('UX sentetik kayıt');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('today_store_v2')).days[TodayDay.todayKey()]?.note)).toBe('UX sentetik kayıt');
  await page.locator('#btnSettingsFromPick').click();
  await expect(page.locator('#btnBackupLaunch')).toBeVisible();
  await expect(page.locator('#buildTag')).toBeHidden();
  await page.locator('.aboutDetails summary').click();
  await expect(page.locator('#buildTag')).toBeVisible();
  await expect(page.locator('#buildTag')).toContainText('2.23.3');
});


test('UX-01B: module introductions are quiet while health actions, Sky profile and Radio consent remain available', async ({page,context}) => {
  await context.addInitScript(() => Object.defineProperty(navigator, 'serviceWorker', {value:undefined}));
  await open(page);
  await page.locator('#btnStart').click();
  await page.locator('#btnHomeFromPick').click();
  await page.locator('#btnModuleHealth').click();
  await expect(page.locator('.healthHubIntro')).toBeHidden();
  await expect(page.locator('[data-health-hub-open]')).toHaveCount(3);
  await page.locator('[data-health-hub-open="wellness"]').click();
  await expect(page.locator('.wellnessHubIntro')).toBeHidden();
  await expect(page.locator('[data-wellness-open="personalData"]')).toBeVisible();
  await page.locator('[data-view="health"] [data-open-module="sky"]').click();
  await expect(page.locator('.skyHubIntro')).toBeHidden();
  await expect(page.locator('#skyPrimaryDescription')).toBeHidden();
  await expect(page.locator('#skyPrimaryMeta')).toBeVisible();
  await expect(page.locator('#skyPrimaryMeta')).toHaveText('Profil gerekli');
  await page.locator('[data-view="sky"] [data-open-module="radio"]').click();
  await expect(page.locator('#radioDirectoryConsent')).toBeVisible();
  await expect(page.locator('#radioDirectoryConsent')).not.toBeChecked();
  await expect(page.locator('#radioStreamConsent')).toBeVisible();
  await expect(page.locator('#radioStreamConsent')).not.toBeChecked();
  await expect(page.locator('.radioHelp p')).toBeHidden();
  await page.locator('.radioHelp summary').click();
  await expect(page.locator('.radioHelp p')).toBeVisible();
  await expect(page.locator('.radioPlaybackDetails p')).toBeHidden();
  await page.locator('.radioPlaybackDetails summary').click();
  await expect(page.locator('.radioPlaybackDetails p')).toBeVisible();
  await expect(page.locator('#radioResults li')).toHaveCount(0);
});


test('UX-01C: settings hides unrelated calendar, keeps consent and controls, restores calendar on exit', async ({page,context}) => {
  await context.addInitScript(() => Object.defineProperty(navigator, 'serviceWorker', {value:undefined}));
  await open(page);
  await page.locator('#btnStart').click();
  await page.locator('#btnCalendar').click();
  await expect(page.locator('#calGrid')).toBeVisible();
  await page.locator('#btnOpenSettings').click();
  await expect(page.locator('body')).toHaveAttribute('data-route','settings');
  await expect(page.locator('[data-view="calendar"]')).toHaveAttribute('aria-labelledby','accSettingsHead');
  await expect(page.locator('#calGrid')).toBeHidden();
  await expect(page.locator('#calPill')).toBeHidden();
  await expect(page.locator('#accStats')).toBeHidden();
  await expect(page.locator('#themeSelect')).toBeVisible();
  await expect(page.locator('#btnBackupLaunch')).toBeVisible();
  await expect(page.locator('.settingsInfo p')).toBeHidden();
  await page.locator('.settingsInfo summary').click();
  await expect(page.locator('.settingsInfo p')).toContainText('Veriler cihazda tutulur.');
  await expect(page.locator('.settingsInfo p')).toBeVisible();
  await expect(page.locator('.aiContextPurpose')).toBeVisible();
  await expect(page.locator('#aiConsentConfirm')).toBeVisible();
  await expect(page.locator('#aiConsentConfirm')).not.toBeChecked();
  await expect(page.locator('#btnAiContextPreview')).toBeVisible();
  await expect(page.locator('#notificationArchiveConsent')).toBeVisible();
  await page.locator('#accSettingsHead').click();
  await expect(page.locator('body')).toHaveAttribute('data-route','calendar');
  await expect(page.locator('[data-view="calendar"]')).toHaveAttribute('aria-labelledby','calPill');
  await expect(page.locator('#calGrid')).toBeVisible();
  await expect(page.locator('#calPill')).toBeVisible();
  await expect(page.locator('#accSettingsBody')).toBeHidden();
});


test('UX-01D: combined 12-route narrow screen review across three themes', async ({page,context}) => {
  test.setTimeout(90000);
  await context.addInitScript(() => Object.defineProperty(navigator, 'serviceWorker', {value:undefined}));
  await page.setViewportSize({width:320,height:640});
  await open(page);
  const routes = ['home','pick','modules','health','sky','radio','focus','plans','places','calendar','statistics','settings'];
  for (const theme of ['light','dark','contrast']) {
    await page.evaluate(() => TodayRouter.navigate('settings'));
    await page.locator('#themeSelect').selectOption(theme);
    await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
    for (const route of routes) {
      await page.evaluate(name => TodayRouter.navigate(name),route);
      await expect(page.locator('body')).toHaveAttribute('data-route',route);
      const view = ['statistics','settings'].includes(route) ? 'calendar' : route;
      await expect(page.locator('[data-view].show')).toHaveCount(1);
      await expect(page.locator('[data-view="'+view+'"]')).toHaveAttribute('aria-hidden','false');
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        {message:theme+' / '+route+' fits narrow viewport'}).toBe(true);
    }
  }
  await page.locator('#btnCoreFromSettings').click();
  await page.locator('[data-choice="B"]').click();
  await page.locator('[data-color="mint"]').click();
  await page.locator('#note').fill('UX-01D sentetik kayıt');
  await page.locator('#btnHomeFromPick').click();
  await page.locator('#btnCoreFromModules').click();
  await expect(page.locator('#note')).toHaveValue('UX-01D sentetik kayıt');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('today_store_v2')).days[TodayDay.todayKey()])).toMatchObject({
    choice:'B',color:'mint',note:'UX-01D sentetik kayıt'
  });
});
