/**
 * SDK Generator Utilities
 *
 * Shared utilities for template loading and JSON Schema conversion
 */

import { readFile } from "node:fs/promises";
import { join, dirname } from "node:path";

const GENERATOR_DIR = dirname(import.meta.path);
const TEMPLATES_DIR = join(GENERATOR_DIR, "templates");

/**
 * Load a template file for a specific language
 */
export async function loadTemplate(lang: string, name: string): Promise<string> {
  const templatePath = join(TEMPLATES_DIR, lang, `${name}.tmpl`);
  return readFile(templatePath, "utf-8");
}

/**
 * Fill template placeholders with data
 * Supports {{KEY}} syntax
 */
export function fillTemplate(template: string, data: Record<string, string>): string {
  let result = template;
  for (const [key, value] of Object.entries(data)) {
    result = result.replaceAll(`{{${key}}}`, value);
  }
  return result;
}

/**
 * Convert JSON Schema to TypeScript interface
 */
export function jsonSchemaToTS(schema: unknown, typeName: string): string {
  const s = schema as Record<string, unknown>;

  if (!s || s.type !== "object") {
    return `export type ${typeName} = unknown;`;
  }

  const properties = (s.properties || {}) as Record<string, unknown>;
  const required = new Set((s.required || []) as string[]);

  const fields = Object.entries(properties)
    .map(([key, prop]) => {
      const optional = required.has(key) ? "" : "?";
      const type = jsonSchemaTypeToTS(prop as Record<string, unknown>);
      return `  ${key}${optional}: ${type};`;
    })
    .join("\n");

  return `export interface ${typeName} {\n${fields}\n}`;
}

/**
 * Convert JSON Schema type to TypeScript type
 */
export function jsonSchemaTypeToTS(schema: Record<string, unknown> | null | undefined): string {
  if (!schema) return "unknown";

  if (schema.enum) {
    return (schema.enum as unknown[]).map((v) => JSON.stringify(v)).join(" | ");
  }

  switch (schema.type) {
    case "string":
      return "string";
    case "number":
    case "integer":
      return "number";
    case "boolean":
      return "boolean";
    case "null":
      return "null";
    case "array": {
      const items = schema.items as Record<string, unknown> | undefined;
      const itemType = items ? jsonSchemaTypeToTS(items) : "unknown";
      return `${itemType}[]`;
    }
    case "object": {
      const props = schema.properties as Record<string, unknown> | undefined;
      if (props) {
        const fields = Object.entries(props)
          .map(([k, v]) => `${k}: ${jsonSchemaTypeToTS(v as Record<string, unknown>)}`)
          .join("; ");
        return `{ ${fields} }`;
      }
      return "Record<string, unknown>";
    }
    default:
      if (Array.isArray(schema.type)) {
        return (schema.type as string[])
          .map((t) => jsonSchemaTypeToTS({ type: t }))
          .join(" | ");
      }
      return "unknown";
  }
}

/**
 * Convert capability name to method name (github.createIssue -> createIssue)
 */
export function toMethodName(capabilityName: string): string {
  return capabilityName.split(".").slice(1).join("_");
}

/**
 * Convert capability name to PascalCase (github.createIssue -> CreateIssue)
 */
export function toPascalCase(capabilityName: string): string {
  const methodName = toMethodName(capabilityName);
  return methodName.charAt(0).toUpperCase() + methodName.slice(1);
}

/**
 * Convert integration name to class name (github -> GithubIntegration)
 */
export function toClassName(integration: string): string {
  return integration.charAt(0).toUpperCase() + integration.slice(1) + "Integration";
}

/**
 * Convert integration name to title (github -> Github)
 */
export function toTitle(integration: string): string {
  return integration.charAt(0).toUpperCase() + integration.slice(1);
}

/**
 * Get the version from the root package.json
 */
export async function getRootVersion(): Promise<string> {
  const rootPackagePath = join(GENERATOR_DIR, "..", "..", "package.json");
  const content = await readFile(rootPackagePath, "utf-8");
  const pkg = JSON.parse(content) as { version: string };
  return pkg.version;
}
