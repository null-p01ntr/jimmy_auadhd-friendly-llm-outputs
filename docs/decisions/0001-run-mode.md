# ADR 0001: Run mode: single static response

Status: Accepted
Date: 2026-12-16

## Context
The server returns fixed text (rules and templates). No step depends on earlier findings.

## Decision
Single call, no workflow, no agent. Principle: Agentic or workflow approach (start with the simplest option).

## Consequences
Cheapest and most predictable. Rejected: an agent that rewrites user output (no need, higher cost and risk).

## Applies when
Always. Revisit when: a tool is added that transforms user text.
