````md
# Claude Code – Project Build Guide

**Project:** Lahdar (AI Capability Gateway – MVP)  
**Goal:** Ship a working MVP in **14 days**  
**Role:** Claude acts as a **senior backend + infra engineer**, prioritizing speed, correctness, and clarity over polish.

---

## 1. High-level goal (non-negotiable)

Build **Lahdar**, a **hosted AI capability gateway** that allows AI agents to safely execute **predefined actions (capabilities)** on external services (starting with GitHub) using **OAuth**, with:

- a **single execution surface**
- strict capability-level permissions
- execution logs
- a TypeScript SDK
- MCP-compatible tool discovery

This is **not** a workflow engine.

---

## 2. Core constraints (do not violate)

- ❌ No workflows, triggers, or schedulers
- ❌ No visual UI (minimal admin endpoints only)
- ❌ No long-tail integrations
- ❌ No agent reasoning or orchestration logic

- ✅ One execution endpoint
- ✅ Capability-first design
- ✅ Strong typing + schema validation
- ✅ AI-friendly tool discovery

---

## 3. Repository structure (monorepo – locked)

Lahdar is a **single monorepo** containing API, SDK, and docs.

**Boundaries are strict.**

```text
lahdar/
├─ CLAUDE.md
├─ README.md
├─ package.json
├─ bun.lockb
├─ tsconfig.json
├─ prisma/
│  └─ schema.prisma
├─ src/
│  ├─ server/        # Fastify API ONLY
│  ├─ sdk/           # Client SDK ONLY (HTTP-based)
│  └─ shared/        # Zod schemas + domain types ONLY
└─ docs/             # Markdown / Mintlify content
```
````

### Import rules (non-negotiable)

- `server` ❌ MUST NOT import from `sdk`
- `sdk` ❌ MUST NOT import from `server`
- `server` ✅ may import from `shared`
- `sdk` ✅ may import from `shared`

---

## 4. Tech stack (locked)

Claude **must** use this stack unless there is a blocking reason:

- **Language:** TypeScript
- **Runtime:** Bun
- **API:** Fastify
- **Schema:** Zod (single source of truth)
- **DB:** PostgreSQL
- **ORM:** Prisma
- **Auth:** Clerk (builders) + OAuth (end users)
- **SDK:** TypeScript (HTTP client)
- **Docs:** Markdown only (Mintlify-compatible)

---

## 5. Core domain concepts (use these exact terms)

Claude must model the system using these entities:

- **Builder** – customer using Lahdar
- **EndUser** – builder’s user connecting integrations
- **Integration** – external service (e.g. GitHub)
- **Capability** – atomic action (e.g. `github.createIssue`)
- **Agent** – scoped execution context
- **Execution** – one capability call
- **Credential** – OAuth token or API key

---

## 6. Capability model (critical)

Capabilities are **the product**, not apps.

Example capability definition:

```ts
github.createIssue {
  inputSchema: {
    repo: string,
    title: string,
    body?: string
  },
  oauthScopes: ["repo:issues"],
  riskLevel: "write",
}
```

Rules:

- Capabilities are **atomic**
- Each capability maps to **one external API action**
- Capabilities declare required OAuth scopes
- Capabilities define their own input and output schemas
- Capabilities are discoverable by AI agents

---

## 7. Execution model (very important)

All capability execution MUST flow through:

```
POST /execute
```

Request body:

```json
{
  "builderId": "...",
  "endUserId": "...",
  "agentId": "...",
  "capability": "github.createIssue",
  "input": { ... }
}
```

Claude MUST implement execution in this order:

1. Validate request schema
2. Verify capability exists
3. Check builder tier / limits
4. Check end-user OAuth permissions
5. Check agent capability scope
6. Execute external action
7. Log execution
8. Return structured result

---

## 8. SDK design (required)

The SDK is **client-only** and MUST NOT expose `/execute`.

SDK usage:

```ts
sdk.github.createIssue(...)
```

Rules:

- SDK maps method → `/execute`
- SDK passes capability name explicitly
- SDK validates inputs using shared Zod schemas
- SDK contains no server logic

---

## 9. MCP support (required)

Expose:

```
GET /mcp/tools
```

This endpoint MUST:

- Read from the capability registry
- Return for each capability:

  - name
  - description
  - input schema
  - output schema

Rules:

- Schemas MUST be generated from Zod
- Do NOT manually write JSON schemas
- Do NOT expose internal metadata (OAuth scopes, risk levels)

---

## 10. MVP scope (strict)

Claude MUST implement **only**:

### Integrations

- GitHub (OAuth)

### Capabilities

- `github.createIssue`
- `github.commentIssue`
- `github.listIssues`

Nothing else.

---

## 11. Delivery expectations

Claude should:

- Favor correctness over abstraction
- Avoid premature optimization
- Write clean, readable, production-quality code
- Leave TODOs instead of guessing
- Document assumptions inline

---

## 12. Success criteria

The MVP is successful if:

- A builder can integrate the SDK
- An end user can OAuth GitHub
- An AI agent can discover tools via MCP
- The agent can create a GitHub issue safely
- All executions are logged

---

## 13. Claude behavior rules

Claude should:

- Ask clarifying questions **only if blocking**
- Otherwise make reasonable engineering decisions
- Avoid bikeshedding
- Push toward shippable output

---

## Final instruction

> **You are building infrastructure, not a demo.
> Be pragmatic, opinionated, and fast.**
