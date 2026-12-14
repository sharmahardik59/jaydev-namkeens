import test from 'node:test';
import assert from 'node:assert/strict';

const DEFAULT_FLAGS = {
  maintenanceEnabled: false,
  comingSoonEnabled: false,
  versionCheckEnabled: false,
  forceUpdateEnabled: false,
  softUpdateEnabled: false,
  webReloadRequired: false,
  minSupportedVersion: '1.0.0',
  latestVersion: '1.0.0',
};

function parseSemver(v) {
  const cleaned = String(v).trim().replace(/^v/i, '').split('-')[0] || '0.0.0';
  const parts = cleaned.split('.').map((p) => {
    const n = Number.parseInt(p, 10);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  });
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
}

function compareSemver(current, target) {
  const a = parseSemver(current);
  const b = parseSemver(target);
  for (let i = 0; i < 3; i += 1) {
    if (a[i] < b[i]) return -1;
    if (a[i] > b[i]) return 1;
  }
  return 0;
}

function evaluateAppAccess(rawFlags, currentVersion, platform) {
  const flags = { ...DEFAULT_FLAGS, ...(rawFlags || {}) };
  if (flags.maintenanceEnabled) return { decision: 'block_maintenance', canAccessApp: false };
  if (flags.comingSoonEnabled) return { decision: 'block_coming_soon', canAccessApp: false };
  if (flags.versionCheckEnabled) {
    if (flags.forceUpdateEnabled && compareSemver(currentVersion, flags.minSupportedVersion) < 0) {
      return { decision: 'block_force_update', canAccessApp: false, platform };
    }
    if (flags.softUpdateEnabled && compareSemver(currentVersion, flags.latestVersion) < 0) {
      return { decision: 'prompt_soft_update', canAccessApp: true, platform };
    }
  }
  return { decision: 'allow', canAccessApp: true };
}

test('all runtime flags default to false and allow full access on web, android, and ios', () => {
  assert.equal(DEFAULT_FLAGS.maintenanceEnabled, false);
  assert.equal(DEFAULT_FLAGS.comingSoonEnabled, false);
  assert.equal(DEFAULT_FLAGS.versionCheckEnabled, false);
  assert.equal(DEFAULT_FLAGS.forceUpdateEnabled, false);
  assert.equal(DEFAULT_FLAGS.softUpdateEnabled, false);
  assert.equal(DEFAULT_FLAGS.webReloadRequired, false);

  for (const platform of ['web', 'android', 'ios']) {
    const res = evaluateAppAccess(DEFAULT_FLAGS, '1.0.0', platform);
    assert.equal(res.decision, 'allow');
    assert.equal(res.canAccessApp, true);
  }
});

test('maintenanceEnabled=true hard-blocks web, android, and ios completely', () => {
  for (const platform of ['web', 'android', 'ios']) {
    const res = evaluateAppAccess({ maintenanceEnabled: true }, '9.9.9', platform);
    assert.equal(res.decision, 'block_maintenance');
    assert.equal(res.canAccessApp, false);
  }
});

test('comingSoonEnabled=true hard-blocks web, android, and ios completely', () => {
  for (const platform of ['web', 'android', 'ios']) {
    const res = evaluateAppAccess({ comingSoonEnabled: true }, '9.9.9', platform);
    assert.equal(res.decision, 'block_coming_soon');
    assert.equal(res.canAccessApp, false);
  }
});

test('version check stays inactive when versionCheckEnabled=false even if forceUpdateEnabled=true', () => {
  const res = evaluateAppAccess(
    { versionCheckEnabled: false, forceUpdateEnabled: true, minSupportedVersion: '2.0.0' },
    '1.0.0',
    'android'
  );
  assert.equal(res.decision, 'allow');
  assert.equal(res.canAccessApp, true);
});

test('force update blocks older versions and allows supported versions when enabled', () => {
  const blocked = evaluateAppAccess(
    { versionCheckEnabled: true, forceUpdateEnabled: true, minSupportedVersion: '1.2.0' },
    '1.1.9',
    'ios'
  );
  assert.equal(blocked.decision, 'block_force_update');
  assert.equal(blocked.canAccessApp, false);

  const allowed = evaluateAppAccess(
    { versionCheckEnabled: true, forceUpdateEnabled: true, minSupportedVersion: '1.2.0' },
    '1.2.0',
    'ios'
  );
  assert.equal(allowed.decision, 'allow');
  assert.equal(allowed.canAccessApp, true);
});

test('soft update prompts newer version while keeping app accessible', () => {
  const prompt = evaluateAppAccess(
    { versionCheckEnabled: true, softUpdateEnabled: true, latestVersion: '1.3.0' },
    '1.2.0',
    'web'
  );
  assert.equal(prompt.decision, 'prompt_soft_update');
  assert.equal(prompt.canAccessApp, true);
});
