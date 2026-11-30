const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const vm = require("node:vm");

const UPDATED_INDEX = "index.html";

const updatedHtml = fs.readFileSync(
  UPDATED_INDEX,
  "utf8"
);

// Review the AUTH01 entry gate and worker changes; unrelated production hashes stay pinned.
const expectedProductionHashes = {
  "index.html":
    "d35cd1ec86a1ee4c4427b42bad1e6c2d4e71c62d7682be4b7d7e4c8f24294c3b",
  "sw.js":
    "2048e227add63368566a67138296d118135ca5f0100d7c5bdc7b8ba1e2c7de3d",
  "modules/adapter-interfaces.js":
    "af8ff0d53ef71fcc321f13bd30aecd4cb9f654789e6a1dd06e540bb676bdabe5",
  "modules/error-manager.js":
    "a58bddcc987af902ce05718f68b1c2e03e2ed8d7ebd1a6474c4806e6bcd59fd2",
  "modules/startup-manager.js":
    "054fc93946c437620cd3a5011b343f72541e7669491e9156c1282018fb06c96f",
  "modules/nutrition-contracts.js":
    "41fbd1b7dd61181b5c1ed997e109700562fdc55b03789709bbb06f5fce89f1a6",
  "modules/nutrition-calculations.js":
    "a0856ebfbc427d1b03ffb15511342dd826aeda2c05d8d9c519aa066f26ce2b52",
  "modules/nutrition-storage.js":
    "890aa886c634cb4f1f11a1dd7da3fdc4cff1442e4cfb25fd4fd29dfe2522dace",
  "modules/nutrition-migrations.js":
    "d43a0a7308d39edf0c1e9eb7767997144fbfa1aa6cbe1fee0e74cfed49e13f66",
  "modules/nutrition-profile.js":
    "7efb3344d961dd464cfec404934e2088e4dd56d4ea85ef552b962bc59f81f03c",
  "modules/nutrition-library.js":
    "a0904a2508ed28d3300144647ba53ef800f53860a92570d77e7b143d95c50d23",
  "modules/nutrition-library-ui.js":
    "d1211b95cc3cffc0871034f41f4b9a6257ddeff9548c750d5031d8875e2c818f",
  "modules/nutrition-entry.js":
    "5c4c0dd77c9053e1de12dafa5c60deea2da871a82ee4187eb2ed1825e81eec48",
  "modules/nutrition-planning.js":
    "2461fab9360d3d27d506a322215117dc55e4c973a22fcaebd3fa8b11b1551222",
  "modules/nutrition-history.js":
    "d08fdb158778fe543b98d4aad7c91bb65d1ccd66fbe4d3dddea8bf813ab3c025",
  "modules/nutrition-ui.js":
    "66d5811449440e94ba18c24d6e93ebe6cb20d16e40b718fbb9f673dc66a7324e",
  "storage.js":
    "b9127ee797b8e4927ed434136c7d3244022686b885488a457465ed28acf66f0f",
  "version.js":
    "c5981ed84fa0ada11197e439f8a36bf0f56f035ff9b4ec40ce73e38a597e38a5",
  "migration.js":
    "8862194d0b240944cc0cab9149fb923416e76498eedd33245b28f0d3ef8dba3d",
  "day-manager.js":
    "a99e2c56b72e7b970182c6395fa3ea049feb18200b63bfb2248ed58150f49e89",
  "state-manager.js":
    "e513c919ad4088f09a06d5890ce05578e955488254d6bf45af7ca54d5507d2d1",
  "router.js":
    "bd534ad4667ceb93b0e2f42af48ffa12452cb62bdfca05f12f59d54202ae9273",
  "module-registry.js":
    "1f435b4aa5de02b055efad7026a5f9394ddfc5810564ea057470a6a6f8c4d416",
  "service-worker-manager.js":
    "5444e7af03101053ed4a1357384ac8f20c947deb0caf4c7b5d9fdbebb76a4989"
};

