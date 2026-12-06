import type { AIProviderId } from '../../src/shared/types.js';

export type AIFeatureKey =
  | 'roadmap'
  | 'resume_analysis'
  | 'job_analysis'
  | 'skill_gap'
  | 'code_review'
  | 'coding_hints'
  | 'question_gen'
  | 'answer_explanation'
  | 'learning_assistant'
  | 'text_interview'
  | 'voice_interview'
  | 'multimodal'
  | 'job_verification';

export interface ProviderConfig {
  id: AIProviderId;
  name: string;
  model: string;
  configured: boolean;
  capabilities: ('text' | 'json' | 'streaming' | 'code' | 'document' | 'speech' | 'vision')[];
  circuitOpenUntil: number;
  consecutiveFailures: number;
  costPer1kTokensUsd: number;
}

export interface AICompletionRequest {
  feature: AIFeatureKey;
  systemPrompt: string;
  userPrompt: string;
  preferredProvider?: AIProviderId;
  maxTokens?: number;
  temperature?: number;
  jsonMode?: boolean;
}

export interface AICompletionResult {
  ok: boolean;
  configured: boolean;
  provider: AIProviderId;
  model: string;
  content: string;
  usage: { inputTokens: number; outputTokens: number; estimatedCostUsd: number };
  fallbackUsed: boolean;
  error?: string;
}

export const DEFAULT_FEATURE_ROUTING: Record<AIFeatureKey, { primary: AIProviderId; fallbacks: AIProviderId[] }> = {
  roadmap: { primary: 'claude', fallbacks: ['openai', 'groq'] },
  resume_analysis: { primary: 'claude', fallbacks: ['openai', 'groq'] },
  job_analysis: { primary: 'claude', fallbacks: ['openai', 'groq'] },
  skill_gap: { primary: 'claude', fallbacks: ['openai', 'groq'] },
  code_review: { primary: 'claude', fallbacks: ['openai', 'groq'] },
  coding_hints: { primary: 'groq', fallbacks: ['openai', 'claude'] },
  question_gen: { primary: 'groq', fallbacks: ['openai', 'claude'] },
  answer_explanation: { primary: 'groq', fallbacks: ['openai', 'claude'] },
  learning_assistant: { primary: 'groq', fallbacks: ['openai', 'claude'] },
  text_interview: { primary: 'groq', fallbacks: ['claude', 'openai'] },
  voice_interview: { primary: 'openai', fallbacks: ['claude', 'groq'] },
  multimodal: { primary: 'openai', fallbacks: ['claude'] },
  job_verification: { primary: 'openai', fallbacks: ['claude', 'groq'] },
};

class MultiProviderAIEngine {
  private featureRouting = { ...DEFAULT_FEATURE_ROUTING };
  private dailySpendUsd = 0;
  private monthlySpendUsd = 0;
  private requestLogs: {
    id: string;
    feature: AIFeatureKey;
    provider: AIProviderId;
    model: string;
    ok: boolean;
    tokens: number;
    costUsd: number;
    timestamp: string;
  }[] = [];

  private failureCounters: Record<AIProviderId, { failures: number; openUntil: number }> = {
    openai: { failures: 0, openUntil: 0 },
    claude: { failures: 0, openUntil: 0 },
    groq: { failures: 0, openUntil: 0 },
  };

