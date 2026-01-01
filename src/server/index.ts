import Fastify from "fastify";
import { executeRoute } from "./execute";
import { getMcpTools } from "./mcp/tools";
import { authMiddleware } from "./middleware/auth";
import { builderRoutes } from "./routes/builders";
import { appRoutes } from "./routes/apps";
import { agentRoutes } from "./routes/agents";
import { userRoutes } from "./routes/users";
import { oauthRoutes } from "./routes/oauth";

const server = Fastify({ logger: true });

// Register middleware
server.register(authMiddleware);

// Register routes
server.register(builderRoutes);
server.register(appRoutes);
server.register(agentRoutes);
server.register(userRoutes);
server.register(oauthRoutes);
server.register(executeRoute);

server.get("/health", async () => {
  return { ok: true };
});

server.get("/mcp/tools", async () => {
  return getMcpTools();
});

const port = Number(process.env.PORT) || 3000;

server.listen({ port, host: "0.0.0.0" }, (err) => {
  if (err) {
    server.log.error(err);
    process.exit(1);
  }
});