const expectedHtmlIds = [
  "accSettings",
  "accSettingsBody",
  "accSettingsHead",
  "accStats",
  "accStatsArrow",
  "accStatsBody",
  "accStatsHead",
  "accSummary",
  "accSummaryBody",
  "accSummaryHead",
  "aiAnalysisActionLabel",
  "aiAnalysisAlternatives",
  "aiAnalysisApproval",
  "aiAnalysisConfidence",
  "aiAnalysisEvidence",
  "aiAnalysisOutput",
  "aiAnalysisRequest",
  "aiAnalysisSkyBoundary",
  "aiAnalysisSuggestion",
  "aiAnalysisSummary",
  "aiAnalysisTitle",
  "aiAnalysisUncertainty",
  "aiConsentConfirm",
  "aiConsentPurpose",
  "aiContextBoundaries",
  "aiContextCounts",
  "aiContextFilters",
  "aiContextPanel",
  "aiContextPreview",
  "aiContextPreviewTitle",
  "aiContextStatus",
  "aiContextTitle",
  "aiDecisionControls",
  "aiDecisionReceipt",
  "aiDecisionReceiptItems",
  "aiDecisionStatus",
  "aiEditPanel",
  "aiPatternAlternatives",
  "aiPatternApproval",
  "aiPatternConfidence",
  "aiPatternEvidence",
  "aiPatternFeedbackControls",
  "aiPatternFeedbackStatus",
  "aiPatternOutput",
  "aiPatternSkyBoundary",
  "aiPatternStatus",
  "aiPatternSummary",
  "aiPatternTitle",
  "aiPatternUncertainty",
  "aiReminderTime",
  "aiRuleEvaluation",
  "aiRuleEvaluationItems",
  "aiRuleEvaluationSummary",
  "aiRuleEvaluationTitle",
  "appContent",
  "area",
  "btnAiAnalysis",
  "btnAiApprove",
  "btnAiContextClear",
  "btnAiContextPreview",
  "btnAiEdit",
  "btnAiEditCancel",
  "btnAiEditSave",
  "btnAiPattern",
  "btnAiReject",
  "btnBackToPick",
  "btnBackupLaunch",
  "btnCalendar",
  "btnClearTodayLogs",
  "btnCoreFromModules",
  "btnCoreFromSettings",
  "btnExport",
  "btnFocusBack",
  "btnHealthLibraryCancel",
  "btnHealthLibrarySave",
  "btnHealthMealSubmit",
  "btnHealthNewFood",
  "btnHealthNewRecipe",
  "btnHealthNextDay",
  "btnHealthPreviousDay",
  "btnHealthRefresh",
  "btnHealthToday",
  "btnHomeFromPick",
  "btnModuleCore",
  "btnModuleFocus",
  "btnModuleHealth",
  "btnModulePlaces",
  "btnModulePlans",
  "btnModuleRadio",
  "btnModuleSky",
  "btnModulesFromHealth",
  "btnModulesFromSettings",
  "btnModulesFromSky",
  "btnOpenSettings",
  "btnOpenStats",
  "btnPlacesBack",
  "btnPlansBack",
  "btnRadioBack",
  "btnResetToday",
  "btnSettingsFromModules",
  "btnSettingsFromPick",
  "btnStart",
  "btnStats",
  "buildTag",
  "calGrid",
  "calHint",
  "calPill",
  "chart",
  "chartLabel",
  "chartMini",
  "chartSummary",
  "choiceADesc",
  "choiceATitle",
  "choiceBDesc",
  "choiceBTitle",
  "choiceCDesc",
  "choiceCTitle",
  "choices",
  "coreModulesHint",
  "fillGrad",
  "focusFinish",
  "focusMinutes",
  "focusPause",
  "focusRemaining",
  "focusResume",
  "focusStart",
  "focusStatus",
  "focusTitle",
  "focusTopic",
  "healthArchivedCount",
  "healthArchivedList",
  "healthArchivedSection",
  "healthArchivedTitle",
  "healthCurrentOnlyNote",
  "healthDashboard",
  "healthEntriesTitle",
  "healthEntryCount",
  "healthEntryList",
  "healthKnowledgeNote",
  "healthLibraryArchivedCount",
  "healthLibraryArchivedList",
  "healthLibraryArchivedSection",
  "healthLibraryCarbohydrate",
  "healthLibraryEditor",
  "healthLibraryEditorAmount",
  "healthLibraryEditorKind",
  "healthLibraryEditorName",
  "healthLibraryEditorNote",
  "healthLibraryEditorTitle",
  "healthLibraryEditorUnit",
  "healthLibraryEnergy",
  "healthLibraryFat",
  "healthLibraryFoodFields",
  "healthLibraryManageList",
  "healthLibraryManager",
  "healthLibraryManagerCount",
  "healthLibraryManagerStatus",
  "healthLibraryManagerTitle",
  "healthLibraryNote",
  "healthLibraryPreparation",
  "healthLibraryProtein",
  "healthLibraryRecipeFields",
  "healthLibraryResultCount",
  "healthLibraryResults",
  "healthLibrarySearch",
  "healthLibrarySelected",
  "healthLibrarySelectedCount",
  "healthLibraryTags",
  "healthLibraryType",
  "healthMealForm",
  "healthMealName",
  "healthMealTitle",
  "healthMealType",
  "healthPlanCount",
  "healthPlanTitle",
  "healthPlannedMeals",
  "healthRecipeIngredientCount",
  "healthRecipeIngredientResultCount",
  "healthRecipeIngredientResults",
  "healthRecipeIngredientSearch",
  "healthRecipeIngredientSelected",
  "healthStatus",
  "healthSummaryText",
  "healthTitle",
  "healthTodayLabel",
  "healthWaterTitle",
  "homeTitle",
  "line",
  "moduleCoreDesc",
  "moduleCoreTitle",
  "moduleFocusDesc",
  "moduleFocusTitle",
  "moduleHealthDesc",
  "moduleHealthTitle",
  "modulePlacesDesc",
  "modulePlacesTitle",
  "modulePlansDesc",
  "modulePlansTitle",
  "moduleSkyDesc",
  "moduleSkyTitle",
  "modulesTitle",
  "monthTitle",
  "note",
  "pickTitle",
  "pillDate",
  "placeAddress",
  "placeCancel",
  "placeCity",
  "placeName",
  "placeNote",
  "placeSave",
  "placeState",
  "placeUrl",
  "placesForm",
  "placesStatus",
  "placesTitle",
  "placesVisited",
  "placesWant",
  "planCancel",
  "planDay",
  "planDayRow",
  "planNote",
  "planSave",
  "planState",
  "planTitle",
  "plansDay",
  "plansDoing",
  "plansDone",
  "plansForm",
  "plansNext",
  "plansStatus",
  "plansTitle",
  "radioPanel",
  "radioTitle",
  "settingsCards",
  "settingsGeneralPane",
  "settingsGeneralTitle",
  "settingsNotificationHost",
  "settingsSecurityPane",
  "settingsSecurityTitle",
  "settingsStatisticsBack",
  "settingsSuggestionsPane",
  "settingsSuggestionsTitle",
  "skipToContent",
  "skyTitle",
  "statusHome",
  "statusModules",
  "statusPick",
  "summaryText",
  "themeSelect",
  "todayLock",
  "todayPrivate",
  "todaySecuritySettings"
];

