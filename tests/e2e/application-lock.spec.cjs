const { randomBytes } = require("node:crypto");
const { test, expect } = require("@playwright/test");

const PIN = "581347";
const PASSWORD = "Kumlu sahil 23";
const rootPath = () => `/runs/${randomBytes(12).toString("hex")}/`;
const authDb = "today-auth01-device";
const openApp = async (page, root) => {
  await page.goto(root + "index.html");
  await expect(page.locator("body")).toHaveAttribute("data-route", "home");
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await page.evaluate(() => window.TodayRouter.navigate("settingsSecurity", { moveFocus: false }));
  return page.locator("#todaySecuritySettings");
};

async function prepareCode(form, secret) {
  await form.getByLabel("Yeni PIN veya parola", { exact: true }).fill(secret);
  await form.getByLabel("Yeni PIN veya parolayı yinele").fill(secret);
  await form.getByRole("button", { name: "Kurtarma kodu oluştur" }).click();
  const code = await form.getByLabel("Yeni kurtarma kodu").textContent();
  expect(code).toMatch(/^(?:[0-9A-F]{4}-){7}[0-9A-F]{4}$/);
  await form.getByLabel("Kodu cihaz dışında sakladım").check();
  return code;
}

async function enroll(settings) {
  const code = await prepareCode(settings, PIN);
  await settings.getByRole("button", { name: "Kilidi etkinleştir" }).click();
  await expect(settings.getByText("Uygulama kilidi etkin.")).toBeVisible();
  return code;
}

async function unlock(page, secret) {
  const gate = page.locator("#todayLock");
  await gate.getByLabel("PIN veya parola", { exact: true }).fill(secret);
  await gate.getByRole("button", { name: "Kilidi aç" }).click();
}

test("real app opts in, stays locked offline after reload and atomically replaces a lost PIN", async ({ page, context }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const settings = await openApp(page, rootPath());
  expect(await page.evaluate(async db => (await indexedDB.databases()).some(item => item.name === db), authDb)).toBe(false);
  await expect(settings.getByText("Cihazdaki verileri şifrelemez.", { exact: false })).toBeVisible();
  const oldCode = await enroll(settings);
  await expect(settings.locator("[data-device-settings]")).toBeHidden();
  await expect(settings.getByLabel("Otomatik kilitleme")).toHaveValue("5");
  await expect(settings.getByLabel("Otomatik kilitleme").locator("option"))
    .toHaveText(["Anında", "1 dakika", "5 dakika", "15 dakika", "30 dakika"]);
  await settings.getByLabel("Otomatik kilitleme").selectOption("15");
  await expect(settings.getByText("Otomatik kilitleme güncellendi.")).toBeVisible();
  await page.evaluate(() => localStorage.setItem("__authPersonalSentinel", "koru"));
  const before = await page.evaluate(() => Object.entries(localStorage).sort());
  await settings.getByRole("button", { name: "Şimdi kilitle" }).click();
  await expect(page.getByRole("heading", { name: "Today kilitli" })).toBeVisible();
  await expect(settings).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Today kilitli" })).toBeVisible();
  expect(await page.evaluate(() => window.TodayStartup.getStatus().phase)).not.toBe("ready");
  await unlock(page, "111111");
  await expect(page.getByText(/Yeniden denemek için/)).toBeVisible();
  await page.reload();
  await expect(page.locator("#todayLock")).toBeVisible();
  await expect(page.getByRole("button", { name: "Kilidi aç" })).toBeEnabled();
  await page.getByText("PIN’imi veya parolamı unuttum").click();
  const recovery = page.locator("[data-recover]");
  await recovery.getByLabel("Mevcut kurtarma kodu").fill("1111-1111-1111-1111-1111-1111-1111-1111");
  await prepareCode(recovery, PIN);
  await recovery.getByRole("button", { name: "Kurtarma koduyla PIN veya parolayı yenile" }).click();
  await expect(page.getByText("Mevcut kurtarma kodu doğrulanamadı.", { exact: false })).toBeVisible();
  await expect(recovery.getByRole("button", { name: "Kurtarma koduyla PIN veya parolayı yenile" })).toBeEnabled();
  await recovery.getByLabel("Mevcut kurtarma kodu").fill(oldCode);
  await recovery.getByLabel("Yeni yöntem").selectOption("password");
  const newCode = await prepareCode(recovery, PASSWORD);
  expect(newCode).not.toBe(oldCode);
  await recovery.getByRole("button", { name: "Kurtarma koduyla PIN veya parolayı yenile" }).click();
  await expect(page.getByText("Yeni PIN veya parolanla kilidi aç.")).toBeVisible();
  expect(await page.evaluate(() => Object.entries(localStorage).sort())).toEqual(before);
  await expect(page.locator("#todayPrivate")).toBeHidden();
  await unlock(page, PASSWORD);
  await expect(page.locator("body")).toHaveAttribute("data-route", "home");
  expect(await page.evaluate(() => localStorage.getItem("__authPersonalSentinel"))).toBe("koru");
  await page.evaluate(() => window.TodayRouter.navigate("settingsSecurity", { moveFocus: false }));
  await expect(settings.getByLabel("Otomatik kilitleme")).toHaveValue("15");
});

