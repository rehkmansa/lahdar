# Lahdar Development Roadmap

Last updated: January 2, 2026

---

## ✅ Implemented (v0.1.0)

### Core Infrastructure
- [x] Fastify API server with TypeScript
- [x] PostgreSQL database with Prisma ORM
- [x] Builder → App → Agent → Execution hierarchy
- [x] Execution logging with full metadata (status, duration, errors)
- [x] Zod schema validation (single source of truth)

### Authentication & Authorization
- [x] API key generation and validation (`lhd_*` prefix)
- [x] OAuth 2.0 flow for GitHub (shared app)
- [x] Agent capability scoping (per-agent allowed capabilities)
- [x] OAuth scope verification before execution
- [x] API key rotation endpoint

### GitHub Integration (26 capabilities)

**Issues (3):**
- [x] `github.createIssue`
- [x] `github.commentIssue`
- [x] `github.listIssues`

**Pull Requests (8):**
- [x] `github.createPullRequest`
- [x] `github.listPullRequests`
- [x] `github.getPullRequest`
- [x] `github.updatePullRequest`
- [x] `github.mergePullRequest`
- [x] `github.commentPullRequest`
- [x] `github.requestReviewers`
- [x] `github.listPullRequestFiles`

**Content/Files (4):**
- [x] `github.getFileContents`
- [x] `github.createOrUpdateFile`
- [x] `github.deleteFile`
- [x] `github.listDirectoryContents`

**Branches (4):**
- [x] `github.listBranches`
- [x] `github.getBranch`
- [x] `github.createBranch`
- [x] `github.deleteBranch`

**Labels (5):**
- [x] `github.createLabel`
- [x] `github.listLabels`
- [x] `github.deleteLabel`
- [x] `github.addLabelsToIssue`
- [x] `github.removeLabelFromIssue`

**Repositories (2):**
- [x] `github.getRepository`
- [x] `github.listRepositories`

### SDK & Tools
- [x] TypeScript SDK generator with template system
- [x] JSON Schema generation from Zod definitions
- [x] Client-side input validation via ajv library
- [x] MCP-compatible tool discovery endpoint
- [x] Version syncing with root package.json
- [x] Compiled SDK output (.js + .d.ts)
- [x] Auto-discovery of capabilities from capabilities.json

### REST API Routes

**Builder Management:**
- [x] `POST /builders` - Create builder
- [x] `GET /builders/:id` - Get builder details
- [x] `GET /builders` - List all builders

**App Management:**
- [x] `POST /apps` - Create app with auto-generated API key
- [x] `GET /apps/:id` - Get app details (API key masked)
- [x] `POST /apps/:id/rotate-key` - Rotate API key
- [x] `DELETE /apps/:id` - Delete app

**Agent Management:**
- [x] `POST /apps/:appId/agents` - Create agent
- [x] `GET /apps/:appId/agents` - List agents
- [x] `GET /apps/:appId/agents/:id` - Get agent details
- [x] `PATCH /apps/:appId/agents/:id` - Update agent (name, capabilities)
- [x] `DELETE /apps/:appId/agents/:id` - Delete agent
- [x] `GET /apps/:appId/agents/:id/tools` - Get agent's allowed tools (MCP format)

**End User Management:**
- [x] `POST /apps/:appId/users` - Register/upsert end user
- [x] `GET /apps/:appId/users/:externalId` - Get user by external ID
- [x] `GET /apps/:appId/users` - List users for app
- [x] `DELETE /apps/:appId/users/:externalId` - Delete user and credentials

**OAuth Flow:**
- [x] `GET /oauth/github/authorize` - Start GitHub OAuth (with state parameter)
- [x] `GET /oauth/github/callback` - GitHub callback, stores credentials

**Execution:**
- [x] `POST /execute` - Main capability execution endpoint
- [x] `GET /mcp/tools` - Global MCP tool discovery
- [x] `GET /health` - Health check endpoint

---

## 🚧 In Progress

### Authentication (Planned for v0.2.0)
- [ ] Clerk integration for builder authentication
- [ ] Hybrid auth support (Clerk session + API keys)
- [ ] Auto-create Builder record on first Clerk login
- [ ] Clerk webhook handler (`user.created` → Builder sync)
- [ ] Protect builder/app/agent routes with Clerk auth

### BYOK OAuth (Planned for v0.2.0)
- [ ] OAuthApp model (per-builder custom OAuth apps)
- [ ] Optional client ID/secret override in OAuth flow
- [ ] Fallback to Lahdar's shared OAuth app when not configured
- [ ] API endpoints for managing custom OAuth apps
- [ ] Secure storage for OAuth credentials

---

## 📋 Planned (v0.2.0+)

### Rate Limiting & Tiers
- [ ] Builder tier model (free, pro, enterprise)
- [ ] Per-tier rate limiting (executions per hour/day)
- [ ] Execution quota tracking and enforcement
- [ ] Usage analytics per app/agent
- [ ] Webhook notifications for quota warnings

### Multi-language SDK Support
- [ ] Python SDK generator
- [ ] Rust SDK generator
- [ ] Go SDK generator
- [ ] Cross-language template system

### Additional Integrations
- [ ] Slack (messaging, channels, users)
- [ ] Linear (issues, projects, teams)
- [ ] Notion (pages, databases)
- [ ] Google Calendar (events, calendars)
- [ ] Policy: Implement all available SDK actions per integration

### Monitoring & Observability
- [ ] Execution metrics dashboard
- [ ] Error rate tracking and alerting
- [ ] Webhook for execution events
- [ ] Audit logs for builder/app/agent changes
- [ ] Performance monitoring (latency, throughput)

---

## 🔮 Future Considerations

### Security & Reliability
- OAuth token refresh automation
- Credential encryption at rest (KMS integration)
- Execution retries with exponential backoff
- Circuit breakers for external services
- Request signing and verification

### Scalability & Operations
- Multi-region deployment
- Self-hosted option
- Horizontal scaling (stateless API design)
- Database read replicas
- Caching layer (Redis)

### Developer Experience
- Capability versioning (v1, v2)
- Webhook support for async execution
- Execution debugging tools
- SDK code generation CLI
- OpenAPI/Swagger documentation

### Advanced Features
- Capability composition (chaining)
- Conditional execution flows
- Execution scheduling (cron-like)
- Custom capability plugins
- Multi-step workflows (conditionally)

---

## Notes

- **MVP Scope Deviation:** Original spec called for 3 GitHub capabilities (createIssue, commentIssue, listIssues). Current implementation includes 26 capabilities across all GitHub domains to provide comprehensive integration coverage.

- **Capability Policy:** For each integration, we implement all available actions in the official SDK to avoid feature fragmentation and ensure comprehensive AI agent capabilities.

- **Auth Strategy:** Current implementation uses API keys for execution auth. Clerk integration will add builder authentication while maintaining API key support for machine-to-machine execution.
