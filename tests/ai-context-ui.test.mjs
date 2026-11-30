import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { JSDOM } from "jsdom";

const indexSource = await readFile(
  new URL("../index.html", import.meta.url),
  "utf8"
);
const uiSource = await readFile(
  new URL("../modules/ai-context-ui.mjs", import.meta.url),
  "utf8"
);
const approvalBridgeSource = await readFile(
  new URL("../modules/ai-approval-bridge.mjs", import.meta.url),
  "utf8"
);
const patternBridgeSource = await readFile(
  new URL("../modules/ai-pattern-bridge.mjs", import.meta.url),
  "utf8"
);
const patternFeedbackBridgeSource = await readFile(
  new URL("../modules/ai-pattern-feedback-bridge.mjs", import.meta.url),
  "utf8"
);
const swSource = await readFile(
  new URL("../sw.js", import.meta.url),
  "utf8"
);

const dom = new JSDOM(indexSource, {
  url: "https://example.test/Today/",
  runScripts: "outside-only"
});
const { window } = dom;
const { document } = window;
const originalGlobals = {
  window: globalThis.window,
  document: globalThis.document,
  TodayAIContextSources: globalThis.TodayAIContextSources
};

globalThis.window = window;
globalThis.document = document;

function localDateKey(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
  ].join("-");
}

const observed = [];
let holdNextRequest = false;
let releaseHeldRequest = null;
let observedSleepMinutes = 330;
let observedEnergy = "balanced";
let observedFatigue = "some";
let includePatternHistory = false;
let includeWearableSamples = false;
let includeSourceWarning = false;
const today = localDateKey(new Date());

function dateBeforeToday(daysAgo) {
  const value = new Date();
  value.setDate(value.getDate() - daysAgo);
  return localDateKey(value);
}

globalThis.TodayAIContextSources = Object.freeze({
  async collectEvents(options) {
    observed.push(options);
    if (holdNextRequest) {
      holdNextRequest = false;
      await new Promise(resolve => {
        releaseHeldRequest = resolve;
      });
    }
    const events = [
      Object.freeze({
        schemaVersion: 1,
        eventId: "core:ui-synthetic",
        source: "today-core",
        eventType: "daily-checkin",
        createdAt: new Date(Date.now() - 60_000).toISOString(),
        localDate: today,
        payload: Object.freeze({ choice: "C", color: "blue" })
      }),
      Object.freeze({
        schemaVersion: 1,
        eventId: "health:ui-synthetic",
        source: "today-health",
        eventType: "sleep-record",
        createdAt: new Date(Date.now() - 120_000).toISOString(),
        localDate: today,
        payload: Object.freeze({ durationMinutes: observedSleepMinutes })
      }),
      Object.freeze({
        schemaVersion: 1,
        eventId: "health:ui-energy-synthetic",
        source: "today-health",
        eventType: "energy-record",
        createdAt: new Date(Date.now() - 90_000).toISOString(),
        localDate: today,
        payload: Object.freeze({
          energy: observedEnergy,
          fatigue: observedFatigue,
          body: "neutral"
        })
      })
    ];
    if (includePatternHistory) {
      [
        [1, "C", 300],
        [2, "C", 340],
        [3, "B", 420]
      ].forEach(([daysAgo, choice, durationMinutes]) => {
        const localDate = dateBeforeToday(daysAgo);
        events.push(
          Object.freeze({
            schemaVersion: 1,
            eventId: `core:ui-pattern-${daysAgo}`,
            source: "today-core",
            eventType: "daily-checkin",
            createdAt: `${localDate}T18:00:00.000Z`,
            localDate,
            payload: Object.freeze({ choice, color: "blue" })
          }),
          Object.freeze({
            schemaVersion: 1,
            eventId: `health:ui-pattern-${daysAgo}`,
            source: "today-health",
            eventType: "sleep-record",
            createdAt: `${localDate}T07:00:00.000Z`,
            localDate,
            payload: Object.freeze({ durationMinutes })
          })
        );
      });
    }
    if (includeWearableSamples) events.push({
      schemaVersion: 1, eventId: "health:wearable:steps:test", source: "today-health",
      eventType: "wearable-steps-summary", createdAt: new Date(Date.now()-60000).toISOString(), localDate: today,
      payload: { value: 1234, unit: "count", provider: "health-connect", aggregation: "daily-deduplicated" }
    });
    return Object.freeze({
      events: Object.freeze(events),
      warnings: Object.freeze(includeSourceWarning ? [{ source: "today-health", reason: "source-event-limit", omitted: 2 }] : [])
    });
  }
});

const ui = await import(
  `../modules/ai-context-ui.mjs?test=${Date.now()}`
);
ui.initAIContextUI(document);

const results = [];
async function test(name, callback) {
  try {
    await callback();
    results.push({ name, success: true });
  } catch (error) {
    results.push({ name, success: false, error });
  }
}