test("cold offline launch from the manifest entry requires PIN and restores the saved Core note", async ({ page, context }) => {
  const root = rootPath();
  const settings = await openApp(page, root);
  await enroll(settings);
  const entry = await page.evaluate(async () => {
    const manifestUrl = document.querySelector('link[rel="manifest"]').href;
    const manifest = await (await fetch(manifestUrl)).json();
    return new URL(manifest.start_url, manifestUrl).href;
  });
  await page.evaluate(() => window.TodayRouter.navigate("home", { moveFocus: false }));
  await page.locator("#btnStart").click();
  await page.locator("#note").fill("Sentetik AUTH01 çevrimdışı başlangıç notu");
  await expect.poll(() => page.evaluate(() =>
    JSON.parse(localStorage.getItem("today_store_v2")).days[TodayDay.todayKey()]?.note))
    .toBe("Sentetik AUTH01 çevrimdışı başlangıç notu");
  await page.close();

  await context.setOffline(true);
  const reopened = await context.newPage();
  await reopened.goto(entry);
  await expect(reopened.getByRole("heading", { name: "Today kilitli" })).toBeVisible();
  await expect(reopened.locator("#todayPrivate")).toBeHidden();
  await unlock(reopened, PIN);
  await expect(reopened.locator("body")).toHaveAttribute("data-route", "home");
  await reopened.locator("#btnStart").click();
  await expect(reopened.locator("#note")).toHaveValue("Sentetik AUTH01 çevrimdışı başlangıç notu");
});

test("direct backup is gated and the v5 archive keeps its normal format after unlock", async ({ page }) => {
  const root = rootPath();
  await enroll(await openApp(page, root));
  await page.goto(root + "backup.html");
  await expect(page.getByRole("heading", { name: "Tam yedek" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Today kilitli" })).toBeVisible();
  await unlock(page, PIN);
  await expect(page.getByRole("heading", { name: "Tam yedek" })).toBeVisible();
  await page.locator("#backupConsent").check();
  await page.locator("#backupPassword").fill("synthetic backup password");
  await page.locator("#backupConfirmation").fill("synthetic backup password");
  await page.getByRole("button", { name: "Yedek dosyasını hazırla" }).click();
  await expect(page.locator("#backupDownload")).toBeVisible();
  const archive = await page.locator("#backupDownload").evaluate(async anchor => {
    const { readBackupForPreview } = await import("./modules/backup-export.mjs");
    const text = await (await fetch(anchor.href)).text();
    const payload = await readBackupForPreview(text, "synthetic backup password", {
      contracts: window.TodayNutritionContracts
    });
    return { format: payload.format, count: payload.localStorageEntries.length,
      databases: payload.databases.map(item => item.name) };
  });
  expect(archive).toEqual({ format: "today:full-backup:v5", count: 28, databases: ["today_nutrition"] });
  await page.getByRole("button", { name: "Şimdi kilitle" }).click();
  await expect(page.locator("#backupDownload")).toBeHidden();
  await unlock(page, PIN);
  await expect(page.getByRole("heading", { name: "Tam yedek" })).toBeVisible();
  await expect(page.locator("#backupDownload")).toBeHidden();

  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    document.dispatchEvent(new Event("visibilitychange"));
    delete document.hidden;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.locator("#todayPrivate")).toBeHidden();
  await unlock(page, PIN);
  await expect(page.getByRole("heading", { name: "Tam yedek" })).toBeVisible();
  await page.evaluate(() => dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })));
  await expect(page.locator("#todayPrivate")).toBeHidden();
});

test("worker rejects enrollment while a second Today page is open", async ({ page, context }) => {
  const root = rootPath();
  const settings = await openApp(page, root);
  const other = await context.newPage();
  await other.goto(root + "index.html");
  await prepareCode(settings, PIN);
  await settings.getByRole("button", { name: "Kilidi etkinleştir" }).click();
  await expect(settings.getByText(/Diğer Today sekmelerini kapat/)).toBeVisible();
  expect(await page.evaluate(async db => (await indexedDB.databases()).some(item => item.name === db), authDb)).toBe(false);
  await other.close();
  await enroll(settings);
});

test("device-bound WebAuthn unlocks offline and re-locks after backgrounding", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "Virtual platform authenticator requires Chromium CDP");
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "userAgentData", { value: { platform: "Windows" } });
  });
  const cdp = await context.newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", { options: {
    protocol: "ctap2", transport: "internal", hasUserVerification: true, isUserVerified: true,
    automaticPresenceSimulation: true
  } });

  const root = new URL(rootPath(), "http://localhost:4173").href;
  const settings = await openApp(page, root);
  await enroll(settings);
  await expect(settings.getByRole("heading", { name: "Windows Hello ile doğrula" })).toBeVisible();
  await context.setOffline(true);
  await settings.getByLabel("Cihaz ayarı için PIN veya parola").fill(PIN);
  await settings.getByRole("button", { name: "Mevcut giriş bilgimi doğrula" }).click();
  await settings.getByRole("button", { name: "Cihaz doğrulamasını etkinleştir" }).click();
  await expect(settings.getByText("Cihaz doğrulaması etkin.")).toBeVisible();
  await settings.getByRole("button", { name: "Şimdi kilitle" }).click();
  const gate = page.locator("#todayLock");
  const deviceUnlock = gate.getByRole("button", { name: "Windows Hello ile doğrula" });
  await deviceUnlock.click();
  await expect(gate).toBeHidden();
  await expect(page.locator("#todayPrivate")).toBeVisible();

  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    document.dispatchEvent(new Event("visibilitychange"));
    delete document.hidden;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.locator("#todayPrivate")).toBeHidden();
  await expect(deviceUnlock).toBeVisible();
  await unlock(page, PIN);
  await expect(gate).toBeHidden();
});