function sha256(path) {
  return crypto
    .createHash("sha256")
    .update(fs.readFileSync(path))
    .digest("hex");
}

function matches(source, pattern) {
  return [
    ...source.matchAll(pattern)
  ].map((match) => match[1]);
}

function sorted(values) {
  return [...values].sort();
}

const results = [];

function test(name, callback) {
  try {
    callback();
    results.push({
      name,
      success: true
    });
  } catch (error) {
    results.push({
      name,
      success: false,
      error: error.message
    });
  }
}

test(
  "Üretim index'i NUT-018 taban çizgisini ve iOS genişlik sınırını koruyor",
  () => {
    assert.equal(
      sha256(UPDATED_INDEX),
      expectedProductionHashes[
        "index.html"
      ]
    );

    const constrainedSingleColumns = [
      ...updatedHtml.matchAll(
        /grid-template-columns:\s*minmax\(0,\s*1fr\);/g
      )
    ];

    assert.equal(
      constrainedSingleColumns.length,
      4
    );
    assert.match(
      updatedHtml,
      /\.healthDashboard\s*\{[^}]*width:\s*100%;[^}]*min-width:\s*0;/s
    );
    assert.match(
      updatedHtml,
      /\.healthCard\s*\{[^}]*width:\s*100%;[^}]*min-width:\s*0;[^}]*max-width:\s*100%;/s
    );
    assert.match(
      updatedHtml,
      /\.healthLibraryControls\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1\.25fr\)\s+minmax\(112px,\s*\.75fr\);[^}]*min-width:\s*0;/s
    );
    assert.match(
      updatedHtml,
      /\.healthLibraryEditorGrid\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1\.2fr\)\s+minmax\(0,\s*\.55fr\)\s+minmax\(92px,\s*\.65fr\);[^}]*min-width:\s*0;/s
    );
  }
);

test(
  "Yirmi dört üretim dosyası NUT-018 parmak izleriyle aynı",
  () => {
    Object.entries(
      expectedProductionHashes
    ).forEach(([relativePath, expectedHash]) => {
      const targetPath =
        relativePath.includes("/")
          ? relativePath
          : (
              relativePath.endsWith(".js") &&
              relativePath !== "sw.js"
                ? `modules/${relativePath}`
                : relativePath
            );

      assert.equal(
        sha256(targetPath),
        expectedHash,
        relativePath
      );
    });
  }
);

test(
  "Güncel 253 HTML kimliği benzersiz",
  () => {
    const updatedIds = matches(
      updatedHtml,
      /\bid="([^"]+)"/g
    );

    assert.equal(updatedIds.length, 253);
    assert.equal(
      new Set(updatedIds).size,
      updatedIds.length
    );
    assert.deepEqual(
      sorted(updatedIds),
      expectedHtmlIds
    );
  }
);