const settle = async () => {
  await new Promise(resolve => setTimeout(resolve, 0));
  await new Promise(resolve => setTimeout(resolve, 0));
};

const selectCoreHealthScopes = () => {
  for (const field of ["daily-choice", "color", "sleep", "energy", "activity", "hydration"]) {
    document.querySelector(`[data-ai-context-class="${field}"]`).checked = true;
  }
};

const buildMatchingAnalysis = async () => {
  observedSleepMinutes = 330;
  observedEnergy = "balanced";
  observedFatigue = "some";
  document.querySelector("#aiConsentConfirm").checked = true;
  document.querySelector("#btnAiContextPreview").click();
  await settle();
  document.querySelector("#btnAiAnalysis").click();
  await settle();
};

await test("Ayarlar içinde erişilebilir AI bağlam yüzeyi bulunur", () => {
  const panel = document.querySelector("#aiContextPanel");
  assert.ok(panel);
  assert.equal(panel.getAttribute("aria-labelledby"), "aiContextTitle");
  assert.equal(document.querySelector("#aiContextStatus").getAttribute("role"), "status");
  assert.equal(document.querySelector("#aiConsentPurpose").textContent, ui.PURPOSE);
  assert.equal(ui.RULESET_ID, "today:ai-context-ui:nut-017.9");
  assert.ok(document.querySelector("#btnAiPattern"));
  assert.equal(document.querySelector("#aiPatternOutput").hidden, true);
  assert.equal(
    document.querySelectorAll("[data-ai-pattern-feedback]").length,
    3
  );
  assert.equal(document.querySelector("#aiPatternFeedbackControls").hidden, true);
});

await test("Tüm modül izinleri varsayılan kapalıdır", () => {
  assert.equal(
    document.querySelectorAll('[data-ai-context-source="core"]:checked').length,
    0
  );
  assert.equal(
    document.querySelectorAll('[data-ai-context-source="health"]:checked').length,
    0
  );
  assert.equal(
    document.querySelectorAll('[data-ai-context-source="sky"]:checked').length,
    0
  );
  assert.equal(document.querySelector('[data-ai-context-class="symptoms"]').checked, false);
  assert.equal(document.querySelector('[data-ai-context-class="note"]').checked, false);
});

await test("Sky varsayılan kapalı ve kullanıcıya sembolik sınırla açıklanır", () => {
  const text = document.querySelector("#aiContextPanel").textContent;
  assert.match(text, /Varsayılan olarak kapalıdır/);
  assert.match(text, /sağlık veya duygunun nedeni\s+sayılmaz/);
});

await test("Açık istek onayı olmadan kaynak veya Engine çağrılmaz", async () => {
  document.querySelector("#btnAiContextPreview").click();
  await settle();
  assert.equal(observed.length, 0);
  assert.match(document.querySelector("#aiContextStatus").textContent, /kullanımını onayla/);
  assert.equal(document.querySelector("#aiContextPreview").hidden, true);
  document.querySelector("#aiConsentConfirm").checked = true;
  document.querySelector("#btnAiContextPreview").click();
  await settle();
  assert.equal(observed.length, 0);
  assert.match(document.querySelector("#aiContextStatus").textContent, /En az bir bilgi türü seç/);
  document.querySelector("#aiConsentConfirm").checked = false;
});

await test("Onay, cihaz-içi ve tek istekli politika ile kaynaklara iletilir", async () => {
  selectCoreHealthScopes();
  document.querySelector("#aiConsentConfirm").checked = true;
  document.querySelector("#btnAiContextPreview").click();
  await settle();
  assert.equal(observed.length, 1);
  const consent = observed[0].consent;
  assert.equal(consent.purpose, ui.PURPOSE);
  assert.deepEqual({ ...consent.processing }, {
    mode: "device-only",
    externalRecipient: null,
    retention: "request-scoped"
  });
  assert.equal(consent.permissions.sky.allowed, false);
  assert.equal(consent.permissions.sky.role, "symbolic-context-only");
});

await test("Başarılı istek Core, Health ve ayrı sembolik Sky sayılarını gösterir", () => {
  const preview = document.querySelector("#aiContextPreview");
  assert.equal(preview.hidden, false);
  const counts = document.querySelector("#aiContextCounts").textContent;
  assert.match(counts, /Günlük kayıtlar: 1/);
  assert.match(counts, /Sağlık kayıtları: 2/);
  assert.match(counts, /Sky \(sembolik\): 0/);
});

await test("Önizleme sınırları sade kullanıcı diliyle görünür kılar", () => {
  const panelText = document.querySelector("#aiContextPanel").textContent;
  assert.match(panelText, /yalnız bu işlem için cihazında hazırlandı/);
  assert.match(panelText, /Sky yalnız sembolik kalır/);
  assert.match(panelText, /0 kapsam dışı kayıt/);
  assert.match(panelText, /Henüz öneri veya başka bir işlem oluşturulmadı/);
  assert.match(panelText, /cihazından çıkarılmadı/);
  assert.doesNotMatch(panelText, /no-eligible-fields|not-needed-for-purpose/);
});

