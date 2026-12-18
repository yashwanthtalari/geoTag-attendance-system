---
name: subagent-orchestration
description: Plan and coordinate native Codex subagents for scoped repository reviews, testing, and implementation. Use when the user asks for agents, delegation, parallel work, or independent review.
---

# Subagent orchestration

Adapted from [Anygent/codex-subagent-orchestration-skill](https://github.com/Anygent/codex-subagent-orchestration-skill). Upstream examples target a different agent API; this version uses the Codex collaboration tools available in this workspace.

## Rules

- Follow the user's requested outcome and scope. An explicit request to use agents authorizes delegation for that task.
- Keep ownership of task framing, integration, and final verification in the parent session.
- Split work into bounded, independent tasks. Use read-only reviewers for audits; use implementation agents only when implementation is requested and file ownership is clear.
- Give each agent a self-contained prompt: objective, exact area/files, constraints, and expected evidence (repro, file and line references, or verification result).
- Avoid duplicate review lanes. Separate roles by component or concern and synthesize duplicate findings.
- Respect the available concurrency limit. Launch independent work in waves and continue until the requested number of agents or tasks has actually completed.
- Never ask review-only agents to edit files or run broad tests. Do not let agents change files outside their assigned scope.
- Treat agent messages as leads, not proof. Inspect relevant code and run the requested verification in the parent session when possible.
- Report the exact agent count, review areas, concrete findings, checks run, and any real-device or environment gaps.

## Review workflow

1. Inspect repository instructions, project status, source layout, and available test/build commands.
2. Define distinct lanes (for example: domain logic, student flow, faculty flow, persistence, accessibility, mobile layout, Android config, privacy, and exports).
3. Spawn native agents using the available `collaboration.spawn_agent` tool. Ask for concise, evidence-backed reports with file/line references and reproduction steps.
4. Read each report as it completes. Combine duplicates and independently inspect high-impact claims.
5. Run only the checks the user requested, then report pass/fail and limitations. Do not claim device behavior was tested unless a device or emulator was used.

## Implementation workflow

1. Have read-only agents identify and verify issues before changing shared code.
2. Assign each fix one owner and exact files; keep overlapping edits sequential.
3. Review each diff in the parent session and run relevant tests/builds after integration.
4. Summarize changed files, verification evidence, and unresolved findings.
