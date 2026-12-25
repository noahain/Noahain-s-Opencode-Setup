---
name: engineering-standards
description: Use when writing, editing, or reviewing code — personal code style, commit and branch conventions, API design, and testing standards across all projects.
---

# Engineering Standards

## Code Style

### General Principles
- Keep logic in one function unless it's genuinely reusable or composable. Don't extract single-use helpers preemptively — inline at the call site unless the helper is reused, hides a genuinely complex boundary, or has a clear independent name that improves the caller.
- Avoid `try`/`catch` where possible, but never swallow real errors or ignore error returns. Handle errors explicitly at trust boundaries.
- Rely on type inference; avoid explicit annotations unless needed for exports or clarity. Put explicit return types on exported functions.
- In typed languages, avoid escape-hatch types (e.g. `any` in TS).
- Prefer functional array methods (`map`/`filter`/`flatMap`) over manual loops; use type guards on `filter` to preserve inference.
- Inline values used only once instead of naming an intermediate variable.
- Functions do one thing — if you need "and" to describe it, split it. Name variables after what they hold, functions after what they do. Don't abbreviate (`getUserProfile`, not `getUsrProf`).

### Variables & Control Flow
- Prefer `const` over `let`; use ternaries or early returns instead of reassignment.
- Avoid `else`; prefer early returns.
- Avoid unnecessary destructuring; use dot notation to preserve context.

### Imports
- Never alias imports (`import { foo as bar }`).
- Never use star imports (`import * as Foo`). If a namespace is needed, import the module's own exported namespace by name.
- Group imports at the top: stdlib, external packages, internal modules.
- Prefer dynamic imports for heavy modules only needed on selected code paths, especially in startup-sensitive entrypoints. Destructure the bindings near the top of the narrowest scope that needs them.

### Complex Logic
- Make the main function read as the happy path; move supporting details into small helpers below it.
- Extract only when it names a real concept (e.g. `requireConfig`, `readMetadata`), not to break up simple expressions. Keep helpers close to the code they support.

### Comments
- Don't write comments or docstrings.
- No commented-out code — delete it; git remembers.

### Commits & Branches
- Commit messages and PR titles: `type(scope): summary` — `feat`, `fix`, `docs`, `chore`, `refactor`, `test`. Scope optional.
- Branch names: short, at most three hyphenated words, no slashes or type prefixes (e.g. `session-recovery`, not `feat/session-recovery`).

### JavaScript / TypeScript
- Prefer Bun APIs when available (e.g. `Bun.file()`).
- Drizzle: use snake_case field names so column names don't need restating as strings.
- Effect: bind services to named variables before calling methods; prefer `Schema.UnknownFromJsonString` + `Schema.decodeUnknownOption` over `JSON.parse` wrapped in `Effect.try`; don't return `Effect` from helpers that aren't actually effectful.

## API Design

- Validate every endpoint's inputs at the boundary; never trust raw request data.
- Consistent error shape: `{ "error": { "code": "...", "message": "..." } }`.
- Correct status codes: 201 created, 404 not found, 422 validation error.
- Keep route handlers thin — push business logic into service functions.
- All endpoints have request/response type definitions.
- Log errors with context (request id, user id, endpoint); never log secrets (tokens, passwords).
- Rate-limit any public-facing endpoint.

## Testing Standards

- Test behavior and the public API of a module, not internal functions or implementation details. Don't duplicate the implementation's logic into the test.
- Prefer real dependencies; mock only external services (third-party APIs, networked databases). Reach for global overrides only when there's truly no other option.
- One clear assertion per test, named after what it proves. Group with `describe`; individual cases with `it`/`test`.
- Every bug fix ships with a regression test that fails without the fix.
- Run the full suite (via `test-engineer`) before marking any task complete.