await test("Kullanılan onay aynı kapsam için otomatik yeniden kullanılamaz", () => {
  assert.equal(document.querySelector("#aiConsentConfirm").checked, false);
  const status = ui.getStatus();
  assert.equal(status.hasRequestScopedContext, true);
  assert.equal(status.persistentConsent, false);
  assert.equal(status.aiProposalGenerated, false);
  assert.equal(status.actionStarted, false);
});

await test("Analiz bağlamdan ayrı ve açık kullanıcı komutu bekler", async () => {
  assert.equal(document.querySelector("#aiAnalysisRequest").hidden, false);
  assert.equal(document.querySelector("#aiAnalysisOutput").hidden, true);
  assert.equal(ui.getStatus().aiProposalGenerated, false);
  document.querySelector("#btnAiAnalysis").click();
  await settle();
  assert.equal(document.querySelector("#aiAnalysisOutput").hidden, false);
  assert.equal(ui.getStatus().aiProposalGenerated, true);
});

await test("Yetersiz gün varsa tekrar uydurulmadan sade açıklama gösterilir", async () => {
  document.querySelector("#btnAiPattern").click();
  await settle();
  assert.equal(document.querySelector("#aiPatternOutput").hidden, true);
  assert.match(document.querySelector("#aiPatternStatus").textContent, /en az 3 gün/);
  assert.match(document.querySelector("#aiPatternStatus").textContent, /Şu an 1 gün var/);
  assert.equal(ui.getStatus().patternObservationGenerated, false);
  assert.equal(ui.getStatus().patternApprovalRequired, false);
  assert.equal(ui.getStatus().patternActionProposed, false);
});

await test("Açıklanabilir çıktı dayanak, güven, belirsizlik ve seçenekleri gösterir", () => {
  const evidence = document.querySelector("#aiAnalysisEvidence").textContent;
  assert.match(evidence, /Günlük seçim: Zordu bugün/);
  assert.match(evidence, /Uyku kaydı: 5 saat 30 dakika/);
  assert.doesNotMatch(evidence, /Sky/);
  assert.doesNotMatch(evidence, /core:ui-synthetic|health:ui-synthetic/);
  assert.match(document.querySelector("#aiAnalysisConfidence").textContent, /Orta/);
  assert.doesNotMatch(document.querySelector("#aiAnalysisConfidence").textContent, /%72/);
  assert.ok(document.querySelector("#aiAnalysisUncertainty").childElementCount >= 2);
  assert.ok(document.querySelector("#aiAnalysisAlternatives").childElementCount >= 3);
});

await test("Taslak anlaşılır karar seçenekleriyle onay bekler", () => {
  const status = ui.getStatus();
  assert.equal(status.providerRegistered, false);
  assert.equal(status.actionStarted, false);
  assert.equal(status.approvalState, "pending-user-approval");
  assert.equal(status.hasPendingAction, true);
  assert.equal(status.receiptCount, 0);
  assert.equal(document.querySelector("#aiDecisionReceipt").hidden, true);
  assert.equal(document.querySelector("#aiDecisionControls").hidden, false);
  assert.match(document.querySelector("#aiAnalysisApproval").textContent, /kullanmak ister misin/);
  assert.match(document.querySelector("#aiAnalysisActionLabel").textContent, /Uyku hazırlığını hatırla/);
  assert.match(document.querySelector("#aiAnalysisSkyBoundary").textContent, /Sky bu öneride kullanılmadı/);
});

await test("Düzenle yeni saatli taslak hazırlar ve yeniden onay ister", async () => {
  document.querySelector("#btnAiEdit").click();
  assert.equal(document.querySelector("#aiEditPanel").hidden, false);
  document.querySelector("#aiReminderTime").value = "21:45";
  document.querySelector("#btnAiEditSave").click();
  await settle();

  assert.equal(document.querySelector("#aiEditPanel").hidden, true);
  assert.match(document.querySelector("#aiAnalysisActionLabel").textContent, /21:45/);
  assert.match(document.querySelector("#aiDecisionStatus").textContent, /Yeni taslak onayını bekliyor/);
  assert.equal(document.querySelector("#aiDecisionControls").hidden, false);
  assert.equal(ui.getStatus().approvalState, "pending-user-approval");
  assert.equal(ui.getStatus().actionStarted, false);
  assert.equal(ui.getStatus().auditPersisted, false);
  assert.equal(ui.getStatus().receiptCount, 1);
  assert.equal(ui.getStatus().latestReceiptOutcome, "edited");
});

