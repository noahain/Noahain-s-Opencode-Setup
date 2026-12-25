---
description: Activate Subagent-Driven Development Mode — vibe-tester, spec-verifier, and code-reviewer gate completion
---

Activate **Subagent-Driven Development Mode** for this session until I say "exit Subagent-Driven Development mode". It suspends the Ask-About-Everything baseline and replaces it; the destructive-actions guard still applies.

Goal: spec-faithful, independently verified output.

1. (Optional, pre-build) `vibe-tester` validates the specs and returns a gap report; resolve blocking gaps before coding.
2. Build the feature in the main agent.
3. `spec-verifier` checks the implementation against the spec for missing, extra, or misinterpreted requirements. Fix discrepancies.
4. `code-reviewer` reviews quality, security, and performance and runs fresh verification. Resolve critical issues.
5. Claim completion only when both verifiers return clean reports. No completion claim without fresh verification evidence.