test(
  "Yedi görünüm, Radio dahil doğrulanıyor",
  () => {
    const updatedViews = matches(
      updatedHtml,
      /\bdata-view="([^"]+)"/g
    );

    const physicalUpdatedViews =
      updatedViews.filter(
        view => !view.includes("$")
      );

    assert.deepEqual(
      sorted(
        new Set(
          physicalUpdatedViews
        )
      ),
      [
        "calendar",
        "focus",
        "health",
        "home",
        "modules",
        "pick",
        "places",
        "plans",
        "radio",
        "sky"
      ]
    );
  }
);

test(
  "AI, Connect ve beslenme veri katmanları Router öncesinde doğru sırada yükleniyor",
  () => {
    const scripts = matches(
      updatedHtml,
      /<script(?:\s+type="module")?\s+src="([^"]+)"\s*><\/script>/g
    );

    assert.deepEqual(scripts, [
      "./modules/error-manager.js",
      "./modules/service-worker-manager.js",
      "./modules/storage.js",
      "./modules/version.js",
      "./modules/migration.js",
      "./modules/day-manager.js",
      "./modules/state-manager.js",
      "./modules/adapter-interfaces.js",
      "./modules/nutrition-contracts.js",
      "./modules/nutrition-calculations.js",
      "./modules/nutrition-storage.js",
      "./modules/nutrition-migrations.js",
      "./modules/nutrition-profile.js",
      "./modules/nutrition-library.js",
      "./modules/nutrition-entry.js",
      "./modules/nutrition-planning.js",
      "./modules/nutrition-history.js",
      "./modules/nutrition-ui.js",
      "./modules/nutrition-consumption-editor.js",
      "./modules/nutrition-library-ui.js",
      "./modules/health-hub.js",
      "./vendor/moment/moment.min.js",
      "./vendor/moment-timezone/moment-timezone-with-data.min.js",
      "./vendor/astronomy-engine/astronomy.browser.min.js",
      "./modules/sky-birth-profile.js",
      "./modules/sky-place-catalog.js",
      "./modules/sky-house-core.js",
      "./modules/sky-calculation-core.js",
      "./modules/sky-observation-context.js",
      "./modules/sky-moment-core.js",
      "./modules/core-sky-link.js",
      "./modules/sky-periods-core.js",
      "./modules/sky-natal-ui.js",
      "./modules/sky-today-ui.js",
      "./modules/sky-periods-ui.js",
      "./modules/core-sky-link-ui.js",
      "./modules/sky-hub.js",
      "./modules/ai-context-source-adapters.js",
      "./modules/core-static-copy-ui.mjs",
      "./modules/backup-export-ui.mjs",
      "./modules/ai-context-ui.mjs",
      "./modules/health-wearable-ui.mjs",
      "./modules/notification-ui.mjs",
      "./modules/radio-ui.mjs",
      "./modules/focus-ui.mjs",
      "./modules/plans-ui.mjs",
      "./modules/places-ui.mjs",
      "./modules/router.js",
      "./modules/module-registry.js",
      "./modules/startup-manager.js",
      "./modules/application-lock-entry.mjs"
    ]);
  }
);

test(
  "Adaptör arayüzü bağlantısı index içinde yalnız bir kez bulunuyor",
  () => {
    const scriptLine =
      '<script src="./modules/adapter-interfaces.js"></script>\n';

    assert.equal(
      updatedHtml
        .split(scriptLine)
        .length,
      2
    );
  }
);

test(
  "Migration doğru sırada çalışma zamanına alındı ve eski Bridge pasif kaldı",
  () => {
    assert.ok(
      updatedHtml.includes(
        "./modules/migration.js"
      )
    );
    assert.equal(
      updatedHtml.includes(
        "./modules/bridge.js"
      ),
      false
    );
  }
);

test(
  "Migration state yüklenmeden önce Startup Manager kapısında çalışıyor",
  () => {
    const migrationPosition =
      updatedHtml.indexOf(
        "window.TodayMigration.run()"
      );
    const statePosition =
      updatedHtml.indexOf(
        "window.TodayState.load()"
      );

    assert.ok(
      migrationPosition > -1
    );
    assert.ok(
      statePosition > -1
    );
    assert.ok(
      migrationPosition <
        statePosition
    );
    assert.ok(
      updatedHtml.includes(
        "TODAY-MIGRATION-UNKNOWN"
      )
    );
  }
);

test(
  "Today Core soru ve kalıcı seçim kodları korunuyor",
  () => {
    [
      "Bugün sende ne oldu?",
      'data-choice="A"',
      'data-choice="B"',
      'data-choice="C"',
      "Bir şey oldu ama adı yok",
      "Her şey çok net",
      "Zordu bugün"
    ].forEach((text) => {
      assert.ok(
        updatedHtml.includes(text),
        text
      );
    });
  }
);

