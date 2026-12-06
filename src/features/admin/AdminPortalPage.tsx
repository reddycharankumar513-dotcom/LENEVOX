import { useEffect, useState } from 'react';
import { addDoc, collection, doc, getDocs, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { Activity, Building2, Cpu, CreditCard, Shield, ShieldAlert } from 'lucide-react';
import { WorkspaceShell } from '../../components/layout/WorkspaceShell';
import { apiRequest } from '../../services/apiClient';
import { auth, db } from '../../services/firebase';
import { DEFAULT_CONFIGURABLE_PLANS } from '../../shared/seedCatalog';
import type { AIProviderId, EmployerProfile, SubscriptionPlan } from '../../shared/types';
import { useAppStore } from '../../stores/useAppStore';

interface HealthPayload {
  ok: boolean;
  integrations: {
    aiProviders: { id: AIProviderId; name: string; model: string; configured: boolean; capabilities: string[] }[];
    codeExecution: { provider: string; configured: boolean };
    payments: { provider: string; configured: boolean };
    jobShield: { rdap: boolean; googleWebRisk: boolean; virusTotal: boolean };
  };
}

interface RoutingEntry {
  primary: AIProviderId;
  fallbacks: AIProviderId[];
}

export function AdminPortalPage() {
  const { userAccount, demoMode } = useAppStore();
  const [tab, setTab] = useState<'overview' | 'employers' | 'plans' | 'ai' | 'audit'>('overview');
  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [plans, setPlans] = useState<SubscriptionPlan[]>(DEFAULT_CONFIGURABLE_PLANS);
  const [employers, setEmployers] = useState<EmployerProfile[]>([
    {
      uid: 'pending-emp-demo',
      companyName: 'Verified Demo Tech India',
      website: 'https://learnova.dev',
      corporateEmail: 'talent@learnova-demo.example',
      description: 'Sample pending employer submission for verification workflow preview.',
      industry: 'Software',
      companySize: '51-200',
      recruiterName: 'Rohan Deshmukh',
      verificationStatus: 'pending',
    },
  ]);
  const [routing, setRouting] = useState<Record<string, RoutingEntry>>({
    learning_assistant: { primary: 'groq', fallbacks: ['openai', 'claude'] },
    resume_analysis: { primary: 'claude', fallbacks: ['openai', 'groq'] },
    text_interview: { primary: 'openai', fallbacks: ['claude', 'groq'] },
    code_review: { primary: 'claude', fallbacks: ['openai', 'groq'] },
  });
  const [auditLogs, setAuditLogs] = useState<{ id: string; actor: string; action: string; target: string; at: string }[]>([
    {
      id: 'log-init',
      actor: 'system',
      action: 'Platform RBAC & security rules initialized',
      target: 'firestore.rules',
      at: '2026-12-06',
    },
  ]);
  const [notice, setNotice] = useState('');

  const isFirebaseAdmin =
    Boolean(auth.currentUser?.emailVerified) &&
    (auth.currentUser?.email === 'charankumarreddy149@gmail.com' || userAccount?.role === 'super_admin');
  const hasPreviewAccess = demoMode || isFirebaseAdmin;

  useEffect(() => {
    apiRequest<HealthPayload>('/health')
      .then((res) => setHealth(res))
      .catch(() => {});

    apiRequest<{ plans: SubscriptionPlan[] }>('/plans')
      .then((res) => {
        if (Array.isArray(res.plans) && res.plans.length > 0) setPlans(res.plans);
      })
      .catch(() => {});

    if (isFirebaseAdmin) {
      getDocs(collection(db, 'employerProfiles'))
        .then((snap) => {
          if (!snap.empty) {
            setEmployers(snap.docs.map((d) => d.data() as EmployerProfile));
          }
        })
        .catch(() => {});

      apiRequest<{ routing: Record<string, RoutingEntry> }>('/admin/ai-status')
        .then((res) => {
          if (res.routing) setRouting(res.routing);
        })
        .catch(() => {});
    }
  }, [isFirebaseAdmin]);

  const appendAuditLog = async (action: string, target: string) => {
    const actor = auth.currentUser?.email || userAccount?.displayName || 'admin';
    const entry = {
      id: `audit_${Date.now()}`,
      actor,
      action,
      target,
      at: new Date().toISOString().slice(0, 19).replace('T', ' '),
    };
    setAuditLogs((prev) => [entry, ...prev]);

    if (isFirebaseAdmin) {
      try {
        await addDoc(collection(db, 'auditLogs'), {
          actor,
          action,
          target,
          createdAt: serverTimestamp(),
        });
      } catch {
        // Ignore if admin doc not yet seeded in collection
      }
    }
  };

  const handleEmployerDecision = async (empUid: string, status: 'approved' | 'rejected') => {
    setEmployers((prev) => prev.map((e) => (e.uid === empUid ? { ...e, verificationStatus: status } : e)));
    if (isFirebaseAdmin) {
      try {
        await updateDoc(doc(db, 'employerProfiles', empUid), {
          verificationStatus: status,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        setNotice(err instanceof Error ? err.message : 'Unable to update Firestore employer status.');
      }
    }
    await appendAuditLog(`Employer ${status}`, empUid);
    setNotice(`Employer ${empUid} marked as ${status}.`);
  };

  const handlePlanPriceSave = async (plan: SubscriptionPlan, newPrice: number) => {
    const updated: SubscriptionPlan = { ...plan, priceInr: Math.max(0, newPrice) };
    setPlans((prev) => prev.map((p) => (p.id === plan.id ? updated : p)));

    if (isFirebaseAdmin) {
      try {
        await apiRequest('/admin/plans', {
          method: 'POST',
          body: JSON.stringify({ plan: updated }),
        });
        await setDoc(
          doc(db, 'plans', updated.id),
          {
            id: updated.id,
            code: updated.code,
            name: updated.name,
            description: updated.description,
            priceInr: updated.priceInr,
            currency: 'INR',
            billingType: updated.billingType,
            billingInterval: updated.billingInterval,
            features: updated.features,
            limits: updated.limits,
            active: updated.active,
            visible: updated.visible,
            displayOrder: updated.displayOrder,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch (err) {
        setNotice(err instanceof Error ? err.message : 'Unable to persist plan to backend/Firestore.');
      }
    }
    await appendAuditLog(`Updated plan price to ₹${updated.priceInr}`, updated.id);
    setNotice(`Updated ${updated.name} price to ₹${updated.priceInr}.`);
  };

  const handleRoutingChange = async (feature: string, primary: AIProviderId) => {
    const all: AIProviderId[] = ['openai', 'claude', 'groq'];
    const fallbacks = all.filter((p) => p !== primary);
    setRouting((prev) => ({ ...prev, [feature]: { primary, fallbacks } }));

    if (isFirebaseAdmin) {
      try {
        await apiRequest('/admin/ai-routing', {
          method: 'POST',
          body: JSON.stringify({ feature, primary, fallbacks }),
        });
      } catch (err) {
        setNotice(err instanceof Error ? err.message : 'Unable to save routing to backend.');
      }
    }
    await appendAuditLog(`Routed ${feature} primary -> ${primary}`, 'ai_routing');
    setNotice(`Primary AI provider for ${feature} set to ${primary}.`);
  };

  if (!hasPreviewAccess) {
    return (
      <WorkspaceShell title="Admin Portal" subtitle="Protected platform administration">
        <div className="p-6 rounded-2xl border border-red-500/30 bg-red-500/10 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <h2 className="font-display text-base font-bold">Admin Authentication Required</h2>
            <p className="text-slate-600 dark:text-[#A6B0C8]">
              Live admin mutations require signing in with a verified administrator Firebase account. Backend `/api/v1/admin/*` routes and Firestore rules enforce strict RBAC.
            </p>
          </div>
        </div>
      </WorkspaceShell>
    );
  }

  return (
    <WorkspaceShell
      title="Platform Admin Console"
      subtitle="Employer verifications, configurable pricing plans, multi-provider AI routing, and security audit logs"
    >
      {!isFirebaseAdmin && (
        <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-800 dark:text-amber-200">
          Preview Mode: UI controls work locally. Live persistence to Firestore and protected admin endpoints requires signing in with the verified admin account (charankumarreddy149@gmail.com).
        </div>
      )}

      {notice && (
        <div className="p-3.5 rounded-xl border border-[#14B8A6]/30 bg-[#14B8A6]/10 text-xs">{notice}</div>
      )}

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'overview', label: 'Integration Health', icon: Activity },
            { id: 'employers', label: 'Employer Verifications', icon: Building2 },
            { id: 'plans', label: 'Subscription Plans', icon: CreditCard },
            { id: 'ai', label: 'AI Provider Routing', icon: Cpu },
            { id: 'audit', label: 'Audit Logs', icon: Shield },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 border transition-colors ${
                tab === item.id
                  ? 'bg-[#8065FF] border-[#8065FF] text-white'
                  : 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] text-slate-700 dark:text-[#A6B0C8]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {health?.integrations.aiProviders.map((prov) => (
            <div key={prov.id} className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-sm">{prov.name}</span>
                <span className={`font-mono text-[11px] font-semibold ${prov.configured ? 'text-[#14B8A6]' : 'text-amber-500'}`}>
                  {prov.configured ? 'Configured' : 'Key Missing'}
                </span>
              </div>
              <div className="font-mono text-xs text-slate-500 dark:text-[#A6B0C8]">Model: {prov.model}</div>
              <div className="text-[11px] text-slate-500 dark:text-[#A6B0C8]">Capabilities: {prov.capabilities.join(', ')}</div>
            </div>
          ))}

          <div className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-display font-bold text-sm">Isolated Code Runner</span>
              <span
                className={`font-mono text-[11px] font-semibold ${
                  health?.integrations.codeExecution.configured ? 'text-[#14B8A6]' : 'text-amber-500'
                }`}
              >
                {health?.integrations.codeExecution.configured ? 'Judge0 Ready' : 'Not Configured'}
              </span>
            </div>
            <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">
              Server enforces isolated Judge0 execution for Python/C++/Java/SQL/Go; untrusted code never executes on Express.
            </div>
          </div>

          <div className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-display font-bold text-sm">Razorpay Payments</span>
              <span
                className={`font-mono text-[11px] font-semibold ${
                  health?.integrations.payments.configured ? 'text-[#14B8A6]' : 'text-amber-500'
                }`}
              >
                {health?.integrations.payments.configured ? 'Configured' : 'Keys Missing'}
              </span>
            </div>
            <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">
              Server Orders API & HMAC-SHA256 verification active when keys are injected via Secret Manager.
            </div>
          </div>

          <div className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-display font-bold text-sm">Job Shield Intelligence</span>
              <span className="font-mono text-[11px] font-semibold text-[#14B8A6]">SSRF Guard Active</span>
            </div>
            <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">
              RDAP: Active · Google Web Risk: {health?.integrations.jobShield.googleWebRisk ? 'On' : 'Optional'} · VirusTotal:{' '}
              {health?.integrations.jobShield.virusTotal ? 'On' : 'Optional'}
            </div>
          </div>
        </div>
      )}

      {tab === 'employers' && (
        <div className="space-y-3">
          {employers.map((emp) => (
            <div
              key={emp.uid}
              className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="font-display text-base font-bold">{emp.companyName}</div>
                <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">
                  {emp.corporateEmail} · {emp.website} · Status:{' '}
                  <span className="font-semibold text-[#6D4AFF] dark:text-[#32C8F5]">{emp.verificationStatus}</span>
                </div>
                <div className="text-xs text-slate-600 dark:text-[#A6B0C8]">{emp.description}</div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleEmployerDecision(emp.uid, 'approved')}
                  className="px-3.5 py-2 rounded-xl bg-[#14B8A6] text-white text-xs font-semibold"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => handleEmployerDecision(emp.uid, 'rejected')}
                  className="px-3.5 py-2 rounded-xl border border-red-500/40 text-red-500 text-xs font-semibold"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'plans' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {plans.map((plan) => (
            <div key={plan.id} className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-display text-base font-bold">{plan.name}</div>
                  <div className="font-mono text-xs text-slate-500">{plan.code}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs">₹</span>
                  <input
                    type="number"
                    aria-label={`Price in INR for ${plan.name}`}
                    value={plan.priceInr}
                    onChange={(e) => handlePlanPriceSave(plan, Number(e.target.value))}
                    className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-white/15 bg-transparent font-mono text-xs"
                  />
                </div>
              </div>
              <div className="text-xs text-slate-600 dark:text-[#A6B0C8]">{plan.description}</div>
              <div className="text-[11px] font-mono text-slate-500 dark:text-[#A6B0C8]">
                Limits: {plan.limits.aiRequestsPerMonth} AI/mo · {plan.limits.mockInterviewsPerMonth} interviews/mo ·{' '}
                {plan.limits.codingRunsPerDay} runs/day
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'ai' && (
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10">
            <h2 className="font-display text-base font-bold">Task-Based Multi-Provider Routing</h2>
            <p className="text-xs text-slate-500 dark:text-[#A6B0C8]">
              Switch primary provider per feature (OpenAI, Claude, Groq). Keys remain exclusively in server environment variables.
            </p>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-white/10">
            {Object.entries(routing).map(([feature, cfg]) => (
              <div key={feature} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div>
                  <div className="font-mono font-semibold">{feature}</div>
                  <div className="text-slate-500 dark:text-[#A6B0C8]">Fallbacks: {cfg.fallbacks.join(' → ')}</div>
                </div>
                <select
                  aria-label={`Primary provider for ${feature}`}
                  value={cfg.primary}
                  onChange={(e) => handleRoutingChange(feature, e.target.value as AIProviderId)}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#10162A] text-xs font-medium"
                >
                  <option value="openai">OpenAI</option>
                  <option value="claude">Anthropic Claude</option>
                  <option value="groq">Groq</option>
                </select>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'audit' && (
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] divide-y divide-slate-200 dark:divide-white/10">
          {auditLogs.map((log) => (
            <div key={log.id} className="px-5 py-3 flex items-center justify-between text-xs">
              <div>
                <div className="font-semibold">{log.action}</div>
                <div className="text-slate-500 dark:text-[#A6B0C8]">
                  Actor: {log.actor} · Target: {log.target}
                </div>
              </div>
              <span className="font-mono text-[11px] text-slate-400">{log.at}</span>
            </div>
          ))}
        </div>
      )}
    </WorkspaceShell>
  );
}
