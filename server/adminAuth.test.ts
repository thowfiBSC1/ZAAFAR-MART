import assert from 'node:assert/strict';
import test from 'node:test';
import {
  hashPassword,
  loadCredentialFromEnv,
  normalizeUsername,
  parseCookieHeader,
  RateLimiter,
  SessionStore,
  validateNewAdminCredentials,
  verifyOriginMatchesHost,
  verifyPassword,
} from './adminAuth';

test('hashPassword uses unique random salts and verifyPassword is case-sensitive', () => {
  const hashA = hashPassword('SamplePass123');
  const hashB = hashPassword('SamplePass123');
  assert.notEqual(hashA, hashB);
  assert.equal(verifyPassword('SamplePass123', hashA), true);
  assert.equal(verifyPassword('samplepass123', hashA), false);
  assert.equal(verifyPassword('SamplePass123 ', hashA), false);
  assert.equal(verifyPassword('wrong', hashA), false);
  assert.equal(verifyPassword('SamplePass123', 'not-a-valid-hash'), false);
});

test('normalizeUsername trims whitespace and lowercases', () => {
  assert.equal(normalizeUsername('  ZaafarThowfi  '), 'zaafarthowfi');
});

test('RateLimiter locks out after 5 failures and resets on success', () => {
  const limiter = new RateLimiter(5, 60_000, 120_000);
  const keys = ['ip:1.2.3.4', 'user:owner'];
  const start = 1_000_000;

  for (let i = 1; i <= 4; i++) {
    const res = limiter.recordFailure(keys, start + i * 100);
    assert.equal(res.locked, false);
    assert.equal(res.remainingAttempts, 5 - i);
  }
  const fifth = limiter.recordFailure(keys, start + 500);
  assert.equal(fifth.locked, true);
  assert.equal(fifth.lockoutRemainingSec, 120);
  assert.equal(limiter.getLockoutRemainingSec(keys, start + 1000) > 0, true);

  limiter.reset(keys);
  assert.equal(limiter.getLockoutRemainingSec(keys, start + 1000), 0);
});

test('SessionStore expires and revokes sessions cleanly', () => {
  const store = new SessionStore();
  const s = store.create('owner', 1000);
  assert.equal(store.get(s.id, 2000)?.username, 'owner');
  assert.equal(store.get(s.id, s.expiresAt + 1), null);

  const s2 = store.create('owner', 1000);
  store.revoke(s2.id);
  assert.equal(store.get(s2.id, 2000), null);
});

test('parseCookieHeader extracts cookie safely', () => {
  const cookies = parseCookieHeader('foo=bar; zm_admin_sid=abc%2B123; other=1');
  assert.equal(cookies.zm_admin_sid, 'abc+123');
});

test('loadCredentialFromEnv hashes env password in memory and never exposes plaintext', () => {
  assert.equal(loadCredentialFromEnv({}), null);
  const cred = loadCredentialFromEnv({
    ADMIN_USERNAME: 'owner_test',
    ADMIN_PASSWORD: 'SecretEnvValue99',
  });
  assert.ok(cred);
  assert.equal(cred.usernameNormalized, 'owner_test');
  assert.ok(cred.passwordHash.startsWith('scrypt$'));
  assert.equal(verifyPassword('SecretEnvValue99', cred.passwordHash), true);
  assert.equal(verifyPassword('wrong', cred.passwordHash), false);
});

test('validateNewAdminCredentials and verifyOriginMatchesHost enforce boundaries', () => {
  assert.equal(validateNewAdminCredentials('zaafarthowfi', '123456').valid, true);
  assert.equal(validateNewAdminCredentials('ab', '123456').valid, false);
  assert.equal(validateNewAdminCredentials('bad user!', '123456').valid, false);
  assert.equal(validateNewAdminCredentials('validuser', '123').valid, false);

  assert.equal(verifyOriginMatchesHost('https://example.run.app', 'internal:3000', 'example.run.app'), true);
  assert.equal(verifyOriginMatchesHost('https://evil.example', 'localhost:3000', undefined), false);
  assert.equal(verifyOriginMatchesHost(undefined, 'localhost:3000', undefined), true);
});
