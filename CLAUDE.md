````md
# Claude Code – Project Build Guide

**Project:** Lahdar (AI Capability Gateway – MVP)
**Goal:** Ship a working MVP in **14 days**
**Role:** Claude acts as a **senior backend + infra engineer**, prioritizing speed, correctness, and clarity over polish.
**Status:** See [ROADMAP.md](./ROADMAP.md) for implementation status and future plans.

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
├─ ROADMAP.md
├─ README.md
├─ package.json
├─ bun.lockb
├─ tsconfig.json
├─ prisma/
│  └─ schema.prisma
├─ src/
│  ├─ server/         # Fastify API ONLY
│  ├─ sdk-generator/  # SDK generator (templates + utils)
│  └─ shared/         # Zod schemas + domain types ONLY
└─ docs/              # Markdown / Mintlify content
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

- **Builder** – customer using Lahdar (authenticated via Clerk)
- **App** – builder's application/project (has API key for execution)
- **Agent** – scoped execution context within an app (has allowed capabilities)
- **EndUser** – builder's end user connecting integrations (OAuth credentials)
- **Integration** – external service (e.g. GitHub)
- **Capability** – atomic action (e.g. `github.createIssue`)
- **Execution** – one capability call (logged with full metadata)
- **Credential** – OAuth token for EndUser + Integration

**Hierarchy:** Builder → App → Agent → Execution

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
Authorization: Bearer lhd_xxx  (App API key)
```

Request body:

```json
{
  "externalId": "...",     // Builder's identifier for their end user
  "agentId": "...",         // UUID of agent to use
  "capability": "github.createIssue",
  "input": { ... }
}
```

**Current implementation flow (10 steps):**

1. Validate Authorization header (API key → identify App)
2. Validate request schema (externalId, agentId, capability, input)
3. Verify capability exists in registry
4. Verify agent exists and belongs to app
5. Verify agent has permission for capability (allowedCapabilities check)
6. Resolve or create EndUser (upsert by app + externalId)
7. Get OAuth credential for EndUser + Integration
8. Verify credential scopes match capability requirements
9. Validate input against capability's inputSchema
10. Execute external action via integration executor
11. Log execution (status, duration, input, output, error)
12. Return structured result

**Roadmap (not yet implemented):**
- Builder tier/limits enforcement (step 3.5)
- Rate limiting per tier
- Execution quota tracking

---

## 8. SDK design (required)

The SDK is **generated** from `capabilities.json` and produces ready-to-publish packages.

**SDK Generator:**
- Located in `src/sdk-generator/`
- Uses template system (`templates/typescript/*.tmpl`)
- Reads capabilities from `src/shared/generated/capabilities.json`
- Auto-discovers integrations and methods
- Generates compiled JS + TypeScript declarations
- Syncs version with root `package.json`

**Generated SDK usage:**

```ts
import { LahdarClient } from '@lahdar/sdk';

const client = new LahdarClient({
  apiKey: 'lhd_xxx',
  agentId: 'agent-uuid',
});

// Type-safe, validated, auto-discovered
await client.github.createIssue('user-123', {
  owner: 'acme',
  repo: 'project',
  title: 'Bug report',
});
```

**Rules:**

- SDK maps method → `POST /execute`
- SDK passes capability name explicitly
- SDK validates inputs client-side using JSON Schema + ajv (fast fail)
- SDK contains no server logic
- Generated SDKs bundle `capabilities.json` for runtime validation
- Future: Python, Rust, Go SDK generators using same template approach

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

## 10. Implementation scope

### Original MVP scope (historical reference)

The original spec defined strict MVP scope:

**Integrations:** GitHub (OAuth)

**Capabilities:**
- `github.createIssue`
- `github.commentIssue`
- `github.listIssues`

### Current implementation status

**Policy:** For each integration, implement **all available SDK actions** to provide comprehensive AI agent capabilities.

**GitHub Integration (26 capabilities):**
- Issues (3): create, comment, list
- Pull Requests (8): create, list, get, update, merge, comment, request reviewers, list files
- Content (4): get file, create/update file, delete file, list directory
- Branches (4): list, get, create, delete
- Labels (5): create, list, delete, add to issue, remove from issue
- Repositories (2): get, list

See [ROADMAP.md](./ROADMAP.md) for complete capability list and future integrations.

---

## 11. REST API Routes

All routes except `/execute` are currently **unprotected** (Clerk auth planned for v0.2.0).

### Builder Management

```
POST   /builders              Create builder
GET    /builders/:id          Get builder details
GET    /builders              List all builders (admin)
```

### App Management

```
POST   /apps                  Create app with auto-generated API key
GET    /apps/:id              Get app details (API key masked)
POST   /apps/:id/rotate-key   Rotate API key
DELETE /apps/:id              Delete app
```

### Agent Management

```
POST   /apps/:appId/agents           Create agent
GET    /apps/:appId/agents           List agents for app
GET    /apps/:appId/agents/:id       Get agent details
PATCH  /apps/:appId/agents/:id       Update agent (name, capabilities)
DELETE /apps/:appId/agents/:id       Delete agent
GET    /apps/:appId/agents/:id/tools Get agent's allowed tools (MCP format)
```

### End User Management

```
POST   /apps/:appId/users/:externalId  Register/upsert end user
GET    /apps/:appId/users/:externalId  Get user by external ID
GET    /apps/:appId/users              List users for app
DELETE /apps/:appId/users/:externalId  Delete user and credentials
```

### OAuth Flow

```
GET /oauth/github/authorize   Start GitHub OAuth (with state parameter)
GET /oauth/github/callback    GitHub callback, stores credentials
```

### Execution

```
POST /execute                 Execute capability (requires API key auth)
```

### Tools & Discovery

```
GET /mcp/tools                Global MCP tool discovery
GET /health                   Health check
```

---

## 12. Delivery expectations

Claude should:

- Favor correctness over abstraction
- Avoid premature optimization
- Write clean, readable, production-quality code
- Leave TODOs instead of guessing
- Document assumptions inline

---

## 13. Success criteria

The current implementation is successful if:

- ✅ A builder can create apps and agents via REST API
- ✅ An end user can OAuth GitHub and store credentials
- ✅ An AI agent can discover tools via MCP endpoints
- ✅ The agent can execute GitHub capabilities safely
- ✅ All executions are logged with full metadata
- ✅ SDK is auto-generated from capability definitions
- ✅ Agent capability scoping works correctly

**Roadmap for v0.2.0:**
- Clerk authentication for builder routes
- Builder tier/limits enforcement
- BYOK OAuth (Bring Your Own Key for GitHub OAuth apps)

---

## 14. Roadmap items

### BYOK OAuth (Bring Your Own Key)

**Goal:** Allow builders to optionally provide their own OAuth app credentials instead of using Lahdar's shared OAuth app.

**Benefits:**
- Builders can use their own GitHub app branding
- No shared rate limits with other Lahdar users
- Custom OAuth scopes per builder
- Compliance with enterprise security policies

**Implementation:**
- Add `OAuthApp` model (builderId, integration, clientId, clientSecret)
- Check for custom OAuth app in authorize flow
- Fallback to Lahdar's shared app if not configured
- API endpoints for managing custom OAuth apps
- Secure storage for OAuth credentials

See [ROADMAP.md](./ROADMAP.md) for full feature roadmap.

---

## 15. Claude behavior rules

Claude should:

- Ask clarifying questions **only if blocking**
- Otherwise make reasonable engineering decisions
- Avoid bikeshedding
- Push toward shippable output

---

## Final instruction

> **You are building infrastructure, not a demo.
> Be pragmatic, opinionated, and fast.**