  getProvidersStatus(): ProviderConfig[] {
    return [
      {
        id: 'openai',
        name: 'OpenAI',
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        configured: Boolean(process.env.OPENAI_API_KEY?.trim()),
        capabilities: ['text', 'json', 'streaming', 'code', 'document', 'speech', 'vision'],
        circuitOpenUntil: this.failureCounters.openai.openUntil,
        consecutiveFailures: this.failureCounters.openai.failures,
        costPer1kTokensUsd: 0.0006,
      },
      {
        id: 'claude',
        name: 'Anthropic Claude',
        model: process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-latest',
        configured: Boolean(process.env.ANTHROPIC_API_KEY?.trim()),
        capabilities: ['text', 'json', 'streaming', 'code', 'document'],
        circuitOpenUntil: this.failureCounters.claude.openUntil,
        consecutiveFailures: this.failureCounters.claude.failures,
        costPer1kTokensUsd: 0.003,
      },
      {
        id: 'groq',
        name: 'Groq',
        model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
        configured: Boolean(process.env.GROQ_API_KEY?.trim()),
        capabilities: ['text', 'json', 'streaming', 'code'],
        circuitOpenUntil: this.failureCounters.groq.openUntil,
        consecutiveFailures: this.failureCounters.groq.failures,
        costPer1kTokensUsd: 0.0003,
      },
    ];
  }

  getRoutingConfig() {
    return this.featureRouting;
  }

  updateRouting(feature: AIFeatureKey, primary: AIProviderId, fallbacks: AIProviderId[]) {
    this.featureRouting[feature] = { primary, fallbacks };
  }

  getUsageSummary() {
    return {
      dailySpendUsd: Number(this.dailySpendUsd.toFixed(4)),
      monthlySpendUsd: Number(this.monthlySpendUsd.toFixed(4)),
      dailyBudgetUsd: Number(process.env.AI_DAILY_BUDGET || 25),
      monthlyBudgetUsd: Number(process.env.AI_MONTHLY_BUDGET || 500),
      totalRequests: this.requestLogs.length,
      recentLogs: this.requestLogs.slice(-20).reverse(),
    };
  }

  private async callProvider(
    provider: AIProviderId,
    req: AICompletionRequest,
    timeoutMs: number = 15000
  ): Promise<{ content: string; inputTokens: number; outputTokens: number; model: string }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      if (provider === 'openai') {
        const key = process.env.OPENAI_API_KEY?.trim();
        const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
        if (!key) throw new Error('OPENAI_API_KEY not configured');

        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          signal: controller.signal,
          headers: {
            Authorization: `Bearer ${key}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model,
            temperature: req.temperature ?? 0.4,
            max_tokens: req.maxTokens ?? 1200,
            ...(req.jsonMode ? { response_format: { type: 'json_object' } } : {}),
            messages: [
              { role: 'system', content: req.systemPrompt },
              { role: 'user', content: req.userPrompt },
            ],
          }),
        });
        if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`);
        const data = (await res.json()) as any;
        return {
          content: data.choices?.[0]?.message?.content || '',
          inputTokens: data.usage?.prompt_tokens || 0,
          outputTokens: data.usage?.completion_tokens || 0,
          model,
        };
      }

