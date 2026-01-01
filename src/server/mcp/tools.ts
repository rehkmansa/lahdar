import { toJSONSchema } from "zod";
import { listCapabilities } from "../../shared/capabilities";

type MCPTool = {
  name: string;
  description: string;
  inputSchema: object;
  outputSchema: object;
};

export async function getMcpTools(): Promise<{ tools: MCPTool[] }> {
  const capabilities = listCapabilities();

  const tools: MCPTool[] = capabilities.map((cap) => ({
    name: cap.name,
    description: cap.description,
    inputSchema: toJSONSchema(cap.inputSchema),
    outputSchema: toJSONSchema(cap.outputSchema),
  }));

  return { tools };
}
