/**
 * TypeScript SDK Generator
 *
 * Generates a ready-to-publish npm package from capabilities.json using templates
 */

import { mkdir, writeFile, cp } from "node:fs/promises";
import { join, dirname } from "node:path";
import {
  loadTemplate,
  fillTemplate,
  jsonSchemaToTS,
  toMethodName,
  toPascalCase,
  toClassName,
  toTitle,
  getRootVersion,
} from "./utils";

const GENERATOR_DIR = dirname(import.meta.path);
const OUTPUT_DIR = join(GENERATOR_DIR, "generated", "typescript");
const CAPABILITIES_PATH = join(GENERATOR_DIR, "..", "shared", "generated", "capabilities.json");

interface CapabilitySchema {
  name: string;
  description: string;
  inputSchema: object;
  outputSchema: object;
  oauthScopes: string[];
  riskLevel: "read" | "write";
}

interface CapabilitiesFile {
  version: string;
  generatedAt: string;
  capabilities: CapabilitySchema[];
}

/**
 * Load capabilities from generated JSON
 */
async function loadCapabilities(): Promise<CapabilitiesFile> {
  const file = Bun.file(CAPABILITIES_PATH);
  if (!(await file.exists())) {
    throw new Error(
      `Capabilities file not found: ${CAPABILITIES_PATH}\nRun 'bun run generate:schemas' first.`
    );
  }
  return file.json();
}

/**
 * Group capabilities by integration (e.g., github.createIssue -> github)
 */
function groupByIntegration(
  capabilities: CapabilitySchema[]
): Map<string, CapabilitySchema[]> {
  const groups = new Map<string, CapabilitySchema[]>();

  for (const cap of capabilities) {
    const [integration] = cap.name.split(".");
    const existing = groups.get(integration) || [];
    existing.push(cap);
    groups.set(integration, existing);
  }

  return groups;
}

/**
 * Generate methods for an integration from capabilities
 */
function generateMethods(capabilities: CapabilitySchema[]): string {
  return capabilities
    .map((cap) => {
      const methodName = toMethodName(cap.name);
      const pascalName = toPascalCase(cap.name);
      const inputType = `${pascalName}Input`;
      const outputType = `${pascalName}Output`;

      return `  /**
   * ${cap.description}
   */
  async ${methodName}(endUserId: string, input: ${inputType}): Promise<${outputType}> {
    return this.execute<${inputType}, ${outputType}>("${cap.name}", endUserId, input);
  }`;
    })
    .join("\n\n");
}

/**
 * Generate type definitions for an integration
 */
function generateTypeDefinitions(capabilities: CapabilitySchema[]): string {
  const types: string[] = [];

  for (const cap of capabilities) {
    const pascalName = toPascalCase(cap.name);
    types.push(jsonSchemaToTS(cap.inputSchema, `${pascalName}Input`));
    types.push(jsonSchemaToTS(cap.outputSchema, `${pascalName}Output`));
  }

  return types.join("\n\n");
}

/**
 * Main generator function
 */