      if (provider === 'claude') {
        const key = process.env.ANTHROPIC_API_KEY?.trim();
        const model = process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-latest';
        if (!key) throw new Error('ANTHROPIC_API_KEY not configured');

        const res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          signal: controller.signal,
          headers: {
            'x-api-key': key,
            'anthropic-version': '2023-06-01',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model,
            max_tokens: req.maxTokens ?? 1200,
            temperature: req.temperature ?? 0.4,
            system: req.systemPrompt,
            messages: [{ role: 'user', content: req.userPrompt }],
          }),
        });
        if (!res.ok) throw new Error(`Anthropic HTTP ${res.status}`);
        const data = (await res.json()) as any;
        const textBlock = Array.isArray(data.content)
          ? data.content.find((b: any) => b.type === 'text')?.text || ''
          : '';
        return {
          content: textBlock,
          inputTokens: data.usage?.input_tokens || 0,
          outputTokens: data.usage?.output_tokens || 0,
          model,
        };
      }

      // groq
      const key = process.env.GROQ_API_KEY?.trim();
      const model = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';
      if (!key) throw new Error('GROQ_API_KEY not configured');

      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          temperature: req.temperature ?? 0.4,
          max_tokens: req.maxTokens ?? 1200,
          messages: [
            { role: 'system', content: req.systemPrompt },
            { role: 'user', content: req.userPrompt },
          ],
        }),
      });
      if (!res.ok) throw new Error(`Groq HTTP ${res.status}`);
      const data = (await res.json()) as any;
      return {
        content: data.choices?.[0]?.message?.content || '',
        inputTokens: data.usage?.prompt_tokens || 0,
        outputTokens: data.usage?.completion_tokens || 0,
        model,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  async complete(req: AICompletionRequest): Promise<AICompletionResult> {
    const dailyBudget = Number(process.env.AI_DAILY_BUDGET || 25);
    if (this.dailySpendUsd >= dailyBudget) {
      return {
        ok: false,
        configured: true,
        provider: req.preferredProvider || this.featureRouting[req.feature].primary,
        model: 'budget-limit',
        content: '',
        usage: { inputTokens: 0, outputTokens: 0, estimatedCostUsd: 0 },
        fallbackUsed: false,
        error: 'Daily AI spend budget reached. Adjust AI_DAILY_BUDGET in admin settings.',
      };
    }

    const statuses = this.getProvidersStatus();
    const route = this.featureRouting[req.feature];
    const order: AIProviderId[] = req.preferredProvider
      ? [req.preferredProvider, route.primary, ...route.fallbacks]
      : [route.primary, ...route.fallbacks];
    const uniqueOrder = Array.from(new Set(order));

    const configuredCandidates = uniqueOrder.filter((id) => {
      const st = statuses.find((s) => s.id === id);
      const cb = this.failureCounters[id];
      return st?.configured && cb.openUntil < Date.now();
    });

    if (configuredCandidates.length === 0) {
      const primaryId = uniqueOrder[0];
      const primaryModel = statuses.find((s) => s.id === primaryId)?.model || 'unconfigured';
      return {
        ok: false,
        configured: false,
        provider: primaryId,
        model: primaryModel,
        content: '',
        usage: { inputTokens: 0, outputTokens: 0, estimatedCostUsd: 0 },
        fallbackUsed: false,
        error:
          'No configured AI provider API keys detected (OPENAI_API_KEY, ANTHROPIC_API_KEY, or GROQ_API_KEY). Configure a provider secret on the backend to enable live AI generation.',
      };
    }

    let lastError = 'Provider execution failed';
    for (let i = 0; i < configuredCandidates.length; i++) {
      const providerId = configuredCandidates[i];
      const meta = statuses.find((s) => s.id === providerId)!;
      try {
        const result = await this.callProvider(providerId, req);
        this.failureCounters[providerId] = { failures: 0, openUntil: 0 };
        const totalTokens = result.inputTokens + result.outputTokens;
        const costUsd = (totalTokens / 1000) * meta.costPer1kTokensUsd;
        this.dailySpendUsd += costUsd;
        this.monthlySpendUsd += costUsd;
        this.requestLogs.push({
          id: `ai_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          feature: req.feature,
          provider: providerId,
          model: result.model,
          ok: true,
          tokens: totalTokens,
          costUsd,
          timestamp: new Date().toISOString(),
        });
        return {
          ok: true,
          configured: true,
          provider: providerId,
          model: result.model,
          content: result.content,
          usage: {
            inputTokens: result.inputTokens,
            outputTokens: result.outputTokens,
            estimatedCostUsd: Number(costUsd.toFixed(6)),
          },
          fallbackUsed: i > 0,
        };
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err);
        const current = this.failureCounters[providerId];
        const failures = current.failures + 1;
        this.failureCounters[providerId] = {
          failures,
          openUntil: failures >= 3 ? Date.now() + 60_000 : 0,
        };
      }
    }

    const fallbackId = configuredCandidates[0];
    return {
      ok: false,
      configured: true,
      provider: fallbackId,
      model: statuses.find((s) => s.id === fallbackId)?.model || 'unknown',
      content: '',
      usage: { inputTokens: 0, outputTokens: 0, estimatedCostUsd: 0 },
      fallbackUsed: true,
      error: lastError,
    };
  }
}

export const aiEngine = new MultiProviderAIEngine();
