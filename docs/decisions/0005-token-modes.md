# ADR 0005: Auth: token mode and token-free mode

Status: Accepted
Date: 2026-12-16

## Context
Home-server instance should be private. Cloudflare instance serves public static text. User asked for a token URL. Security guidance prefers short-lived/OAuth tokens over static ones and 90-day rotation.

## Decision
One app, two modes. TOKEN env set = token required via /t/<token>/... or Authorization: Bearer (constant-time compare, min 16 chars). Unset = open. Worker is always open and read-only. Principle: Security and authentication.

## Consequences
Conflict accepted: static path token is less safe than OAuth (leaks in proxy logs). Mitigations: header option, token redacted from logs, README says rotate every 90 days. Rejected: OAuth (too heavy for static text).

## Applies when
Any auth change. Revisit when: the server serves anything non-public.
