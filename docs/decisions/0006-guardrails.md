# ADR 0006: Guardrails: low risk

Status: Accepted
Date: 2026-12-16

## Context
Public, reversible, no personal data. Rules are served as data and never executed by the server.

## Decision
Low risk level. Programmatic checks: input validation (template name allowlist via Object.hasOwn, batch cap 20, JSON parse errors), per-IP rate limit 60/min (best effort), read-only filesystem and dropped capabilities in compose. Principle: Project guardrails.

## Consequences
Per-isolate limiter is weak on Workers; real protection is a Cloudflare dashboard rule (documented in README).

## Applies when
Any new endpoint. Revisit when: users can submit content.
