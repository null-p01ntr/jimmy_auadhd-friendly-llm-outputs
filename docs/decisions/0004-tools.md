# ADR 0004: Three read-only MCP tools, fixed order

Status: Accepted
Date: 2026-12-16

## Context
Agents choose tools from descriptions alone. A changing tool list breaks prompt caching on the client side.

## Decision
Tools: get_format_rules, list_templates, get_template. Read-only, one job each, validated input, structured error that lists valid names. List order never changes mid-session. Principle: Tool usage.

## Consequences
Small context cost. Rejected: one tool per template (near-duplicates).

## Applies when
Any tool change. Revisit when: more than about 20 tools or tool-choice errors appear.