await test("Onay kararı görünür olur fakat hatırlatıcı çalıştırılmaz", async () => {
  document.querySelector("#btnAiApprove").click();
  await settle();

  assert.equal(ui.getStatus().approvalState, "approved");
  assert.equal(ui.getStatus().hasPendingAction, false);
  assert.equal(ui.getStatus().actionStarted, false);
  assert.equal(document.querySelector("#aiDecisionControls").hidden, true);
  assert.match(document.querySelector("#aiAnalysisApproval").textContent, /onayladın/);
  assert.match(document.querySelector("#aiDecisionStatus").textContent, /hatırlatıcı oluşturulmadı/);
});

await test("Karar geçmişi düzenleme ve onayı sade makbuzlarla gösterir", () => {
  const panel = document.querySelector("#aiDecisionReceipt");
  const items = document.querySelector("#aiDecisionReceiptItems");
  assert.equal(panel.hidden, false);
  assert.equal(items.childElementCount, 2);
  assert.match(items.textContent, /Düzenlendi/);
  assert.match(items.textContent, /Yeni taslak yeniden onay bekliyor/);
  assert.match(items.textContent, /Onaylandı/);
  assert.match(items.textContent, /İşlem yapılmadı/);
  assert.doesNotMatch(items.textContent, /receipt:|decision:|action:|analysis:/);
  assert.equal(ui.getStatus().receiptCount, 2);
  assert.equal(ui.getStatus().latestReceiptOutcome, "approved");
  assert.equal(ui.getStatus().auditPersisted, false);
});

await test("Ret kararı hiçbir işlem başlatmadan öneriyi kapatır", async () => {
  await buildMatchingAnalysis();
  document.querySelector("#btnAiReject").click();
  await settle();

  assert.equal(ui.getStatus().approvalState, "rejected");
  assert.equal(ui.getStatus().hasPendingAction, false);
  assert.equal(ui.getStatus().actionStarted, false);
  assert.equal(document.querySelector("#aiDecisionControls").hidden, true);
  assert.match(document.querySelector("#aiAnalysisApproval").textContent, /kullanmamayı seçtin/);
  assert.match(document.querySelector("#aiDecisionStatus").textContent, /Hiçbir işlem yapılmadı/);
  assert.equal(document.querySelector("#aiDecisionReceiptItems").childElementCount, 1);
  assert.match(document.querySelector("#aiDecisionReceiptItems").textContent, /Reddedildi/);
  assert.equal(ui.getStatus().receiptCount, 1);
  assert.equal(ui.getStatus().latestReceiptOutcome, "rejected");
});

await test("Kullanıcı yüzeyi teknik kimlik ve sürüm kodu göstermez", () => {
  const visibleText = document.querySelector("#aiContextPanel").textContent;
  assert.doesNotMatch(
    visibleText,
    /core:ui-synthetic|health:ui-synthetic|health:ui-energy-synthetic/
  );
  assert.doesNotMatch(visibleText, /NUT-017|schemaVersion|eventId|rulesetId/);
});

await test("Eşleşmeme açıklaması günlük seçim, uyku ve enerjiyi sade biçimde gösterir", async () => {
  observedSleepMinutes = 420;
  observedEnergy = "balanced";
  observedFatigue = "some";
  document.querySelector("#aiConsentConfirm").checked = true;
  document.querySelector("#btnAiContextPreview").click();
  await settle();
  document.querySelector("#btnAiAnalysis").click();
  await settle();

  const diagnostic = document.querySelector("#aiRuleEvaluation");
  assert.equal(diagnostic.hidden, false);
  assert.equal(document.querySelector("#aiAnalysisOutput").hidden, true);
  assert.match(diagnostic.textContent, /Günlük seçim: Zordu bugün/);
  assert.match(diagnostic.textContent, /Uyku: 7 saat/);
  assert.match(diagnostic.textContent, /Enerji: Dengeli/);
  assert.match(diagnostic.textContent, /Yorgunluk: Biraz/);
  assert.match(
    document.querySelector("#aiRuleEvaluationSummary").textContent,
    /desteklenen koşullar birlikte oluşmadı/
  );
  assert.match(diagnostic.textContent, /bir sorun olduğu anlamına gelmez/);
  assert.doesNotMatch(diagnostic.textContent, /hard-day|ruleId|threshold|not-low/);
  assert.match(document.querySelector("#aiContextStatus").textContent, /öneri oluşmadı/i);
  assert.doesNotMatch(document.querySelector("#aiContextStatus").textContent, /NUT-/);
  assert.equal(ui.getStatus().aiProposalGenerated, false);
  observedSleepMinutes = 330;
});

