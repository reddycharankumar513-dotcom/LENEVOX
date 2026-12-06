import { useEffect, useState } from 'react';
import { Check, CreditCard, Lock, ShieldCheck } from 'lucide-react';
import { WorkspaceShell } from '../../components/layout/WorkspaceShell';
import { apiRequest } from '../../services/apiClient';
import { DEFAULT_CONFIGURABLE_PLANS } from '../../shared/seedCatalog';
import type { SubscriptionPlan } from '../../shared/types';
import { useAppStore } from '../../stores/useAppStore';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

interface CreateOrderResponse {
  configured: boolean;
  message?: string;
  orderId?: string;
  amountPaise?: number;
  currency?: string;
  keyId?: string;
  plan?: SubscriptionPlan;
}

function loadRazorpayCheckoutScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function BillingPage() {
  const { userAccount, demoMode } = useAppStore();
  const [plans, setPlans] = useState<SubscriptionPlan[]>(DEFAULT_CONFIGURABLE_PLANS);
  const [razorpayConfigured, setRazorpayConfigured] = useState<boolean | null>(null);
  const [activePlanCode, setActivePlanCode] = useState<string>('FREE');
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [busyPlanId, setBusyPlanId] = useState<string | null>(null);
  const [paymentRecords, setPaymentRecords] = useState<
    { id: string; planName: string; amountInr: number; status: string; date: string }[]
  >([]);

  useEffect(() => {
    apiRequest<{ plans: SubscriptionPlan[] }>('/plans')
      .then((res) => {
        if (Array.isArray(res.plans) && res.plans.length > 0) setPlans(res.plans);
      })
      .catch(() => {});

    apiRequest<{ integrations?: { payments?: { configured: boolean } } }>('/health')
      .then((res) => {
        setRazorpayConfigured(Boolean(res.integrations?.payments?.configured));
      })
      .catch(() => setRazorpayConfigured(false));
  }, []);

  const handleCheckout = async (plan: SubscriptionPlan) => {
    setErrorMessage('');
    setStatusMessage('');

    if (plan.priceInr === 0) {
      setActivePlanCode(plan.code);
      setStatusMessage(`${plan.name} is active at ₹0.`);
      return;
    }

    setBusyPlanId(plan.id);
    try {
      const order = await apiRequest<CreateOrderResponse>('/payments/create-order', {
        method: 'POST',
        body: JSON.stringify({ planId: plan.id }),
      });

      if (!order.configured) {
        setStatusMessage(
          order.message ||
            'Razorpay credentials (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured on the server. No payment was charged or simulated.'
        );
        return;
      }

      const loaded = await loadRazorpayCheckoutScript();
      if (!loaded || !window.Razorpay) {
        setErrorMessage('Unable to load Razorpay Checkout script from checkout.razorpay.com.');
        return;
      }

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amountPaise,
        currency: order.currency || 'INR',
        name: 'Learnova',
        description: `${plan.name} (${plan.billingInterval})`,
        order_id: order.orderId,
        prefill: {
          name: userAccount?.displayName || 'Learnova Learner',
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verification = await apiRequest<{ verified: boolean; paymentId: string }>('/payments/verify', {
              method: 'POST',
              body: JSON.stringify(response),
            });
            if (verification.verified) {
              setActivePlanCode(plan.code);
              setStatusMessage(`Payment verified on server (ID: ${verification.paymentId}). Plan ${plan.name} activated.`);
              setPaymentRecords((prev) => [
                {
                  id: verification.paymentId,
                  planName: plan.name,
                  amountInr: plan.priceInr,
                  status: 'Verified',
                  date: new Date().toISOString().slice(0, 10),
                },
                ...prev,
              ]);
            }
          } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : 'Server signature verification failed.');
          }
        },
      });
      rzp.open();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to initialize checkout order.');
    } finally {
      setBusyPlanId(null);
    }
  };

  return (
    <WorkspaceShell
      title="Billing & Subscription Plans"
      subtitle="Admin-configurable plans with server-side Razorpay order creation and HMAC-SHA256 signature verification"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-1">
          <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">Current Active Plan</div>
          <div className="font-display text-2xl font-bold">{activePlanCode}</div>
          <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">
            {demoMode ? 'Preview session · Free tier defaults' : 'Synced with workspace account'}
          </div>
        </div>
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-1">
          <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">Razorpay Gateway Status</div>
          <div className="font-display text-xl font-bold flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#14B8A6]" />
            <span>
              {razorpayConfigured === null
                ? 'Checking server...'
                : razorpayConfigured
                  ? 'Configured (Server Verified)'
                  : 'Keys Not Configured'}
            </span>
          </div>
          <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">
            Order amounts are always computed on the backend from the admin plan registry.
          </div>
        </div>
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-1">
          <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">Webhook & Replay Protection</div>
          <div className="font-display text-xl font-bold flex items-center gap-2">
            <Lock className="w-5 h-5 text-[#8065FF]" />
            <span>HMAC-SHA256 Enforced</span>
          </div>
          <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">
            Raw-body signature verification and event ID idempotency on /api/v1/payments/webhook.
          </div>
        </div>
      </div>

      {statusMessage && (
        <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-800 dark:text-amber-200">
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div className="p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-xs text-red-700 dark:text-red-300">
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {plans.map((plan) => {
          const isCurrent = plan.code === activePlanCode;
          return (
            <div
              key={plan.id}
              className={`p-6 rounded-2xl border flex flex-col justify-between space-y-5 ${
                isCurrent
                  ? 'border-[#8065FF] bg-[#8065FF]/5 dark:bg-[#151D35]'
                  : 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35]'
              }`}
            >
              <div className="space-y-3">
                <div className="text-xs font-medium text-[#6D4AFF] dark:text-[#32C8F5]">{plan.targetAudience}</div>
                <h2 className="font-display text-xl font-bold">{plan.name}</h2>
                <div className="font-display text-3xl font-bold tabular-nums">
                  ₹{plan.priceInr}{' '}
                  <span className="text-xs font-normal text-slate-500 dark:text-[#A6B0C8]">{plan.billingInterval}</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-[#A6B0C8]">{plan.description}</p>
                <div className="pt-2 space-y-1.5 text-xs text-slate-600 dark:text-[#A6B0C8]">
                  {plan.features.map((f) => (
                    <div key={f} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-[#14B8A6] shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-white/10">
                <div className="text-[11px] text-slate-500 dark:text-[#A6B0C8] font-mono">
                  AI: {plan.limits.aiRequestsPerMonth}/mo · Runs: {plan.limits.codingRunsPerDay}/day
                </div>
                <button
                  type="button"
                  disabled={busyPlanId === plan.id || isCurrent}
                  onClick={() => handleCheckout(plan)}
                  className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                    isCurrent
                      ? 'border border-[#8065FF]/40 text-[#6D4AFF] dark:text-[#32C8F5] cursor-default'
                      : 'bg-[#8065FF] hover:bg-[#6D4AFF] text-white disabled:opacity-60'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>
                    {isCurrent
                      ? 'Current Plan'
                      : busyPlanId === plan.id
                        ? 'Creating Order...'
                        : plan.priceInr === 0
                          ? 'Use Free Tier'
                          : 'Proceed with Razorpay'}
                  </span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <section className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10">
          <h2 className="font-display text-base font-bold">Verified Payment & Invoice History</h2>
        </div>
        {paymentRecords.length === 0 ? (
          <div className="p-6 text-xs text-slate-500 dark:text-[#A6B0C8]">
            No verified transactions recorded in this session yet. Completed Razorpay transactions verified via HMAC signature appear here.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-white/10">
            {paymentRecords.map((rec) => (
              <div key={rec.id} className="px-5 py-3 flex items-center justify-between text-xs">
                <div>
                  <div className="font-semibold">{rec.planName}</div>
                  <div className="font-mono text-[11px] text-slate-500">{rec.id} · {rec.date}</div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-mono font-bold">₹{rec.amountInr}</span>
                  <span className="text-[#14B8A6] font-semibold">{rec.status}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </WorkspaceShell>
  );
}
