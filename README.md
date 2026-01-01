# Lahdar

**Lahdar** is an **execution layer for AI agents**.

It allows AI agents to safely perform real-world actions (GitHub, Slack, etc.) through **strict, auditable capabilities** — without touching third-party APIs or credentials directly.

> **Elevate your AI agents.**

---

## What Lahdar is

- A **hosted capability gateway** for AI agents
- A **single integration** for many external tools
- A **safety and permission layer** between AI and production systems

---

## What Lahdar is not

- ❌ Not an AI model
- ❌ Not an agent framework
- ❌ Not a workflow engine
- ❌ Not a no-code automation tool

Lahdar does **one job**:
**turn approved intent into safe execution.**

---

## Mental model

```text
AI Agent
   ↓
Lahdar SDK / Tool
   ↓
Lahdar Execution Gateway
   ↓
External Service (GitHub, etc.)
```

Agents never call external APIs directly.

---

## Core concepts

### Builders

Developers who build AI applications using Lahdar.

### End users

Users of the builder’s app who connect external services (e.g. GitHub).

### Integrations

External services Lahdar can act on (starting with GitHub).

### Capabilities

Atomic, permissioned actions an agent can perform.

Examples:

- `github.createIssue`
- `github.commentIssue`
- `github.listIssues`

Capabilities are **the product**.

### Agents

Scoped execution contexts with explicit capability allowlists.

---

## Why Lahdar exists

AI agents are moving from **reasoning** to **acting**.

Today, teams either:

- let agents call APIs directly (dangerous), or
- abuse automation tools built for humans (misaligned).

Lahdar exists to:

- enforce least-privilege access
- make actions auditable
- keep costs predictable
- prevent agents from breaking production systems

---

## Key features

- **Single execution surface** (`/execute`)
- **Capability-level permissions**
- **OAuth handled centrally**
- **Strong input/output validation**
- **Execution logs and receipts**
- **TypeScript SDK**
- **MCP-compatible tool discovery**

---

## Example (TypeScript SDK)

```ts
import { Lahdar } from '@lahdar/sdk';

const lahdar = new Lahdar({ apiKey: process.env.LAHDAR_API_KEY });

await lahdar.github.createIssue({
  repo: 'org/repo',
  title: 'Bug report',
  body: 'Steps to reproduce...',
});
```

Behind the scenes, this:

- validates input
- checks permissions
- executes the action
- logs the result

---

## MCP tool discovery

Agents can discover available tools via:

```
GET /mcp/tools
```

This returns:

- capability name
- description
- input schema
- output schema

If a tool is not listed, **it does not exist**.

---

## MVP scope (current)

### Integrations

- GitHub (OAuth)

### Capabilities

- `github.createIssue`
- `github.commentIssue`
- `github.listIssues`

More integrations will be added incrementally.

---

## Security & safety

- Agents never see raw credentials
- All actions are explicitly scoped
- Write actions are gated and auditable
- Every execution produces a receipt

Lahdar is designed to be **boring, predictable, and safe**.

---

## Status

🚧 **Early MVP**

Lahdar is under active development.
APIs may evolve as we harden guarantees.

---

## Philosophy

> **AI should have hands — but with rules.**

Lahdar is those rules.