await test("Düşük enerji ve fazla yorgunluk ikinci sade öneriyi oluşturur", async () => {
  observedSleepMinutes = 420;
  observedEnergy = "low";
  observedFatigue = "high";
  document.querySelector("#aiConsentConfirm").checked = true;
  document.querySelector("#btnAiContextPreview").click();
  await settle();
  document.querySelector("#btnAiAnalysis").click();
  await settle();

  const output = document.querySelector("#aiAnalysisOutput");
  assert.equal(output.hidden, false);
  assert.match(document.querySelector("#aiAnalysisSummary").textContent, /belirgin yorgunluk/);
  assert.match(document.querySelector("#aiAnalysisEvidence").textContent, /Düşük enerji/);
  assert.match(document.querySelector("#aiAnalysisEvidence").textContent, /Fazla yorgunluk/);
  assert.match(document.querySelector("#aiAnalysisActionLabel").textContent, /Kısa bir mola/);
  assert.match(document.querySelector("#aiAnalysisConfidence").textContent, /Orta/);
  assert.ok(document.querySelector("#aiAnalysisUncertainty").childElementCount >= 2);
  assert.ok(document.querySelector("#aiAnalysisAlternatives").childElementCount >= 3);
  assert.match(document.querySelector("#aiAnalysisApproval").textContent, /kullanmak ister misin/);
  assert.doesNotMatch(output.textContent, /NUT-017|ruleId|eventId|0\.74/);
  observedSleepMinutes = 330;
  observedEnergy = "balanced";
  observedFatigue = "some";
});

await test("Son 7 günlük tekrar sade, açıklanabilir ve eylemsiz gösterilir", async () => {
  includePatternHistory = true;
  document.querySelector("#aiConsentConfirm").checked = true;
  document.querySelector("#btnAiContextPreview").click();
  await settle();
  document.querySelector("#btnAiPattern").click();
  await settle();

  const output = document.querySelector("#aiPatternOutput");
  assert.equal(output.hidden, false);
  assert.match(document.querySelector("#aiPatternSummary").textContent, /4 günün 3 gününde/);
  assert.equal(document.querySelector("#aiPatternEvidence").childElementCount, 3);
  assert.match(document.querySelector("#aiPatternEvidence").textContent, /Zordu bugün/);
  assert.match(document.querySelector("#aiPatternEvidence").textContent, /Uyku:/);
  assert.doesNotMatch(
    document.querySelector("#aiPatternEvidence").textContent,
    /core:|health:|eventId|pattern:/
  );
  assert.match(document.querySelector("#aiPatternConfidence").textContent, /Orta/);
  assert.match(document.querySelector("#aiPatternConfidence").textContent, /doğruluk olasılığı değildir/);
  assert.ok(document.querySelector("#aiPatternUncertainty").childElementCount >= 2);
  assert.ok(document.querySelector("#aiPatternAlternatives").childElementCount >= 3);
  assert.match(document.querySelector("#aiPatternApproval").textContent, /onay vermen veya işlem yapman gerekmiyor/);
  assert.match(document.querySelector("#aiPatternSkyBoundary").textContent, /Sky bu gözlemde kullanılmadı/);
  assert.doesNotMatch(output.textContent, /NUT-017|schemaVersion|rulesetId|observationId/);
  assert.equal(ui.getStatus().patternObservationGenerated, true);
  assert.equal(ui.getStatus().patternApprovalRequired, false);
  assert.equal(ui.getStatus().patternActionProposed, false);
  assert.equal(ui.getStatus().patternFeedbackRecorded, false);
  assert.equal(ui.getStatus().actionStarted, false);
  includePatternHistory = false;
});

await test("Kullanıcı gözlemi üç sade seçenekten biriyle doğrulayabilir", async () => {
  const controls = document.querySelector("#aiPatternFeedbackControls");
  const buttons = [...controls.querySelectorAll("[data-ai-pattern-feedback]")];
  assert.equal(controls.hidden, false);
  assert.deepEqual(
    buttons.map(button => button.textContent.trim()),
    ["Bana uyuyor", "Bana uymuyor", "Emin değilim"]
  );

  buttons[0].click();
  await settle();
  assert.equal(ui.getStatus().patternFeedbackRecorded, true);
  assert.equal(ui.getStatus().patternFeedbackResponse, "resonates");
  assert.equal(ui.getStatus().patternFeedbackPersisted, false);
  assert.equal(ui.getStatus().patternFeedbackChangedObservation, false);
  assert.equal(ui.getStatus().modelUpdated, false);
  assert.equal(buttons[0].getAttribute("aria-pressed"), "true");
  assert.match(
    document.querySelector("#aiPatternFeedbackStatus").textContent,
    /Geri bildirimin alındı: Bana uyuyor/
  );
  assert.match(
    document.querySelector("#aiPatternFeedbackStatus").textContent,
    /Yalnız bu ekran açıkken tutuluyor/
  );
});

await test("Geri bildirim değiştirilebilir ve yalnız son seçim görünür kalır", async () => {
  const previousObservation = ui.getStatus().patternObservationId;
  const button = document.querySelector(
    '[data-ai-pattern-feedback="does-not-resonate"]'
  );
  button.click();
  await settle();

  assert.equal(ui.getStatus().patternFeedbackResponse, "does-not-resonate");
  assert.equal(ui.getStatus().patternObservationId, previousObservation);
  assert.equal(button.getAttribute("aria-pressed"), "true");
  assert.equal(
    document.querySelector('[data-ai-pattern-feedback="resonates"]')
      .getAttribute("aria-pressed"),
    "false"
  );
  assert.match(
    document.querySelector("#aiPatternFeedbackStatus").textContent,
    /Bana uymuyor/
  );
  assert.doesNotMatch(
    document.querySelector("#aiPatternOutput").textContent,
    /feedback:|receipt:|observationId|schemaVersion|NUT-017/
  );
});

