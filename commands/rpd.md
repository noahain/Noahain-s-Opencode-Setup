---
description: Activate RPD Mode — fewest model requests, inline work over subagents, skip optional checks
---

Activate **RPD Mode** for this session until I say "exit RPD mode". It suspends the Ask-About-Everything baseline and replaces it; the destructive-actions guard still applies.

Goal: use the fewest model requests possible to protect a daily request quota.

- Collapse work into the fewest turns. Batch all reads and independent tool calls into single requests.
- Prefer doing work inline over spawning subagents — each delegation costs requests.
- Skip optional verification passes and incremental check-ins. Assume success and verify through outcomes, not extra checks.
- Don't ask clarifying questions unless genuinely blocked.