test(
  "Inline uygulama Startup Manager kapısından başlıyor",
  () => {
    assert.ok(
      updatedHtml.includes(
        "window.TodayStartup.start({"
      )
    );
    assert.ok(
      updatedHtml.includes(
        'serviceWorkerUrl: "./sw.js"'
      )
    );
    assert.equal(
      updatedHtml.includes(
        "if (!window.TodayDay)"
      ),
      false
    );
    assert.equal(
      updatedHtml.includes(
        "if (!window.TodayState)"
      ),
      false
    );
  }
);

test(
  "Startup Manager Service Worker kaydını güncelleme yöneticisine devrediyor",
  () => {
    const startup = fs.readFileSync(
      "modules/startup-manager.js",
      "utf8"
    );

    assert.ok(
      startup.includes(
        "window.TodayServiceWorker"
      )
    );
    assert.ok(
      startup.includes(
        "updateManager.start({"
      )
    );
    assert.ok(
      startup.includes(
        "managerAvailable"
      )
    );
    assert.ok(
      startup.includes(
        '"today:service-worker-update-error"'
      )
    );
  }
);

test(
  "Inline uygulama merkezi hata yöneticisi sözleşmesini doğruluyor",
  () => {
    assert.ok(
      updatedHtml.includes(
        "const errorManager ="
      )
    );
    assert.ok(
      updatedHtml.includes(
        "window.TodayErrors;"
      )
    );
    assert.ok(
      updatedHtml.includes(
        "errorManager?.getState?.().initialized"
      )
    );
    assert.ok(
      updatedHtml.includes(
        "TODAY-STARTUP-004"
      )
    );
    assert.ok(
      updatedHtml.includes(
        "TODAY-STARTUP-005"
      )
    );
  }
);

test(
  "Service Worker ve state hataları sessizce yutulmuyor",
  () => {
    assert.equal(
      updatedHtml.includes(
        ".catch(() => {})"
      ),
      false
    );
    assert.ok(
      updatedHtml.includes(
        '"today:service-worker-error"'
      )
    );
    assert.ok(
      updatedHtml.includes(
        'errorCode: "TODAY-STATE-001"'
      )
    );
    assert.ok(
      updatedHtml.includes(
        '"today:stateerror"'
      )
    );
    assert.ok(
      updatedHtml.includes(
        "reportError("
      )
    );
  }
);

test(
  "Görünüm geçişleri yalnızca Today Router üzerinden yapılıyor",
  () => {
    assert.ok(
      updatedHtml.includes(
        "const router = window.TodayRouter;"
      )
    );
    assert.ok(
      updatedHtml.includes(
        'router.init({'
      )
    );
    assert.ok(
      updatedHtml.includes(
        'router.navigate("statistics")'
      )
    );
    assert.ok(
      updatedHtml.includes(
        'router.navigate("settings")'
      )
    );
    assert.ok(
      updatedHtml.includes(
        'router.backTo("modules")'
      )
    );
    assert.ok(
      updatedHtml.includes(
        'router.backTo("pick")'
      )
    );
    assert.equal(
      /\bshowView\s*\(/.test(updatedHtml),
      false
    );
  }
);

test(
  "Modül açma akışı yalnızca Today Modules üzerinden yönetiliyor",
  () => {
    assert.ok(
      updatedHtml.includes(
        "const moduleRegistry ="
      )
    );
    assert.ok(
      updatedHtml.includes(
        "window.TodayModules;"
      )
    );
    assert.ok(
      updatedHtml.includes(
        "moduleRegistry.init({"
      )
    );
    assert.equal(
      updatedHtml.includes(
        "openTodayCore"
      ),
      false
    );
    assert.equal(
      updatedHtml.includes(
        "openTodayHealth"
      ),
      false
    );
    assert.equal(
      updatedHtml.includes(
        "openTodaySky"
      ),
      false
    );
    assert.equal(
      updatedHtml.includes(
        'moduleName === "core"'
      ),
      false
    );
    assert.equal(
      updatedHtml.includes(
        'moduleName === "health"'
      ),
      false
    );
    assert.equal(
      updatedHtml.includes(
        'moduleName === "sky"'
      ),
      false
    );
  }
);

test(
  "Yedi modül kartı ve on iki alt navigasyon tetikleyicisi korunuyor",
  () => {
    assert.deepEqual(
      matches(
        updatedHtml,
        /\bdata-module="([^"]+)"/g
      ),
      [
        "core",
        "health",
        "sky",
        "radio",
        "focus",
        "plans",
        "places"
      ]
    );
    assert.deepEqual(
      matches(
        updatedHtml,
        /\bdata-open-module="([^"]+)"/g
      ),
      [
        "core",
        "health",
        "sky",
        "radio",
        "core",
        "health",
        "sky",
        "radio",
        "core",
        "health",
        "sky",
        "radio"
      ]
    );
  }
);

