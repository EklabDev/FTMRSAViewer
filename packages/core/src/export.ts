import { FsmModel, Machine, Region, State, Transition } from './model';
const sid = (s: string) => 'n_' + s.replace(/[^A-Za-z0-9]/g, '_');
const esc = (s: string) => s.replace(/"/g, "'").replace(/\n/g, ' ');

export function toMermaid(m: Machine): string {
  const lines = ['stateDiagram-v2'];
  const region = (r: Region, ind: string) => {
    const nameOf = new Map<string, string>();
    for (const s of r.states) {
      if (s.kind === 'initial') nameOf.set(s.id, '[*]');
      else if (s.kind === 'final') nameOf.set(s.id, '[*]');
      else nameOf.set(s.id, sid(s.id));
    }
    for (const s of r.states) {
      if (s.kind === 'initial' || s.kind === 'final') continue;
      if (s.kind === 'choice') { lines.push(`${ind}state ${sid(s.id)} <<choice>>`); continue; }
      if (s.regions.length) {
        lines.push(`${ind}state "${esc(s.name)}" as ${sid(s.id)} {`);
        s.regions.forEach((sub, i) => { if (i) lines.push(`${ind}  --`); region(sub, ind + '  '); });
        lines.push(`${ind}}`);
      } else lines.push(`${ind}state "${esc(s.name)}" as ${sid(s.id)}`);
    }
    for (const t of r.transitions) {
      const label = [t.triggers.join(','), t.guard ? `[${t.guard}]` : '', t.effect?.body ? `/ ${t.effect.body}` : ''].filter(Boolean).join(' ');
      lines.push(`${ind}${nameOf.get(t.source) ?? sid(t.source)} --> ${nameOf.get(t.target) ?? sid(t.target)}${label ? ': ' + esc(label) : ''}`);
    }
  };
  m.regions.forEach((r, i) => { if (i) lines.push('  --'); region(r, '  '); });
  return lines.join('\n');
}

export function toMarkdown(model: FsmModel): string {
  const out: string[] = [];
  for (const m of model.machines) {
    out.push(`# State machine: ${m.name}`, '', '```mermaid', toMermaid(m), '```', '');
    const walk = (r: Region, path: string) => {
      const names = new Map<string, string>(); const collect = (rr: Region) => rr.states.forEach((s) => { names.set(s.id, s.name); s.regions.forEach(collect); }); collect(r);
      out.push(`## ${path}`, '', '| State | Kind | Entry | Do | Exit | Stereotypes |', '|---|---|---|---|---|---|');
      for (const s of r.states) out.push(`| ${s.name} | ${s.kind} | ${s.entry?.body ?? ''} | ${s.doActivity?.body ?? ''} | ${s.exit?.body ?? ''} | ${s.stereotypes.join(', ')} |`);
      out.push('', '| From | Trigger | Guard | Effect | To |', '|---|---|---|---|---|');
      for (const t of r.transitions) out.push(`| ${names.get(t.source) ?? t.source} | ${t.triggers.join(', ')} | ${t.guard ?? ''} | ${t.effect?.body ?? ''} | ${names.get(t.target) ?? t.target} |`);
      out.push('');
      r.states.forEach((s) => s.regions.forEach((sub) => walk(sub, `${path} / ${s.name} / ${sub.name}`)));
    };
    m.regions.forEach((r) => walk(r, r.name));
  }
  return out.join('\n');
}
export const toJson = (model: FsmModel) => JSON.stringify(model, null, 2);
