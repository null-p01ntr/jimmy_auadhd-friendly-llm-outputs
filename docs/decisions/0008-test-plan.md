# ADR 0008: Test plan: golden set via node:test

Status: Accepted
Date: 2026-12-16

## Context
Failure modes are auth mistakes and rules drift.

## Decision
11 tests in test/app.test.ts: rules text equality, template lookup, MCP protocol, token and no-token cases, log redaction, rate limit. Run: npm test and npm run typecheck. Baseline: 11/11 pass on 2026-12-16. Goal: stay 11/11, guard: any auth test must never be removed. Principle: Upgrade testing.

## Consequences
Worker runtime (wrangler dev) and Docker image build are not yet verified.

## Applies when
Any change to src/. Revisit when: rules text changes (update the golden text).
