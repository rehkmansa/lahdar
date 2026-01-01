import Fastify from "fastify";
import { executeRoute } from "./execute";
import { getMcpTools } from "./mcp/tools";

const server = Fastify({ logger: true });

// Register routes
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
