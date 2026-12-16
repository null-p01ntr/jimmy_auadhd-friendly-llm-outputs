# ADR 0002: No model is called at runtime

Status: Accepted
Date: 2026-12-16

## Context
The product is a prompt block served to other people's agents. Nothing here needs generation, retrieval or caching.

## Decision
Model tier, tuning, RAG, cache and batch decisions are N/A. Principles: Model tier selection, Model tuning, RAG decisions, Cache and batch logic.

## Consequences
No provider keys, no token cost, no prompt eval. Rejected: a rewrite tool (see 0001).

## Applies when
Always. Revisit when: any tool calls a model.
