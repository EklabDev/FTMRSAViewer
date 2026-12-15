import { FsmModel, Region, State } from './model';
export interface Finding { severity: 'error' | 'warning' | 'info'; machine: string; message: string; elementId?: string }

const flat = (r: Region): State[] => r.states.flatMap((s) => [s, ...s.regions.flatMap(flat)]);

export function analyze(model: FsmModel): Finding[] {
  const out: Finding[] = [];
  for (const m of model.machines) {
    const visitRegion = (r: Region) => {
      const states = r.states; const ts = r.transitions;
      if (!states.some((s) => s.kind === 'initial')) out.push({ severity: 'warning', machine: m.name, message: `Region "${r.name}" has no initial state` });
      if (!states.some((s) => s.kind === 'final')) out.push({ severity: 'info', machine: m.name, message: `Region "${r.name}" has no final state` });
      const reach = new Set(states.filter((s) => s.kind === 'initial').map((s) => s.id));
      for (let ch = true; ch; ) { ch = false; for (const t of ts) if (reach.has(t.source) && !reach.has(t.target)) { reach.add(t.target); ch = true; } }
      for (const s of states) {
        if (!reach.has(s.id) && s.kind !== 'initial') out.push({ severity: 'warning', machine: m.name, message: `Unreachable state "${s.name}"`, elementId: s.id });
        if (!['final'].includes(s.kind) && !ts.some((t) => t.source === s.id) && !s.regions.length) out.push({ severity: 'warning', machine: m.name, message: `Dead-end state "${s.name}" (no outgoing transitions)`, elementId: s.id });
        if (s.kind === 'choice' && !ts.filter((t) => t.source === s.id).some((t) => /else/i.test(t.guard ?? ''))) out.push({ severity: 'warning', machine: m.name, message: `Choice "${s.name}" has no [else] branch`, elementId: s.id });
        s.regions.forEach(visitRegion);
      }
      const seen = new Map<string, string>();
      for (const t of ts) {
        const key = `${t.source}|${t.triggers.join(',')}|${t.guard ?? ''}`;
        if (t.triggers.length && seen.has(key)) out.push({ severity: 'warning', machine: m.name, message: `Non-deterministic: duplicate trigger/guard from the same state (${t.triggers.join(',')})`, elementId: t.id });
        seen.set(key, t.id);
      }
    };
    m.regions.forEach(visitRegion);
    const names = flat({ id: '', name: '', states: m.regions.flatMap((r) => r.states), transitions: [] }).filter((s) => s.kind === 'simple' || s.kind === 'composite').map((s) => s.name);
    names.filter((n, i) => names.indexOf(n) !== i).forEach((n) => out.push({ severity: 'info', machine: m.name, message: `Duplicate state name "${n}"` }));
  }
  return out;
}