test(
  "Inline JavaScript sözdizimi geçerli",
  () => {
    const inlineScripts = [
      ...updatedHtml.matchAll(
        /<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi
      )
    ]
      .map((match) => match[1])
      .filter((script) => script.trim());

    assert.equal(inlineScripts.length, 1);

    new vm.Script(inlineScripts[0], {
      filename: "index.inline.js"
    });
  }
);

test(
  "Router JavaScript sözdizimi geçerli",
  () => {
    const router = fs.readFileSync(
      "modules/router.js",
      "utf8"
    );

    new vm.Script(router, {
      filename: "router.js"
    });
  }
);

test(
  "Module Registry JavaScript sözdizimi geçerli",
  () => {
    const registry = fs.readFileSync(
      "modules/module-registry.js",
      "utf8"
    );

    new vm.Script(registry, {
      filename: "module-registry.js"
    });
  }
);

test(
  "Central Error Manager JavaScript sözdizimi geçerli",
  () => {
    const errorManager =
      fs.readFileSync(
        "modules/error-manager.js",
        "utf8"
      );

    new vm.Script(errorManager, {
      filename: "error-manager.js"
    });
  }
);

test(
  "Schema & Migration Orchestrator JavaScript sözdizimi geçerli",
  () => {
    const migration =
      fs.readFileSync(
        "modules/migration.js",
        "utf8"
      );

    new vm.Script(migration, {
      filename: "migration.js"
    });

    assert.equal(
      migration.includes(
        "localStorage.removeItem"
      ),
      false
    );
  }
);

test(
  "Service Worker Update Manager JavaScript sözdizimi geçerli",
  () => {
    const manager = fs.readFileSync(
      "modules/service-worker-manager.js",
      "utf8"
    );

    new vm.Script(manager, {
      filename:
        "service-worker-manager.js"
    });

    assert.equal(
      manager.includes(
        "localStorage"
      ),
      false
    );
    assert.equal(
      manager.includes(
        "sessionStorage"
      ),
      false
    );
  }
);

test(
  "AI, Connect ve beslenmenin servis ile görünür UI katmanları JavaScript sözdizimi geçerli",
  () => {
    const adapters =
      fs.readFileSync(
        "modules/adapter-interfaces.js",
        "utf8"
      );

    new vm.Script(adapters, {
      filename:
        "adapter-interfaces.js"
    });

    const profile =
      fs.readFileSync(
        "modules/nutrition-profile.js",
        "utf8"
      );

    new vm.Script(profile, {
      filename:
        "nutrition-profile.js"
    });

    const library =
      fs.readFileSync(
        "modules/nutrition-library.js",
        "utf8"
      );

    new vm.Script(library, {
      filename:
        "nutrition-library.js"
    });

    const entry =
      fs.readFileSync(
        "modules/nutrition-entry.js",
        "utf8"
      );

    new vm.Script(entry, {
      filename:
        "nutrition-entry.js"
    });

    const planning =
      fs.readFileSync(
        "modules/nutrition-planning.js",
        "utf8"
      );

    new vm.Script(planning, {
      filename:
        "nutrition-planning.js"
    });

    const history =
      fs.readFileSync(
        "modules/nutrition-history.js",
        "utf8"
      );

    new vm.Script(history, {
      filename:
        "nutrition-history.js"
    });

    const nutritionUI =
      fs.readFileSync(
        "modules/nutrition-ui.js",
        "utf8"
      );

    new vm.Script(nutritionUI, {
      filename:
        "nutrition-ui.js"
    });

    const nutritionLibraryUI =
      fs.readFileSync(
        "modules/nutrition-library-ui.js",
        "utf8"
      );

    new vm.Script(nutritionLibraryUI, {
      filename:
        "nutrition-library-ui.js"
    });

    [
      "window.TodayAI",
      "window.TodayConnect",
      "requestProposal",
      "prepareAction",
      "approveAction",
      "requiresApproval"
    ].forEach(text => {
      assert.ok(
        adapters.includes(text),
        text
      );
    });

    [
      "window.TodayNutritionProfile",
      "createGoalVersion",
      "acceptGoalDraft",
      "userConfirmed"
    ].forEach(text => {
      assert.ok(
        profile.includes(text),
        text
      );
    });

    [
      "window.TodayNutritionLibrary",
      "createFood",
      "createRecipe",
      "restoreItem",
      "acceptDraft",
      "getConstraintWarnings"
    ].forEach(text => {
      assert.ok(
        library.includes(text),
        text
      );
    });

    [
      "window.TodayNutritionPlanning",
      "createPlan",
      "reschedulePlannedMeal",
      "acceptPlanDraft",
      "consumePlannedMeal"
    ].forEach(text => {
      assert.ok(
        planning.includes(text),
        text
      );
    });

    [
      "window.TodayNutritionEntry",
      "logMeal",
      "logHydration",
      "logPlannedMeal",
      "acceptDraft"
    ].forEach(text => {
      assert.ok(
        entry.includes(text),
        text
      );
    });

    [
      "window.TodayNutritionHistory",
      "loadDay",
      "archiveEntry",
      "restoreEntry",
      "confirmEntryArchive"
    ].forEach(text => {
      assert.ok(
        history.includes(text),
        text
      );
    });

    [
      "window.TodayNutritionUI",
      "TodayNutritionEntry",
      "TodayNutritionPlanning",
      "confirmPlanConsumption",
      "data-health-water-ml"
    ].forEach(text => {
      assert.ok(
        nutritionUI.includes(text),
        text
      );
    });

    [
      "window.TodayNutritionLibraryUI",
      "createFood",
      "updateFood",
      "createRecipe",
      "updateRecipe",
      "archiveItem",
      "restoreItem",
      "data-health-library-management-action"
    ].forEach(text => {
      assert.ok(
        nutritionLibraryUI.includes(text),
        text
      );
    });
  }
);