export async function generateTypeScriptSDK(): Promise<void> {
  // Load capabilities
  const capabilitiesFile = await loadCapabilities();
  const { capabilities } = capabilitiesFile;

  console.log(`  Found ${capabilities.length} capabilities`);

  // Group by integration
  const integrationGroups = groupByIntegration(capabilities);
  const integrations = Array.from(integrationGroups.keys());

  console.log(`  Integrations: ${integrations.join(", ")}`);

  // Get version from root package.json
  const version = await getRootVersion();
  console.log(`  Version: ${version}`);

  // Load templates
  const [
    typesTemplate,
    errorsTemplate,
    clientTemplate,
    indexTemplate,
    integrationTemplate,
    packageJsonTemplate,
  ] = await Promise.all([
    loadTemplate("typescript", "types.ts"),
    loadTemplate("typescript", "errors.ts"),
    loadTemplate("typescript", "client.ts"),
    loadTemplate("typescript", "index.ts"),
    loadTemplate("typescript", "integration.ts"),
    loadTemplate("typescript", "package.json"),
  ]);

  // Create output directory
  await mkdir(OUTPUT_DIR, { recursive: true });

  // Generate client.ts with integration placeholders filled
  const integrationImports = integrations
    .map((i) => `import { ${toClassName(i)} } from "./${i}";`)
    .join("\n");

  const integrationProperties = integrations
    .map((i) => `  readonly ${i}: ${toClassName(i)};`)
    .join("\n");

  const integrationAssignments = integrations
    .map((i) => `    this.${i} = new ${toClassName(i)}(config);`)
    .join("\n");

  const clientContent = fillTemplate(clientTemplate, {
    INTEGRATION_IMPORTS: integrationImports,
    INTEGRATION_PROPERTIES: integrationProperties,
    INTEGRATION_ASSIGNMENTS: integrationAssignments,
  });

  // Generate index.ts with exports
  const integrationExports = integrations
    .map((i) => `export * from "./${i}";`)
    .join("\n");

  const indexContent = fillTemplate(indexTemplate, {
    INTEGRATION_EXPORTS: integrationExports,
  });

  // Generate package.json with version
  const packageJsonContent = fillTemplate(packageJsonTemplate, {
    VERSION: version,
  });

  // Collect all files to write
  const files: Array<{ name: string; content: string }> = [
    { name: "types.ts", content: typesTemplate },
    { name: "errors.ts", content: errorsTemplate },
    { name: "client.ts", content: clientContent },
    { name: "index.ts", content: indexContent },
    { name: "package.json", content: packageJsonContent },
  ];

  // Generate integration files
  for (const [integration, caps] of integrationGroups) {
    const typeDefinitions = generateTypeDefinitions(caps);
    const methods = generateMethods(caps);

    const content = fillTemplate(integrationTemplate, {
      INTEGRATION_TITLE: toTitle(integration),
      INTEGRATION_CLASS: toClassName(integration),
      TYPE_DEFINITIONS: typeDefinitions,
      METHODS: methods,
    });

    files.push({ name: `${integration}.ts`, content });
  }

  // Write TypeScript files
  for (const file of files) {
    const filePath = join(OUTPUT_DIR, file.name);
    await writeFile(filePath, file.content);
    console.log(`  Created ${file.name}`);
  }

  // Copy capabilities.json
  await cp(CAPABILITIES_PATH, join(OUTPUT_DIR, "capabilities.json"));
  console.log("  Copied capabilities.json");

  // Compile TypeScript using Bun
  console.log("  Compiling TypeScript...");

  // Build each TS file to JS
  for (const file of files) {
    if (file.name.endsWith(".ts")) {
      const inputPath = join(OUTPUT_DIR, file.name);

      const result = await Bun.build({
        entrypoints: [inputPath],
        outdir: OUTPUT_DIR,
        target: "node",
        format: "esm",
        external: ["ajv"],
      });

      if (!result.success) {
        console.error(`  Failed to compile ${file.name}:`);
        for (const log of result.logs) {
          console.error(`    ${log}`);
        }
        throw new Error(`Failed to compile ${file.name}`);
      }
    }
  }

  // Generate .d.ts declarations
  const tsconfigContent = {
    compilerOptions: {
      target: "ES2022",
      module: "ESNext",
      moduleResolution: "bundler",
      declaration: true,
      emitDeclarationOnly: true,
      strict: true,
      esModuleInterop: true,
      skipLibCheck: true,
      outDir: ".",
      rootDir: ".",
      resolveJsonModule: true,
    },
    files: files.filter((f) => f.name.endsWith(".ts")).map((f) => f.name),
  };

  await writeFile(
    join(OUTPUT_DIR, "tsconfig.json"),
    JSON.stringify(tsconfigContent, null, 2)
  );

  // Run tsc for declarations only
  const proc = Bun.spawn(["bunx", "tsc", "-p", "tsconfig.json"], {
    cwd: OUTPUT_DIR,
    stdout: "pipe",
    stderr: "pipe",
  });

  const exitCode = await proc.exited;
  if (exitCode !== 0) {
    const stderr = await new Response(proc.stderr).text();
    console.warn("  Warning: Could not generate .d.ts files:");
    console.warn("  " + stderr.split("\n").slice(0, 5).join("\n  "));
  }

  // Clean up .ts files and tsconfig (keep .js and .d.ts)
  for (const file of files) {
    if (file.name.endsWith(".ts")) {
      await Bun.spawn(["rm", "-f", join(OUTPUT_DIR, file.name)]).exited;
    }
  }
  await Bun.spawn(["rm", "-f", join(OUTPUT_DIR, "tsconfig.json")]).exited;

  console.log("  Compilation complete");
}
