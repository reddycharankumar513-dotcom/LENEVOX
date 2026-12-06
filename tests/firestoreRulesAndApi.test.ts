import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { apiV1Router } from '../server/routes/apiV1.js';

const RULES_PATH = path.resolve(process.cwd(), 'firestore.rules');
const STORAGE_RULES_PATH = path.resolve(process.cwd(), 'storage.rules');

test('firestore.rules enforces deny-by-default and verified admin rules', () => {
  const rules = fs.readFileSync(RULES_PATH, 'utf8');
  assert.match(rules, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
  assert.match(rules, /function isVerifiedUser\(\)/);
  assert.match(rules, /request\.auth\.token\.email_verified == true/);
  assert.match(rules, /charankumarreddy149@gmail\.com/);
  assert.match(rules, /match \/users\/\{userId\}/);
  assert.match(rules, /match \/private\/\{docId\}/);
  assert.match(rules, /match \/employerProfiles\/\{employerId\}/);
  assert.match(rules, /verificationStatus == 'approved'/);
  assert.match(rules, /match \/auditLogs\/\{logId\}[\s\S]*allow update, delete: if false;/);
});

test('storage.rules isolates uploads by owner UID and enforces size limits', () => {
  const storageRules = fs.readFileSync(STORAGE_RULES_PATH, 'utf8');
  assert.match(storageRules, /request\.auth\.uid == userId/);
  assert.match(storageRules, /request\.resource\.size/);
  assert.match(storageRules, /allow read, write: if false;/);
});

test('API v1 integration checks: health, SSRF protection, unconfigured runner/payments, and admin auth', async () => {
  const app = express();
  app.use(express.json());
  app.use('/api/v1', apiV1Router);

  const server = app.listen(0);
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const baseUrl = `http://127.0.0.1:${address.port}/api/v1`;

  try {
    // 1. Health endpoint
    const healthRes = await fetch(`${baseUrl}/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as any;
    assert.equal(healthJson.ok, true);
    assert.equal(healthJson.integrations.aiProviders.length, 3);

    // 2. SSRF block on Job Shield
    const ssrfRes = await fetch(`${baseUrl}/jobs/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'http://169.254.169.254/latest/meta-data/' }),
    });
    assert.equal(ssrfRes.status, 400);

    // 3. Honest unconfigured Judge0 check
    const runRes = await fetch(`${baseUrl}/coding/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        problemId: 'two-sum-indices',
        language: 'python',
        code: 'def solve(nums, target): return [0, 1]',
      }),
    });
    assert.equal(runRes.status, 200);
    const runJson = (await runRes.json()) as any;
    if (!process.env.JUDGE0_API_URL) {
      assert.equal(runJson.configured, false);
      assert.equal(runJson.verdict, 'Runner Unconfigured');
    }

    // 4. Honest unconfigured Razorpay order check
    const orderRes = await fetch(`${baseUrl}/payments/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ planId: 'plan-pro' }),
    });
    assert.equal(orderRes.status, 200);
    const orderJson = (await orderRes.json()) as any;
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      assert.equal(orderJson.configured, false);
    }

    // 5. Admin endpoint rejects unauthenticated callers
    const adminRes = await fetch(`${baseUrl}/admin/ai-status`);
    assert.equal(adminRes.status, 401);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
