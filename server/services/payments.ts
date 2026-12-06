import crypto from 'node:crypto';
import { DEFAULT_CONFIGURABLE_PLANS } from '../../src/shared/seedCatalog.js';
import type { SubscriptionPlan } from '../../src/shared/types.js';

export function verifyRazorpayPaymentSignature(
  orderId: string,
  paymentId: string,
  signature: string,
  secret: string
): boolean {
  if (!orderId || !paymentId || !signature || !secret) return false;
  const payload = `${orderId}|${paymentId}`;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(signature, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyRazorpayWebhookSignature(
  rawBody: Buffer | string,
  signatureHeader: string,
  webhookSecret: string
): boolean {
  if (!rawBody || !signatureHeader || !webhookSecret) return false;
  const expected = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(signatureHeader, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

const processedWebhookIds = new Set<string>();

export function markWebhookProcessedIfNew(eventId: string): boolean {
  if (processedWebhookIds.has(eventId)) return false;
  processedWebhookIds.add(eventId);
  return true;
}

export class PlanRegistryService {
  private plans: SubscriptionPlan[] = [...DEFAULT_CONFIGURABLE_PLANS];

  listPlans(includeInactive = false): SubscriptionPlan[] {
    return this.plans
      .filter((p) => includeInactive || (p.active && p.visible))
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }

  getPlanById(id: string): SubscriptionPlan | undefined {
    return this.plans.find((p) => p.id === id || p.code === id);
  }

  upsertPlan(plan: SubscriptionPlan): SubscriptionPlan {
    const idx = this.plans.findIndex((p) => p.id === plan.id);
    if (idx >= 0) {
      this.plans[idx] = plan;
    } else {
      this.plans.push(plan);
    }
    return plan;
  }
}

export const planRegistry = new PlanRegistryService();

export async function createRazorpayOrder(planId: string, uid: string) {
  const plan = planRegistry.getPlanById(planId);
  if (!plan || !plan.active) {
    throw new Error('Selected plan not found or inactive.');
  }

  if (plan.priceInr <= 0) {
    return {
      configured: true,
      freePlan: true,
      plan,
      message: 'Free plan activated without Razorpay checkout.',
    };
  }

  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

  if (!keyId || !keySecret) {
    return {
      configured: false,
      freePlan: false,
      plan,
      message:
        'Razorpay test credentials (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured on the server. Configure keys in Secrets to create live/test orders.',
    };
  }

  const amountPaise = Math.round(plan.priceInr * 100);
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: 'INR',
      receipt: `lrn_${plan.code}_${Date.now()}`.slice(0, 40),
      notes: { uid, planId: plan.id, planCode: plan.code },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Razorpay order creation failed (${res.status}): ${errText.slice(0, 200)}`);
  }

  const order = (await res.json()) as any;
  return {
    configured: true,
    freePlan: false,
    keyId,
    orderId: order.id,
    amountPaise: order.amount,
    currency: order.currency,
    plan,
  };
}
