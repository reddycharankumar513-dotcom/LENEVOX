import { useMemo, useState } from 'react';
import { Background, Controls, ReactFlow, type Edge, type Node } from '@xyflow/react';
import { Bookmark, CheckCircle2, Circle, RefreshCw } from 'lucide-react';
import { WorkspaceShell } from '../../components/layout/WorkspaceShell';
import { useAppStore } from '../../stores/useAppStore';
import { CAREER_ROLE_OPTIONS } from '../../shared/seedCatalog';
import { apiRequest } from '../../services/apiClient';
import type { RoadmapMilestone } from '../../shared/types';

export function RoadmapsPage() {
  const { activeRoadmap, setActiveRoadmap, toggleMilestone, studentProfile } = useAppStore();
  const [selectedRole, setSelectedRole] = useState(activeRoadmap.targetRole);
  const [weeklyHours, setWeeklyHours] = useState(activeRoadmap.weeklyHours);
  const [generating, setGenerating] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string>(activeRoadmap.milestones[0]?.id || '');

  const remainingHours = useMemo(
    () => activeRoadmap.milestones.filter((m) => !m.completed).reduce((s, m) => s + m.estimatedHours, 0),
    [activeRoadmap.milestones]
  );

  const flowNodes: Node[] = useMemo(
    () =>
      activeRoadmap.milestones.map((m, idx) => ({
        id: m.id,
        position: { x: (idx % 2) * 290 + 20, y: Math.floor(idx / 2) * 125 + 20 },
        data: {
          label: `${m.completed ? '✓ ' : ''}${m.title} (${m.estimatedHours}h)`,
        },
        style: {
          width: 250,
          borderRadius: 12,
          padding: 10,
          fontSize: 12,
          fontWeight: 600,
          background: m.completed ? '#12382F' : '#151D35',
          color: '#F5F7FF',
          border: m.id === selectedNodeId ? '2px solid #32C8F5' : m.completed ? '1px solid #30D6A0' : '1px solid rgba(255,255,255,0.16)',
        },
      })),
    [activeRoadmap.milestones, selectedNodeId]
  );

  const flowEdges: Edge[] = useMemo(() => {
    const edges: Edge[] = [];
    activeRoadmap.milestones.forEach((m) => {
      m.dependencies.forEach((dep) => {
        edges.push({
          id: `${dep}->${m.id}`,
          source: dep,
          target: m.id,
          animated: !m.completed,
          style: { stroke: m.completed ? '#30D6A0' : '#8065FF' },
        });
      });
    });
    return edges;
  }, [activeRoadmap.milestones]);

  const handleGenerate = async () => {
    setGenerating(true);
    setStatusNote(null);
    try {
      const res = await apiRequest<{
        targetRole: string;
        weeklyHours: number;
        milestones: RoadmapMilestone[];
        source: string;
        aiStatusMessage?: string;
      }>('/roadmaps/generate', {
        method: 'POST',
        body: JSON.stringify({
          targetRole: selectedRole,
          weeklyHours,
          experienceLevel: studentProfile?.experienceLevel || 'intermediate',
        }),
      });
      setActiveRoadmap({
        id: `roadmap-${Date.now()}`,
        ownerId: studentProfile?.uid || 'demo-student',
        targetRole: res.targetRole,
        status: 'active',
        weeklyHours: res.weeklyHours,
        completionPercent: 0,
        milestones: res.milestones,
      });
      setSelectedNodeId(res.milestones[0]?.id || '');
      setStatusNote(
        res.aiStatusMessage
          ? `Loaded structured curriculum template for ${res.targetRole}. (${res.aiStatusMessage})`
          : `Generated personalized ${res.targetRole} roadmap.`
      );
    } catch (err) {
      setStatusNote(err instanceof Error ? err.message : 'Unable to generate roadmap.');
    } finally {
      setGenerating(false);
    }
  };

  const activeMilestone = activeRoadmap.milestones.find((m) => m.id === selectedNodeId) || activeRoadmap.milestones[0];

  return (
    <WorkspaceShell
      title="Personalized Learning Roadmaps"
      subtitle={`${activeRoadmap.targetRole} · ${activeRoadmap.completionPercent}% complete · ~${remainingHours}h remaining`}
    >
      <div className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] flex flex-wrap items-end gap-4">
        <div className="flex-1 min-w-[200px]">
          <label htmlFor="rm-role" className="block text-xs font-medium mb-1">Target career path</label>
          <select
            id="rm-role"
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-sm"
          >
            {CAREER_ROLE_OPTIONS.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>
        <div className="w-36">
          <label htmlFor="rm-hours" className="block text-xs font-medium mb-1">Hours / week</label>
          <input
            id="rm-hours"
            type="number"
            min={2}
            max={60}
            value={weeklyHours}
            onChange={(e) => setWeeklyHours(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-sm tabular-nums"
          />
        </div>
        <button
          type="button"
          onClick={handleGenerate}
          disabled={generating}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#8065FF] hover:bg-[#6D4AFF] text-white text-xs font-semibold transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
          <span>{generating ? 'Generating...' : 'Generate Roadmap'}</span>
        </button>
      </div>

      {statusNote && (
        <div className="p-3.5 rounded-xl border border-[#32C8F5]/40 bg-[#32C8F5]/10 text-xs">{statusNote}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Interactive React Flow Graph */}
        <div className="lg:col-span-7 h-[420px] rounded-2xl border border-slate-200 dark:border-white/10 bg-[#0D1226] overflow-hidden">
          <ReactFlow
            nodes={flowNodes}
            edges={flowEdges}
            fitView
            onNodeClick={(_evt, node) => setSelectedNodeId(node.id)}
          >
            <Background color="#334155" gap={20} />
            <Controls />
          </ReactFlow>
        </div>

        {/* Milestone Inspector & Checklist */}
        <div className="lg:col-span-5 space-y-4">
          {activeMilestone && (
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs text-[#6D4AFF] dark:text-[#32C8F5] font-medium">{activeMilestone.phase}</div>
                  <h2 className="font-display text-lg font-bold mt-0.5">{activeMilestone.title}</h2>
                </div>
                <span className="font-mono text-xs tabular-nums">{activeMilestone.estimatedHours}h</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-[#A6B0C8] leading-relaxed">{activeMilestone.description}</p>
              <div className="space-y-1.5 pt-1">
                <div className="text-xs font-semibold">Official Resources</div>
                {activeMilestone.resources.map((res) => (
                  <a
                    key={res.label}
                    href={res.url}
                    target={res.url.startsWith('http') ? '_blank' : undefined}
                    rel={res.url.startsWith('http') ? 'noreferrer' : undefined}
                    className="block text-xs text-[#6D4AFF] dark:text-[#32C8F5] hover:underline"
                  >
                    {res.label} ({res.type})
                  </a>
                ))}
              </div>
              <button
                type="button"
                onClick={() => toggleMilestone(activeMilestone.id)}
                className={`w-full py-2 px-4 rounded-xl text-xs font-semibold transition-colors ${
                  activeMilestone.completed
                    ? 'bg-[#30D6A0]/20 text-[#30D6A0] border border-[#30D6A0]/40'
                    : 'bg-[#8065FF] text-white hover:bg-[#6D4AFF]'
                }`}
              >
                {activeMilestone.completed ? 'Completed (Click to Undo)' : 'Mark Milestone Complete'}
              </button>
            </div>
          )}

          <div className="p-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-2 max-h-60 overflow-y-auto">
            {activeRoadmap.milestones.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-2 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-white/5"
              >
                <button
                  type="button"
                  onClick={() => toggleMilestone(m.id)}
                  className="flex items-center gap-2.5 text-left text-xs flex-1 min-w-0"
                >
                  {m.completed ? (
                    <CheckCircle2 className="w-4 h-4 text-[#30D6A0] shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                  <span className={`truncate ${m.completed ? 'line-through opacity-70' : 'font-medium'}`}>{m.title}</span>
                </button>
                <button
                  type="button"
                  aria-label={`Inspect ${m.title}`}
                  onClick={() => setSelectedNodeId(m.id)}
                  className="text-[11px] text-[#6D4AFF] dark:text-[#32C8F5] shrink-0"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
}