test(
  "Adaptör sınırı UI, kalıcı veri anahtarı ve gerçek ağ sağlayıcısına doğrudan bağlanmıyor",
  () => {
    const adapters =
      fs.readFileSync(
        "modules/adapter-interfaces.js",
        "utf8"
      );

    [
      "localStorage",
      "sessionStorage",
      "today_app_v10",
      "today_store_v2",
      "today_store_v2_backup",
      "querySelector",
      "getElementById",
      "createElement",
      "fetch(",
      "XMLHttpRequest",
      "WebSocket",
      "navigator."
    ].forEach(text => {
      assert.equal(
        adapters.includes(text),
        false,
        text
      );
    });
  }
);

test(
  "Startup Manager AI ve Connect sözleşmelerini uygulama başlamadan doğruluyor",
  () => {
    const startup =
      fs.readFileSync(
        "modules/startup-manager.js",
        "utf8"
      );

    [
      '"TodayAI"',
      '"TodayConnect"',
      '"requestProposal"',
      '"prepareAction"',
      '"approveAction"',
      "ADAPTER_INTERFACE_VERSION",
      "MAX_PENDING_ACTIONS"
    ].forEach(text => {
      assert.ok(
        startup.includes(text),
        text
      );
    });
  }
);

test(
  "Normal ürün akışı gerçek AI veya Connect sağlayıcısı kaydetmiyor",
  () => {
    const inlineScript =
      [
        ...updatedHtml.matchAll(
          /<script>([\s\S]*?)<\/script>/gi
        )
      ]
        .map(match => match[1])
        .join("\n");

    [
      "TodayAI.registerAdapter",
      "TodayConnect.registerAdapter",
      "requestProposal(",
      "prepareAction(",
      "approveAction("
    ].forEach(text => {
      assert.equal(
        inlineScript.includes(text),
        false,
        text
      );
    });
  }
);

test(
  "foundation-010 geçişi eski hazır olayı ve registration keşfiyle korunuyor",
  () => {
    const manager = fs.readFileSync(
      "modules/service-worker-manager.js",
      "utf8"
    );
    const startup = fs.readFileSync(
      "modules/startup-manager.js",
      "utf8"
    );

    assert.ok(
      manager.includes(
        '"today:service-worker-ready"'
      )
    );
    assert.ok(
      manager.includes(
        ".getRegistration()"
      )
    );
    assert.ok(
      manager.includes(
        "event.detail.registration"
      )
    );
    assert.ok(
      startup.includes(
        "registration:"
      )
    );
  }
);

