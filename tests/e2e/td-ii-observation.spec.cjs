const {test,expect}=require('@playwright/test');
const {randomBytes}=require('node:crypto');
const origin='http://127.0.0.1:4173';
const research='Today-AI-Engine/experiments/td-ii-01/';
async function open(page){
 const errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(!r.url().startsWith(origin+'/'))external.push(r.url());});
 const scope='/runs/'+randomBytes(12).toString('hex')+'/';
 await page.goto(scope+research+'observation-screen-v094.html');
 await expect(page.locator('#daily-record')).toBeEnabled();
 await expect(page.locator('#status')).toContainText('Gözlem kapalı');
 return {scope,assertClean:async()=>{
  expect(errors).toEqual([]);expect(external).toEqual([]);
  expect(await page.evaluate(()=>({local:localStorage.length,session:sessionStorage.length}))).toEqual({local:0,session:0});
 }};
}
test('research demo: skip day, return, record once, undo, global reset',async({page})=>{
 const c=await open(page);
 await expect(page.locator('#run')).toBeDisabled();
 await page.locator('#daily-next').click();
 await expect(page.locator('#daily-status')).toContainText('yeniden başlayabilirsin');
 await expect(page.locator('#daily-progress')).toHaveText('Örnek gün 2 / 2 · 0 kayıt');
 await page.locator('#daily-record').click();
 await expect(page.locator('#daily-progress')).toHaveText('Örnek gün 2 / 2 · 1 kayıt');
 await expect(page.locator('#daily-record')).toBeDisabled();
 await expect(page.locator('#run')).toBeDisabled();
 await expect(page.locator('#cards article')).toHaveCount(0);
 await page.locator('#daily-undo').click();
 await expect(page.locator('#daily-progress')).toContainText('0 kayıt');
 await page.locator('#revoke').click();
 await expect(page.locator('#daily-progress')).toHaveText('Örnek gün 1 / 2 · 0 kayıt');
 await c.assertClean();
});
test('research demo: independent scope, comprehension feedback and stale result removal',async({page})=>{
 const c=await open(page);
 const baseline=page.locator('#baseline'),association=page.locator('#association');
 await association.check();await expect(baseline).not.toBeChecked();
 await expect(page.locator('#cards article')).toHaveCount(0);
 await page.locator('#run').click();
 await expect(page.locator('#cards article')).toHaveCount(1);
 await expect(page.locator('#quiz')).toBeVisible();
 await page.locator('#quiz-cause').click();await expect(page.locator('#quiz-feedback')).toContainText('neden-sonuç kanıtı değildir');
 await page.locator('#quiz-together').click();await expect(page.locator('#quiz-feedback')).toContainText('Doğru');
 await page.locator('#scenario').selectOption('independent');
 await expect(page.locator('#quiz')).toBeHidden();await expect(page.locator('#quiz-feedback')).toBeEmpty();
 await expect(page.locator('#cards article')).toHaveCount(0);
 await page.locator('#run').click();await expect(page.locator('#cards article')).toContainText('Gözlem sunulamıyor');
 await association.uncheck();await expect(page.locator('#cards article')).toHaveCount(0);
 await expect(page.locator('#run')).toBeDisabled();
 await c.assertClean();
});
test('research demo: small viewport, missing current record and keyboard interaction',async({page})=>{
 const c=await open(page);
 for(const width of [320,390,430]){
  await page.setViewportSize({width,height:760});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 }
 await page.locator('#baseline').focus();
 await page.locator('#baseline').press('Space');
 await expect(page.locator('#baseline')).toBeChecked();
 await page.locator('#scenario').selectOption('missing-current');
 await page.locator('#run').click();
 await expect(page.locator('#cards article')).toContainText('Son gün için uygun kayıt yok');
 await expect(page.locator('#quiz')).toBeHidden();
 await c.assertClean();
});
test('research demo: navigation and reload clear both sessions',async({page})=>{
 const c=await open(page);
 await page.locator('#daily-record').click();await page.locator('#association').check();await page.locator('#run').click();
 await expect(page.locator('#cards article')).toHaveCount(1);
 await page.goto('/__test/health');await page.goBack({waitUntil:'domcontentloaded'});
 await expect(page.locator('#daily-progress')).toHaveText('Örnek gün 1 / 2 · 0 kayıt');
 await expect(page.locator('#association')).not.toBeChecked();
 await expect(page.locator('#cards article')).toHaveCount(0);
 await page.locator('#daily-record').click();await page.reload();
 await expect(page.locator('#daily-progress')).toHaveText('Örnek gün 1 / 2 · 0 kayıt');
 await expect(page.locator('#run')).toBeDisabled();await c.assertClean();
});
test('research fixture server only exposes explicit demo files, not research reports',async({request})=>{
 const scope='/runs/'+randomBytes(12).toString('hex')+'/';
 expect((await request.get(scope+research+'observation-screen-v094.html')).status()).toBe(200);
 expect((await request.get(scope+research+'daily-demo-v095.mjs')).status()).toBe(200);
 expect((await request.get(scope+research+'OBSERVATION-SCREEN-V094.md')).status()).toBe(404);
 expect((await request.get(scope+research+'daily-demo-v095.test.mjs')).status()).toBe(404);
});
test('Today app home: brand, synthetic observations, close and reopen without stale cards',async({page})=>{
 const scope='/runs/'+randomBytes(12).toString('hex')+'/';
 await page.goto(scope+'index.html');
 await expect(page.locator('#homeTitle')).toHaveText('Today II');
 await expect(page.locator('#btnTodayIIPreview')).toBeEnabled();
 await expect(page.locator('#btnStart')).toBeVisible();
 await page.locator('#btnTodayIIPreview').click();
 await expect(page.locator('#todayIIPreview')).toBeVisible();
 await expect(page.locator('#todayIIControls')).toBeVisible();
 await expect(page.locator('#btnTodayIIRun')).toBeDisabled();
 await page.locator('#todayIIAssociation').check();
 await expect(page.locator('#todayIICards article')).toHaveCount(0);
 await page.locator('#btnTodayIIRun').click();
 await expect(page.locator('#todayIICards article')).toHaveCount(1);
 await page.locator('#btnTodayIIClose').click();
 await expect(page.locator('#todayIIPreview')).not.toBeVisible();
 await page.locator('#btnTodayIIPreview').click();
 await expect(page.locator('#todayIIAssociation')).not.toBeChecked();
 await expect(page.locator('#todayIICards article')).toHaveCount(0);
 await page.locator('#btnTodayIIClose').click();
 await expect(page.locator('#btnStart')).toBeVisible();
});
