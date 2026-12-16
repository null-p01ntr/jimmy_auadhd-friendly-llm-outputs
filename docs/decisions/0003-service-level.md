# ADR 0003: Service level: interactive, under 1 s

Status: Accepted
Date: 2026-12-16

## Context
A user's agent waits on the response. Content is a static string. Target of 1 s is my starting value (unverified; measured 6 ms locally for /rules).

## Decision
Interactive level, time target under 1 s per request, quality floor = exact text match with the rules constant, cost about 0. Principle: Cost, time and quality service levels.

## Consequences
Free tier of Workers is enough at low traffic (unverified limits).

## Applies when
Always. Revisit when: traffic grows or limits change.