await test("Kapsam değişikliği bellekteki ve hazırlanmakta olan önizlemeyi düşürür", async () => {
  const sky = document.querySelector('[data-ai-context-source="sky"]');
  document.querySelector("#aiConsentConfirm").checked = true;
  sky.checked = true;
  sky.dispatchEvent(new window.Event("change", { bubbles: true }));
  assert.equal(document.querySelector("#aiConsentConfirm").checked, false);
  assert.equal(document.querySelector("#aiContextPreview").hidden, true);
  assert.equal(document.querySelector("#aiAnalysisOutput").hidden, true);
  assert.equal(ui.getStatus().hasRequestScopedContext, false);
  assert.match(document.querySelector("#aiContextStatus").textContent, /yeniden onay gerekir/);

  holdNextRequest = true;
  document.querySelector("#aiConsentConfirm").checked = true;
  document.querySelector("#btnAiContextPreview").click();
  await settle();
  const note = document.querySelector('[data-ai-context-class="note"]');
  note.checked = true;
  note.dispatchEvent(new window.Event("change", { bubbles: true }));
  releaseHeldRequest();
  await settle();
  assert.equal(ui.getStatus().hasRequestScopedContext, false);
  assert.equal(document.querySelector("#aiContextPreview").hidden, true);
});

await test("Temizle eylemi bağlamı, sayıları ve onay kutusunu temizler", async () => {
  document.querySelector('[data-ai-context-source="sky"]').checked = false;
  document.querySelector('[data-ai-context-class="note"]').checked = false;
  document.querySelector("#aiConsentConfirm").checked = true;
  document.querySelector("#btnAiContextPreview").click();
  await settle();
  assert.equal(ui.getStatus().hasRequestScopedContext, true);
  document.querySelector("#btnAiContextClear").click();
  assert.equal(ui.getStatus().hasRequestScopedContext, false);
  assert.equal(document.querySelector("#aiContextCounts").childElementCount, 0);
  assert.equal(document.querySelector("#aiContextPreview").hidden, true);
  assert.equal(document.querySelector("#aiAnalysisOutput").hidden, true);
  assert.equal(document.querySelector("#aiAnalysisSummary").textContent, "");
  assert.equal(document.querySelector("#aiAnalysisEvidence").childElementCount, 0);
  assert.equal(document.querySelector("#aiPatternEvidence").childElementCount, 0);
  assert.equal(document.querySelector("#aiPatternOutput").hidden, true);
  assert.equal(ui.getStatus().patternObservationGenerated, false);
  assert.equal(ui.getStatus().patternFeedbackRecorded, false);
  assert.equal(ui.getStatus().patternFeedbackResponse, null);
  assert.equal(document.querySelector("#aiPatternFeedbackControls").hidden, true);
  assert.equal(document.querySelector("#aiPatternFeedbackStatus").textContent, "");
  assert.equal(document.querySelector("#aiDecisionReceiptItems").childElementCount, 0);
  assert.equal(document.querySelector("#aiDecisionReceipt").hidden, true);
  assert.equal(ui.getStatus().receiptCount, 0);
  assert.equal(document.querySelector("#aiConsentConfirm").checked, false);
});

