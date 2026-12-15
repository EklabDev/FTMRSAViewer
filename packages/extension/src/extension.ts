import * as vscode from 'vscode';
import { analyze, FsmModel, parseRsaXmi, toMarkdown, toMermaid } from '@eklabdev/ftm-fsm-core';

async function load(uri?: vscode.Uri): Promise<FsmModel | undefined> {
  uri ??= vscode.window.activeTextEditor?.document.uri ?? (await vscode.window.showOpenDialog({ filters: { 'RSA models': ['emx', 'uml', 'xmi'] } }))?.[0];
  if (!uri) return;
  const text = Buffer.from(await vscode.workspace.fs.readFile(uri)).toString('utf8');
  const model = parseRsaXmi(text, uri.fsPath);
  model.warnings.forEach((w) => vscode.window.showWarningMessage(w));
  return model;
}

function html(webview: vscode.Webview, ctx: vscode.ExtensionContext, model: FsmModel): string {
  const lib = webview.asWebviewUri(vscode.Uri.joinPath(ctx.extensionUri, 'media', 'mermaid.min.js'));
  const nonce = Math.random().toString(36).slice(2);
  const diagrams = model.machines.map((m) => ({ name: m.name, src: toMermaid(m) }));
  const findings = analyze(model);
  const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!));
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${webview.cspSource} data:; style-src 'unsafe-inline'; script-src 'nonce-${nonce}' ${webview.cspSource};">
<style>body{font-family:var(--vscode-font-family);color:var(--vscode-foreground);padding:12px}h2{margin-top:24px}.f{font-size:12px}.warning{color:var(--vscode-editorWarning-foreground)}.error{color:var(--vscode-editorError-foreground)}</style></head><body>
<h1>${esc(model.machines.map((m) => m.name).join(', ') || 'No state machines')}</h1>
<details open><summary>Model checks (${findings.length})</summary>${findings.map((f) => `<div class="f ${f.severity}">${f.severity}: ${esc(f.message)}</div>`).join('')}</details>
${diagrams.map((d, i) => `<h2>${esc(d.name)}</h2><pre class="mermaid" id="d${i}">${esc(d.src)}</pre>`).join('')}
<script nonce="${nonce}" src="${lib}"></script>
<script nonce="${nonce}">const dark=document.body.classList.contains('vscode-dark');mermaid.initialize({startOnLoad:true,securityLevel:'strict',theme:dark?'dark':'default',maxTextSize:500000});</script></body></html>`;
}

export function activate(ctx: vscode.ExtensionContext) {
  const reg = (id: string, fn: (...a: any[]) => any) => ctx.subscriptions.push(vscode.commands.registerCommand(id, fn));
  reg('ftmFsm.open', async (uri?: vscode.Uri) => {
    const model = await load(uri); if (!model) return;
    const panel = vscode.window.createWebviewPanel('ftmFsm', 'FTM FSM', vscode.ViewColumn.Beside, { enableScripts: true, localResourceRoots: [vscode.Uri.joinPath(ctx.extensionUri, 'media')] });
    panel.webview.html = html(panel.webview, ctx, model);
  });
  reg('ftmFsm.copyForAi', async (uri?: vscode.Uri) => { const m = await load(uri); if (m) { await vscode.env.clipboard.writeText(toMarkdown(m)); vscode.window.showInformationMessage('FSM Markdown copied.'); } });
  reg('ftmFsm.exportMermaid', async (uri?: vscode.Uri) => { const m = await load(uri); if (m) vscode.workspace.openTextDocument({ language: 'markdown', content: m.machines.map((x) => '```mermaid\n' + toMermaid(x) + '\n```').join('\n\n') }).then((d) => vscode.window.showTextDocument(d)); });
  reg('ftmFsm.check', async (uri?: vscode.Uri) => { const m = await load(uri); if (!m) return; const f = analyze(m); const ch = vscode.window.createOutputChannel('FTM FSM'); ch.clear(); f.forEach((x) => ch.appendLine(`${x.severity}: [${x.machine}] ${x.message}`)); ch.show(); });
}
export function deactivate() {}
