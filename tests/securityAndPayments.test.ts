import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { isPrivateOrReservedIp, validateSafePublicUrl } from '../server/security/ssrf';
import {
  markWebhookProcessedIfNew,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from '../server/services/payments';

test('SSRF protection blocks loopback, private ranges, and cloud metadata endpoints', async () => {
  assert.equal(isPrivateOrReservedIp('127.0.0.1'), true);
  assert.equal(isPrivateOrReservedIp('169.254.169.254'), true);
  assert.equal(isPrivateOrReservedIp('10.0.0.5'), true);
  assert.equal(isPrivateOrReservedIp('192.168.1.10'), true);
  assert.equal(isPrivateOrReservedIp('8.8.8.8'), false);

  await assert.rejects(() => validateSafePublicUrl('http://localhost:3000/api'));
  await assert.rejects(() => validateSafePublicUrl('http://169.254.169.254/latest/meta-data/'));
  await assert.rejects(() => validateSafePublicUrl('file:///etc/passwd'));
});

test('Razorpay payment and webhook HMAC-SHA256 verification and idempotency', () => {
  const secret = 'test_rzp_secret_123';
  const orderId = 'order_abc';
  const paymentId = 'pay_xyz';
  const validSig = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');

  assert.equal(verifyRazorpayPaymentSignature(orderId, paymentId, validSig, secret), true);
  assert.equal(verifyRazorpayPaymentSignature(orderId, paymentId, 'bad_signature', secret), false);

  const rawBody = Buffer.from(JSON.stringify({ event: 'payment.captured', id: 'evt_1' }));
  const webhookSig = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  assert.equal(verifyRazorpayWebhookSignature(rawBody, webhookSig, secret), true);
  assert.equal(verifyRazorpayWebhookSignature(rawBody, 'tampered', secret), false);

  assert.equal(markWebhookProcessedIfNew('evt_unique_1'), true);
  assert.equal(markWebhookProcessedIfNew('evt_unique_1'), false);
});