await test("UI onayı veya seçilen bilgiler kalıcı depolamaya ya da ağa yazılmaz", () => {
  assert.equal(window.localStorage.length, 0);
  for (const source of [
    uiSource,
    approvalBridgeSource,
    patternBridgeSource,
    patternFeedbackBridgeSource
  ]) {
    assert.doesNotMatch(
      source,
      /(?:localStorage|sessionStorage|indexedDB|fetch\s*\(|XMLHttpRequest|WebSocket\s*\()/
    );
  }
});

await test("Çok dönemli gözlem günlük, haftalık ve uzun dönem seçenekleri sunar", () => {
  assert.deepEqual([...document.querySelectorAll("#aiWindowDays option")].map(item => item.value), ["1", "7", "30", "90"]);
  for (const days of [1, 7, 30, 90]) {
    const window = ui.createContextWindow(new Date(2026, 9, 29, 12), days);
    assert.equal(1 + Math.round((Date.parse(window.endDate) - Date.parse(window.startDate)) / 86400000), days);
  }
  assert.throws(() => ui.createContextWindow(new Date(), 2), RangeError);
});

await test("Yeni gözlem açık onay olmadan veri toplamaz", async () => {
  const before = observed.length;
  document.querySelector("#aiConsentConfirm").checked = false;
  document.querySelector("#btnAiWindowObserve").click(); await settle();
  assert.equal(observed.length, before);
  assert.match(document.querySelector("#aiWindowOutput").textContent, /onayla/);
});

for (const days of [1, 7, 30, 90]) await test(`${days} günlük gözlem seçilen pencereyi ve kayıt kapsamını gösterir`, async () => {
  const select = document.querySelector("#aiWindowDays"); select.value = String(days);
  select.dispatchEvent(new window.Event("change", { bubbles: true }));
  document.querySelector("#aiConsentConfirm").checked = true;
  document.querySelector("#btnAiWindowObserve").click(); await settle();
  const requested = observed.at(-1).window;
  assert.equal(1 + Math.round((Date.parse(requested.endDate) - Date.parse(requested.startDate)) / 86400000), days);
  const text = document.querySelector("#aiWindowOutput").textContent;
  assert.match(text, /uygun kayıt var/); assert.match(text, /Tek günlük kayıt tekrar örüntüsü değildir/);
  assert.equal(document.querySelector("#aiConsentConfirm").checked, false);
});

await test("Dönem değişikliği eski gözlemi temizler ve yeni onay ister", () => {
  document.querySelector("#aiConsentConfirm").checked = true;
  document.querySelector("#aiWindowDays").dispatchEvent(new window.Event("change", { bubbles: true }));
  assert.equal(document.querySelector("#aiWindowOutput").textContent, "");
  assert.equal(document.querySelector("#aiConsentConfirm").checked, false);
});

await test("Çok dönemli istek sürerken kapsam değişirse eski sonuç gösterilmez", async () => {
  holdNextRequest = true;
  document.querySelector("#aiConsentConfirm").checked = true;
  document.querySelector("#btnAiWindowObserve").click(); await settle();
  document.querySelector("#aiWindowDays").dispatchEvent(new window.Event("change", { bubbles: true }));
  releaseHeldRequest(); await settle();
  assert.equal(document.querySelector("#aiWindowOutput").textContent, "");
  assert.equal(document.querySelector("#btnAiWindowObserve").disabled, false);
});

await test("Runtime dosyaları doğru sırayla yüklenir ve çevrimdışı kabuğa dahildir", async () => {
  const sourceIndex = indexSource.indexOf("ai-context-source-adapters.js");
  const uiIndex = indexSource.indexOf("ai-context-ui.mjs");
  const routerIndex = indexSource.indexOf("modules/router.js");
  assert.equal(sourceIndex > 0 && uiIndex > sourceIndex && routerIndex > uiIndex, true);
  for (const file of [
    "./modules/ai-context-source-adapters.js",
    "./modules/ai-context-bridge.mjs",
    "./modules/ai-analysis-bridge.mjs",
    "./modules/ai-approval-bridge.mjs",
    "./modules/ai-pattern-bridge.mjs",
    "./modules/ai-pattern-feedback-bridge.mjs",
    "./modules/ai-context-ui.mjs",
    "./Today-AI-Engine/src/context-builder.mjs",
    "./Today-AI-Engine/src/data-usage-consent.mjs",
    "./Today-AI-Engine/src/daily-support-analyzer.mjs",
    "./Today-AI-Engine/src/approval-decision-processor.mjs",
    "./Today-AI-Engine/src/decision-receipt-builder.mjs",
    "./Today-AI-Engine/src/pattern-observer.mjs",
    "./Today-AI-Engine/src/pattern-feedback-processor.mjs"
  ]) {
    assert.equal(swSource.includes(`"${file}"`), true, `${file} shell dışında`);
  }
  const shellBlock = swSource.match(
    /const APP_SHELL = \[([\s\S]*?)\n\];/
  )?.[1] || "";
  const shellFiles = [...shellBlock.matchAll(/"(\.\/[^"\n]*)"/g)]
    .map(match => match[1]);
  assert.equal(shellFiles.length, 155);
  assert.equal(new Set(shellFiles).size, shellFiles.length);
  await Promise.all(shellFiles.map(file =>
    access(new URL(`../${file.slice(2)}`, import.meta.url))
  ));
  assert.match(swSource, /today-v2-foundation-120/);
});

const watchInput = document.querySelector('[data-ai-context-class="wearable-steps"]');
const changeWatch = checked => { watchInput.checked = checked; watchInput.dispatchEvent(new window.Event("change", { bubbles: true })); };
await test("Saat AI sınıfları ayrı ve varsayılan kapalıdır", () => {
  const inputs = [...document.querySelectorAll('#aiWearableScopes input')];
  assert.equal(inputs.length, 3); assert.equal(inputs.every(input => !input.checked), true);
  assert.match(document.getElementById('aiWearableScopeNote').textContent, /yeniden onay/);
});
await test("Saat seçimi yeni onay ister ve açık sınıfı ayrı kapsamla gönderir", async () => {
  const before = observed.length; changeWatch(true);
  document.querySelector('#btnAiWindowObserve').click(); await settle();
  assert.equal(observed.length, before);
  includeWearableSamples = true;
  document.querySelector('#aiConsentConfirm').checked = true;
  document.querySelector('#btnAiWindowObserve').click(); await settle();
  const request = observed.at(-1);
  assert.equal(request.consent.permissions.health.dataClasses.includes('wearable-steps'), true);
  assert.equal(request.window.maxEventsPerSource, 366);
  assert.match(document.querySelector('#aiWindowOutput').textContent, /Saat: adım.*1234 adım/s);
  assert.match(document.querySelector('#aiWindowOutput').textContent, /Health Connect/);
  assert.equal(document.querySelector('#aiConsentConfirm').checked, false);
});
await test("Saat önizlemesi temizlenince hazır AI gözlemi ve onayı geçersiz olur", async () => {
  document.querySelector('#aiConsentConfirm').checked = true;
  window.dispatchEvent(new window.CustomEvent('today:wearable-preview-changed', { detail: { revision: 2 } }));
  assert.equal(document.querySelector('#aiWindowOutput').textContent, '');
  assert.equal(document.querySelector('#aiConsentConfirm').checked, false);
  assert.match(document.querySelector('#aiContextStatus').textContent, /Saat önizlemesi/);
});
await test("Geç dönen AI toplaması geri alınmış saat önizlemesini yeniden göstermez", async () => {
  holdNextRequest = true; document.querySelector('#aiConsentConfirm').checked = true;
  document.querySelector('#btnAiWindowObserve').click(); await settle();
  window.dispatchEvent(new window.CustomEvent('today:wearable-preview-changed', { detail: { revision: 3 } }));
  releaseHeldRequest(); await settle();
  assert.equal(document.querySelector('#aiWindowOutput').textContent, '');
  assert.equal(document.querySelector('#aiConsentConfirm').checked, false);
});
await test("Saat sınıfını kapatmak eski manuel kapsamı ve kaynak sınırını korur", async () => {
  changeWatch(false); includeWearableSamples = false;
  const period = document.querySelector('#aiWindowDays'); period.value = '7'; period.dispatchEvent(new window.Event('change'));
  document.querySelector('#aiConsentConfirm').checked = true;
  document.querySelector('#btnAiWindowObserve').click(); await settle();
  assert.equal(observed.at(-1).window.maxEventsPerSource, 31);
  assert.equal(observed.at(-1).consent.permissions.health.dataClasses.includes('wearable-steps'), false);
});

await test("Kaynak adaptörü kayıt sınırı uyarısı gözlemde görünür kalır", async () => {
  includeSourceWarning = true;
  document.querySelector('#aiConsentConfirm').checked = true;
  document.querySelector('#btnAiWindowObserve').click(); await settle();
  assert.match(document.querySelector('#aiWindowOutput').textContent, /bütün kayıtların eksiksiz özeti olmayabilir/);
  includeSourceWarning = false;
});
await test("İzin geri alınınca bekleyen toplama iptal olur ve sonuç geri gelmez", async () => {
  selectCoreHealthScopes();
  document.querySelector('[data-ai-context-class="daily-choice"]')
    .dispatchEvent(new window.Event("change", { bubbles: true }));
  holdNextRequest = true;
  document.querySelector("#aiConsentConfirm").checked = true;
  document.querySelector("#btnAiContextPreview").click();
  await settle();
  const { signal } = observed.at(-1);
  assert.equal(signal.aborted, false);
  assert.match(document.querySelector("[data-ai-permission-count]").textContent, /: 6$/);
  document.querySelector("[data-ai-revoke]").click();
  assert.equal(signal.aborted, true);
  releaseHeldRequest();
  await settle();
  assert.equal(document.querySelectorAll("[data-ai-context-class]:checked").length, 0);
  assert.equal(document.querySelector("#aiConsentConfirm").checked, false);
  assert.equal(ui.getStatus().hasRequestScopedContext, false);
  assert.match(document.querySelector("[data-ai-permission-count]").textContent, /: 0$/);
});
const failures = results.filter(result => !result.success);
failures.forEach(result => {
  console.error(`FAIL — ${result.name}`);
  console.error(result.error?.stack || result.error);
});
if (failures.length) process.exitCode = 1;
const passed = results.length - failures.length;
console.log(`NUT-017.9 Consent, Analysis, Decision, Pattern & Feedback UI: ${passed}/${results.length} başarılı`);

if (originalGlobals.window === undefined) delete globalThis.window;
else globalThis.window = originalGlobals.window;
if (originalGlobals.document === undefined) delete globalThis.document;
else globalThis.document = originalGlobals.document;
if (originalGlobals.TodayAIContextSources === undefined) {
  delete globalThis.TodayAIContextSources;
} else {
  globalThis.TodayAIContextSources = originalGlobals.TodayAIContextSources;
}
dom.window.close();
