# ADR 0007: Logging: metadata only, token redacted

Status: Accepted
Date: 2026-12-16

## Context
Logs may land on an SD card with limited endurance. Path tokens would otherwise be written into logs.

## Decision
Log method, redacted path, status, ms. Never bodies or tokens. Docker log capped at 1 MB x 2 files. Principle: Post-production monitoring (telemetry) and Security and authentication.

## Consequences
No usage analytics. No alerts defined (unverified need).

## Applies when
Any logging change. Revisit when: usage stats are wanted.
