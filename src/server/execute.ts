import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { getCapability } from "../shared/capabilities";

/**
 * Request schema for /execute endpoint.
 */
const ExecuteRequestSchema = z.object({
  builderId: z.string().min(1, "builderId is required"),
  endUserId: z.string().min(1, "endUserId is required"),
  agentId: z.string().min(1, "agentId is required"),
  capability: z.string().min(1, "capability is required"),
  input: z.record(z.string(), z.unknown()),
});

type ExecuteRequest = z.infer<typeof ExecuteRequestSchema>;

/**
 * Response schema for successful execution.
 */
interface ExecuteResponse {
  success: true;
  executionId: string;
  capability: string;
  result: unknown;
  executedAt: string;
}

/**
 * Error response schema.
 */
interface ExecuteErrorResponse {
  success: false;
  error: string;
  details?: unknown;
}

/**
 * Fastify plugin that registers the /execute endpoint.
 */
export async function executeRoute(server: FastifyInstance) {
  server.post<{ Body: ExecuteRequest }>(
    "/execute",
    async (request, reply): Promise<ExecuteResponse | ExecuteErrorResponse> => {
      // 1. Validate request shape
      const parseResult = ExecuteRequestSchema.safeParse(request.body);

      if (!parseResult.success) {
        reply.status(400);
        return {
          success: false,
          error: "Invalid request body",
          details: parseResult.error.flatten(),
        };
      }

      const { builderId, endUserId, agentId, capability, input } =
        parseResult.data;

      // 2. Verify capability exists
      const capabilityDef = getCapability(capability);

      if (!capabilityDef) {
        reply.status(404);
        return {
          success: false,
          error: `Capability '${capability}' not found`,
        };
      }

      // 3. Validate input against capability's input schema
      const inputParseResult = capabilityDef.inputSchema.safeParse(input);

      if (!inputParseResult.success) {
        reply.status(400);
        return {
          success: false,
          error: "Invalid input for capability",
          details: inputParseResult.error.flatten(),
        };
      }

      // 4. Generate execution metadata
      const executionId = crypto.randomUUID();
      const executedAt = new Date().toISOString();

      // 5. Log fake execution record
      server.log.info({
        event: "execution",
        executionId,
        builderId,
        endUserId,
        agentId,
        capability,
        input: inputParseResult.data,
        executedAt,
        status: "stubbed",
      });

      // 6. Return stubbed success response
      return {
        success: true,
        executionId,
        capability,
        result: null, // Stubbed - no actual execution
        executedAt,
      };
    }
  );
}
