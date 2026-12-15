export type StateKind = 'simple' | 'composite' | 'initial' | 'final' | 'choice' | 'junction' | 'fork' | 'join' | 'history' | 'other';
export interface Behavior { name?: string; body: string; language?: string }
export interface Transition { id: string; source: string; target: string; name?: string; triggers: string[]; guard?: string; effect?: Behavior; stereotypes: string[]; doc?: string }
export interface State { id: string; name: string; kind: StateKind; entry?: Behavior; doActivity?: Behavior; exit?: Behavior; stereotypes: string[]; doc?: string; regions: Region[] }
export interface Region { id: string; name: string; states: State[]; transitions: Transition[] }
export interface Machine { id: string; name: string; regions: Region[]; stereotypes: string[] }
export interface FsmModel { source: string; machines: Machine[]; warnings: string[] }
