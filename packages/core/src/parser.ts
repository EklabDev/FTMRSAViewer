import { XMLParser } from 'fast-xml-parser';
import { Behavior, FsmModel, Machine, Region, State, StateKind, Transition } from './model';

const ARRAY = new Set(['packagedElement', 'ownedMember', 'region', 'subvertex', 'transition', 'trigger', 'ownedComment', 'ownedBehavior', 'ownedRule', 'body', 'language', 'eAnnotations', 'contents', 'entry', 'exit', 'doActivity', 'effect', 'xmi:Extension', 'Extension']);
const arr = <T>(v: T | T[] | undefined): T[] => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
const type = (n: any): string => String(n['@_xmi:type'] ?? n['@_type'] ?? '').replace(/^uml:/, '');
const id = (n: any): string => String(n['@_xmi:id'] ?? n['@_id'] ?? '');

/** Parse UML2/XMI (RSA .emx/.uml) into canonical FSM model. Stereotype applications are read from top-level elements with a `base_*` attribute. */
export function parseRsaXmi(xml: string, source = 'model'): FsmModel {
  const p = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_', isArray: (n) => ARRAY.has(n), parseAttributeValue: false, trimValues: true });
  const doc = p.parse(xml);
  const root: any = doc['xmi:XMI'] ?? doc['uml:Model'] ?? doc['xmi:xmi'] ?? doc[Object.keys(doc).find((k) => !k.startsWith('?')) ?? ''] ?? {};
  const warnings: string[] = [];

  // Pass 1: index stereotype applications by base element id.
  const stereos = new Map<string, string[]>();
  const walkRoot = (n: any) => {
    for (const [k, v] of Object.entries(n)) {
      if (k.startsWith('@_') || typeof v !== 'object') continue;
      for (const item of arr<any>(v as any)) {
        if (!item || typeof item !== 'object') continue;
        const base = Object.keys(item).find((a) => a.startsWith('@_base_'));
        if (base && !k.startsWith('uml:')) {
          const bid = String(item[base]);
          stereos.set(bid, [...(stereos.get(bid) ?? []), k.includes(':') ? k.split(':').pop()! : k]);
        }
      }
    }
  };
  walkRoot(root);

  const behavior = (n: any, key: string): Behavior | undefined => {
    const b = arr<any>(n[key])[0];
    if (!b) return undefined;
    const body = arr<any>(b.body).map((x) => (typeof x === 'object' ? x['#text'] : x)).join('\n') || b['@_name'] || '';
    return { name: b['@_name'], body: String(body), language: arr<any>(b.language).join(',') || undefined };
  };
  const doc_ = (n: any): string | undefined => arr<any>(n.ownedComment).map((c) => c['@_body'] ?? c.body).filter(Boolean).join('\n') || undefined;
  const kindOf = (n: any): StateKind => {
    const t = type(n);
    if (t === 'FinalState') return 'final';
    if (t === 'Pseudostate') {
      const k = n['@_kind'] ?? 'initial';
      return (['initial', 'choice', 'junction', 'fork', 'join'].includes(k) ? k : k.includes('istory') ? 'history' : 'other') as StateKind;
    }
    return arr(n.region).length ? 'composite' : 'simple';
  };

  const guardOf = (t: any): string | undefined => {
    const g = arr<any>(t.ownedRule)[0] ?? t.guard;
    if (!g) return undefined;
    const spec = g.specification ?? arr<any>(g.ownedRule)[0];
    const b = arr<any>(spec?.body)[0];
    const txt = typeof b === 'object' ? b?.['#text'] : b;
    return spec?.['@_body'] ?? txt ?? g['@_body'] ?? g['@_name'];
  };

  const parseRegion = (r: any): Region => {
    const states: State[] = arr<any>(r.subvertex).map((s) => ({
      id: id(s), name: s['@_name'] ?? type(s), kind: kindOf(s),
      entry: behavior(s, 'entry'), doActivity: behavior(s, 'doActivity'), exit: behavior(s, 'exit'),
      stereotypes: stereos.get(id(s)) ?? [], doc: doc_(s), regions: arr<any>(s.region).map(parseRegion),
    }));
    const transitions: Transition[] = arr<any>(r.transition).map((t) => ({
      id: id(t), source: String(t['@_source']), target: String(t['@_target']), name: t['@_name'],
      triggers: arr<any>(t.trigger).map((x) => String(x['@_name'] ?? x['@_event'] ?? '')).filter(Boolean),
      guard: guardOf(t), effect: behavior(t, 'effect'), stereotypes: stereos.get(id(t)) ?? [], doc: doc_(t),
    }));
    return { id: id(r), name: r['@_name'] ?? 'Region', states, transitions };
  };

  const machines: Machine[] = [];
  const visit = (n: any) => {
    if (!n || typeof n !== 'object') return;
    if (type(n) === 'StateMachine') {
      machines.push({ id: id(n), name: n['@_name'] ?? 'StateMachine', regions: arr<any>(n.region).map(parseRegion), stereotypes: stereos.get(id(n)) ?? [] });
      return;
    }
    for (const [k, v] of Object.entries(n)) if (!k.startsWith('@_')) arr<any>(v as any).forEach(visit);
  };
  visit(root);
  if (!machines.length) warnings.push('No uml:StateMachine found. Check file type or model fragments (.efx).');
  return { source, machines, warnings };
}
