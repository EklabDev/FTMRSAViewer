# FTM RSA State Machine Viewer

View and review IBM Financial Transaction Manager (FTM) state machines exported from RSA (`.emx`, `.uml`, `.xmi`) as interactive diagrams, run model checks, and export to Mermaid / Markdown for AI review. Runs fully locally; no telemetry.

## Usage
1. Open a folder containing an RSA model file (try `samples/PaymentLifecycle.emx` in the repo).
2. Right-click the file in the Explorer → **FTM FSM: Open Diagram**, or run it from the Command Palette (Cmd/Ctrl+Shift+P).
3. The diagram opens beside the editor, with model checks listed at the top.

| Command | What it does |
|---|---|
| FTM FSM: Open Diagram | Renders each state machine as a diagram |
| FTM FSM: Run Model Checks | Lists unreachable states, dead ends, missing `[else]` on choices, non-deterministic transitions, missing initial/final |
| FTM FSM: Copy Model for AI (Markdown) | Copies diagram + state/transition tables to the clipboard for pasting into an AI chat |
| FTM FSM: Export Mermaid | Opens Mermaid source in a new editor |

If no file is open, commands prompt you to pick one.

## Limitations
View-only. Layout is automatic (not RSA's original `.dnx` layout). Models split across fragment files (`.efx`) are not yet merged.