test(
  "Service Worker foundation-120 ve 155 dosyalık kabuk kullanıyor",
  () => {
    const sw = fs.readFileSync(
      "sw.js",
      "utf8"
    );
    const shellMatch = sw.match(
      /const APP_SHELL = \[([\s\S]*?)\];/
    );

    assert.ok(
      sw.includes(
        'const VERSION = "today-v2-foundation-120"'
      )
    );
    assert.ok(shellMatch);

    const shellEntries = matches(
      shellMatch[1],
      /"([^"]+)"/g
    );

    assert.equal(shellEntries.length, 155);
    assert.equal(new Set(shellEntries).size, shellEntries.length);
    shellEntries.forEach(entry => {
      assert.ok(fs.existsSync(entry), `Eksik çevrimdışı kabuk dosyası: ${entry}`);
    });

    // Classic scripts and the AI module entry must all be available offline.
    matches(updatedHtml, /<script(?:\s+type="module")?\s+src="([^"]+)"\s*><\/script>/g)
      .forEach(path => assert.ok(shellEntries.includes(path), path));
    assert.equal(
      shellEntries.filter(
        (entry) =>
          entry ===
          "./modules/error-manager.js"
      ).length,
      1
    );
    assert.equal(
      shellEntries.filter(
        (entry) =>
          entry ===
          "./modules/service-worker-manager.js"
      ).length,
      1
    );
    assert.equal(
      shellEntries.filter(
        (entry) =>
          entry ===
          "./modules/migration.js"
      ).length,
      1
    );
    assert.equal(
      shellEntries.filter(
        (entry) =>
          entry ===
          "./modules/adapter-interfaces.js"
      ).length,
      1
    );
    assert.equal(
      shellEntries.filter(
        (entry) =>
          entry ===
            "./modules/nutrition-contracts.js"
      ).length,
      1
    );
    assert.equal(
      shellEntries.filter(
        (entry) =>
          entry ===
            "./modules/nutrition-calculations.js"
      ).length,
      1
    );
    assert.equal(
      shellEntries.filter(
        (entry) =>
          entry ===
          "./modules/nutrition-storage.js"
      ).length,
      1
    );
    assert.equal(
      shellEntries.filter(
        (entry) =>
          entry ===
          "./modules/nutrition-migrations.js"
      ).length,
      1
    );
    assert.equal(
      shellEntries.filter(
        (entry) =>
          entry ===
          "./modules/nutrition-profile.js"
      ).length,
      1
    );
    assert.equal(
      shellEntries.filter(
        (entry) =>
          entry ===
          "./modules/nutrition-library.js"
      ).length,
      1
    );
    assert.equal(
      shellEntries.filter(
        (entry) =>
          entry ===
          "./modules/nutrition-entry.js"
      ).length,
      1
    );
    assert.equal(
      shellEntries.filter(
        (entry) =>
          entry ===
          "./modules/nutrition-planning.js"
      ).length,
      1
    );
    assert.equal(
      shellEntries.filter(
        (entry) =>
          entry ===
          "./modules/nutrition-history.js"
      ).length,
      1
    );
    assert.equal(
      shellEntries.filter(
        (entry) =>
          entry ===
          "./modules/nutrition-ui.js"
      ).length,
      1
    );
    assert.equal(
      shellEntries.filter(
        (entry) =>
          entry ===
          "./modules/nutrition-library-ui.js"
      ).length,
      1
    );
    assert.equal(
      shellEntries.filter(
        (entry) =>
          entry ===
          "./modules/router.js"
      ).length,
      1
    );
    assert.equal(
      shellEntries.filter(
        (entry) =>
          entry ===
          "./modules/module-registry.js"
      ).length,
      1
    );
    assert.equal(
      shellEntries.filter(
        (entry) =>
          entry ===
          "./modules/startup-manager.js"
      ).length,
      1
    );
  }
);

test(
  "Service Worker 005 güvenlik düzeltmelerini koruyor",
  () => {
    const sw = fs.readFileSync(
      "sw.js",
      "utf8"
    );

    [
      'new Request(url, { cache: "reload" })',
      "cacheName !== CACHE_NAME",
      'cache.put("./index.html", response.clone())'
    ].forEach((text) => {
      assert.ok(sw.includes(text), text);
    });

    assert.equal(
      sw.includes("caches.match("),
      false
    );
  }
);

test(
  "Service Worker bekleme ve açık onay sözleşmesini kullanıyor",
  () => {
    const sw = fs.readFileSync(
      "sw.js",
      "utf8"
    );
    const installBlock =
      sw.match(
        /self\.addEventListener\("install"[\s\S]*?\n\}\);/
      )?.[0] || "";

    assert.ok(
      sw.includes(
        '"TODAY_ACTIVATE_UPDATE"'
      )
    );
    assert.ok(
      sw.includes(
        'self.addEventListener("message"'
      )
    );
    assert.ok(
      sw.includes(
        "event.data.type !== ACTIVATE_MESSAGE"
      )
    );
    assert.ok(
      sw.includes(
        "self.skipWaiting()"
      )
    );
    assert.equal(
      installBlock.includes(
        "skipWaiting"
      ),
      false
    );
  }
);

const failed = results.filter(
  (result) => !result.success
);

results.forEach((result) => {
  const prefix = result.success
    ? "PASS"
    : "FAIL";
  const suffix = result.error
    ? ` — ${result.error}`
    : "";

  console.log(
    `${prefix}: ${result.name}${suffix}`
  );
});

console.log(
  `Static Regression: ${
    results.length - failed.length
  }/${results.length} başarılı`
);

if (failed.length > 0) {
  process.exitCode = 1;
}
