/**
 * Generate JSON Schema files from Zod schemas.
 *
 * This script exports all capability schemas as JSON Schema for use by
 * non-TypeScript SDKs (Python, Rust, etc.) during code generation.
 *
 * Usage: bun scripts/generate-schemas.ts
 */

import { toJSONSchema } from "zod";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { CAPABILITY_REGISTRY } from "../src/shared/capabilities";
import { ExecuteRequestSchema } from "../src/shared/api";

const OUTPUT_DIR = join(import.meta.dir, "../src/shared/generated");

interface CapabilitySchema {
  name: string;
  description: string;
  inputSchema: object;
  outputSchema: object;
  oauthScopes: string[];
  riskLevel: "read" | "write";
}

interface GeneratedSchemas {
  version: string;
  generatedAt: string;
  capabilities: CapabilitySchema[];
}

async function generateSchemas() {
  console.log("Generating JSON Schemas...\n");

  // Ensure output directory exists
  await mkdir(OUTPUT_DIR, { recursive: true });

  // Generate capability schemas
  const capabilities: CapabilitySchema[] = Object.values(CAPABILITY_REGISTRY).map(
    (cap) => ({
      name: cap.name,
      description: cap.description,
      inputSchema: toJSONSchema(cap.inputSchema),
      outputSchema: toJSONSchema(cap.outputSchema),
      oauthScopes: cap.oauthScopes,
      riskLevel: cap.riskLevel,
    })
  );

  const output: GeneratedSchemas = {
    version: "1.0.0",
    generatedAt: new Date().toISOString(),
    capabilities,
  };

  // Write capabilities schema
  const capabilitiesPath = join(OUTPUT_DIR, "capabilities.json");
  await writeFile(capabilitiesPath, JSON.stringify(output, null, 2));
  console.log(`✓ Generated ${capabilitiesPath}`);
  console.log(`  - ${capabilities.length} capabilities exported`);

  // Write API schemas (execute request)
  const apiSchemas = {
    version: "1.0.0",
    generatedAt: new Date().toISOString(),
    executeRequest: toJSONSchema(ExecuteRequestSchema),
  };

  const apiPath = join(OUTPUT_DIR, "api.json");
  await writeFile(apiPath, JSON.stringify(apiSchemas, null, 2));
  console.log(`✓ Generated ${apiPath}`);

  console.log("\nDone!");
}

generateSchemas().catch((error) => {
  console.error("Failed to generate schemas:", error);
  process.exit(1);
});
