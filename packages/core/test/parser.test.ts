import { readFileSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from 'vitest';
import { analyze, parseRsaXmi, toMermaid } from '../src';
const model = parseRsaXmi(readFileSync(join(__dirname, 'fixtures/sample.uml'), 'utf8'));
describe('parser', () => {
  it('parses machine, nested regions, transitions', () => {
    const m = model.machines[0];
    expect(m.name).toBe('PaymentLifecycle');
    expect(m.regions[0].states.length).toBe(7);
    expect(m.regions[0].transitions.length).toBe(5);
    expect(m.regions[0].states.find((s) => s.name === 'Processing')!.regions[0].states.length).toBe(2);
  });
  it('reads guards, triggers, entry, stereotypes', () => {
    const r = model.machines[0].regions[0];
    expect(r.transitions.find((t) => t.id === 't4')!.guard).toBe('amount < 1000000');
    expect(r.transitions.find((t) => t.id === 't2')!.triggers).toEqual(['ValidationOK']);
    expect(r.states.find((s) => s.name === 'Received')!.entry!.body).toBe('validatePayment()');
    expect(r.states.find((s) => s.name === 'Validated')!.stereotypes).toEqual(['Action']);
  });
  it('analyzes', () => {
    const msgs = analyze(model).map((f) => f.message);
    expect(msgs.some((x) => x.includes('Unreachable state "Orphan"'))).toBe(true);
    expect(msgs.some((x) => x.includes('Dead-end state "Rejected"'))).toBe(true);
  });
  it('exports mermaid', () => { expect(toMermaid(model.machines[0])).toContain('stateDiagram-v2'); });
});
