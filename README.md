# FTMRSAViewer

VS Code extension (publisher `EKLABDEV`) to visualise and parse IBM FTM / RSA state machines so architects, developers, business and AI can review them.

- `packages/core` – parser (UML2/XMI → canonical model), model checks, Mermaid/Markdown/JSON exports, CLI.
- `packages/extension` – the VS Code extension.
- `samples/` – synthetic sample `.emx` for testing.

## Using the extension
1. Install it (see below) and reload VS Code (Command Palette → *Developer: Reload Window*).
2. Open this folder, then right-click `samples/PaymentLifecycle.emx` → **FTM FSM: Open Diagram**.
3. Other commands (Command Palette): **Run Model Checks**, **Copy Model for AI (Markdown)**, **Export Mermaid**.

Full command list: [packages/extension/README.md](packages/extension/README.md).

## Development
Requires Node 20+.

| Command | Purpose |
|---|---|
| `npm install` | Install dependencies |
| `npm test` | Run parser/checker tests |
| `npm run build` | Build core + extension |
| `npm run package` | Build and create the `.vsix` in `packages/extension/` |
| `npm run install:local` | Package and install into VS Code (needs `code` on PATH); reload the window afterwards |
| `npm run clean` | Remove build output and `.vsix` |

To debug, open the repo in VS Code and press F5 after `npm run build`.

### CLI
```
node packages/core/dist/cli.js samples/PaymentLifecycle.emx --format json|mermaid|md|check
```

## Publishing
1. Create publisher `EKLABDEV` at https://marketplace.visualstudio.com/manage and an Azure DevOps PAT (scope *Marketplace → Manage*); save it as the GitHub secret `VSCE_PAT` (optional `OVSX_PAT` for Open VSX).
2. Bump `version` in `packages/extension/package.json` and update `CHANGELOG.md`.
3. Tag and push: `git tag v0.1.0 && git push --tags`. The release workflow checks the tag matches the version, tests, publishes (tags like `v0.2.0-pre` go to the pre-release channel) and attaches the VSIX to a GitHub Release.

> The Marketplace is public. Keep company-specific FTM mappings and real models out of the repo and the package.
