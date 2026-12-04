const path = require("node:path");
const {
  spawnSync
} = require("node:child_process");

const ROOT = path.resolve(
  __dirname,
  ".."
);

const TEST_GROUPS = Object.freeze([
  {
    file:
      "tests/nutrition-contracts.test.cjs",
    count: 60
  },
  {
    file: "tests/backup-export-port.test.mjs",
    count: 23
  },
  {
    file: "tests/backup-export-ui.test.mjs",
    count: 42
  },
  {
    file: "tests/collections-contract.test.mjs",
    count: 12
  },
  { file: "tests/plans-contract.test.mjs", count: 9 },
  { file: "tests/plans-store.test.mjs", count: 7 },
  { file: "tests/places-contract.test.mjs", count: 10 },
  { file: "tests/places-store.test.mjs", count: 6 },
  {
    file: "tests/backup-restore-preview.test.mjs",
    count: 48
  },
  {
    file: "tests/backup-recovery.test.mjs",
    count: 38
  },
  {
    file: "tests/language-resolver.test.cjs",
    count: 20
  },
  {
    file: "tests/core-tr-catalog.test.cjs",
    count: 12
  },
  {
    file: "tests/core-static-copy.test.cjs",
    count: 26
  },
  {
    file: "tests/core-save-status.test.cjs",
    count: 24
  },
  {
    file: "tests/calendar-copy.test.cjs",
    count: 13
  },
  {
    file: "tests/common-fallbacks.test.cjs",
    count: 8
  },
  {
    file: "tests/date-presentation.test.cjs",
    count: 12
  },
  {
    file: "tests/core-labels.test.cjs",
    count: 10
  },
  {
    file: "tests/update-copy.test.cjs",
    count: 8
  },
  {
    file: "tests/error-copy.test.cjs",
    count: 12
  },
  {
    file: "tests/startup-copy.test.cjs",
    count: 8
  },
  {
    file: "tests/statistics-copy.test.cjs",
    count: 8
  },
  {
    file:
      "tests/nutrition-storage.test.cjs",
    count: 50
  },
  {
    file:
      "tests/nutrition-migrations.test.cjs",
    count: 20
  },
  {
    file:
      "tests/nutrition-calculations.test.cjs",
    count: 84
  },
  {
    file:
      "tests/nutrition-profile.test.cjs",
    count: 82
  },
  {
    file:
      "tests/nutrition-library.test.cjs",
    count: 98
  },
  {
    file:
      "tests/nutrition-library-ui.test.cjs",
    count: 52
  },
  {
    file:
      "tests/nutrition-entry.test.cjs",
    count: 90
  },
  {
    file:
      "tests/nutrition-planning.test.cjs",
    count: 110
  },
  {
    file:
      "tests/nutrition-history.test.cjs",
    count: 54
  },
  {
    file:
      "tests/nutrition-ui.test.cjs",
    count: 106
  },
  {
    file:
      "tests/nutrition-consumption-editor.test.cjs",
    count: 27
  },
  {
    file:
      "tests/health-hub.test.cjs",
    count: 16
  },
  {
    file:
      "tests/adapter-interfaces.test.cjs",
    count: 42
  },
  {
    file:
      "tests/error-manager.test.cjs",
    count: 28
  },
  {
    file:
      "tests/migration-integration.test.cjs",
    count: 10
  },
  {
    file:
      "tests/migration.test.cjs",
    count: 31
  },
  {
    file:
      "tests/module-registry.test.cjs",
    count: 18
  },
  {
    file:
      "tests/router.test.cjs",
    count: 15
  },
  {
    file:
      "tests/focus-timer.test.mjs",
    count: 12
  },
  {
    file:
      "tests/service-worker-manager.test.cjs",
    count: 31
  },
  {
    file:
      "tests/startup-manager.test.cjs",
    count: 15
  },
  {
    file:
      "tests/static-regression.test.cjs",
    count: 30
  },
  {
    file:
      "tests/sw-event-regression.cjs",
    count: 38
  },
  {
    file: "tests/synthetic-session-usage.test.cjs",
    nodeTest: true,
    count: 6
  },
  {
    file:
      "tests/automation-contract.test.cjs",
    count: 8
  },
  {
    file:
      "tests/platform-browser-regression.test.cjs",
    count: 48
  }
]);

let passedCount = 0;
const failures = [];

TEST_GROUPS.forEach(group => {
  const result = spawnSync(
    process.execPath,
    group.nodeTest ? ["--test", "--test-reporter=tap", group.file] : [group.file],
    {
      cwd: ROOT,
      env: {
        ...process.env,
        TZ: "Europe/Istanbul"
      },
      encoding: "utf8",
      maxBuffer:
        16 * 1024 * 1024
    }
  );
  const output = [
    result.stdout,
    result.stderr
  ]
    .filter(Boolean)
    .join("");

  process.stdout.write(
    `\n=== ${group.file} ===\n`
  );
  process.stdout.write(output);

  const countMatches = group.nodeTest
    ? output.split(/\r?\n/).includes(`# pass ${group.count}`) &&
      output.split(/\r?\n/).includes(`# tests ${group.count}`)
    : output.includes(`${group.count}/${group.count}`);

  if (
    result.error ||
    result.status !== 0 ||
    !countMatches
  ) {
    failures.push({
      file: group.file,
      status: result.status,
      error: result.error?.message,
      expectedCount:
        group.count
    });
    return;
  }

  passedCount +=
    group.count;
});

const expectedCount =
  TEST_GROUPS.reduce(
    (sum, group) =>
      sum + group.count,
    0
  );

if (failures.length > 0) {
  console.error(
    "\nPlatform Regression Gate başarısız:",
    failures
  );
  process.exitCode = 1;
} else {
  console.log(
    `\nPlatform Regression Gate: ${passedCount}/${expectedCount} başarılı`
  );
}
