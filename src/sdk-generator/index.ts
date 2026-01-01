#!/usr/bin/env bun
/**
 * SDK Generator CLI
 *
 * Generates ready-to-publish SDK packages for multiple languages.
 *
 * Usage:
 *   bun src/sdk-generator --lang=typescript
 *   bun src/sdk-generator --all
 */

import { parseArgs } from "util";
import { generateTypeScriptSDK } from "./typescript";

const SUPPORTED_LANGUAGES = ["typescript"] as const;
type Language = (typeof SUPPORTED_LANGUAGES)[number];

async function main() {
  const { values } = parseArgs({
    args: Bun.argv.slice(2),
    options: {
      lang: { type: "string", short: "l" },
      all: { type: "boolean", short: "a" },
      help: { type: "boolean", short: "h" },
    },
  });

  if (values.help) {
    console.log(`
SDK Generator - Generate ready-to-publish SDK packages

Usage:
  bun src/sdk-generator --lang=typescript   Generate TypeScript SDK
  bun src/sdk-generator --all               Generate all SDKs
  bun src/sdk-generator --help              Show this help

Supported languages: ${SUPPORTED_LANGUAGES.join(", ")}
`);
    process.exit(0);
  }

  const languages: Language[] = values.all
    ? [...SUPPORTED_LANGUAGES]
    : values.lang
      ? [values.lang as Language]
      : [];

  if (languages.length === 0) {
    console.error("Error: Specify --lang=<language> or --all");
    process.exit(1);
  }

  for (const lang of languages) {
    if (!SUPPORTED_LANGUAGES.includes(lang)) {
      console.error(`Error: Unsupported language '${lang}'`);
      console.error(`Supported: ${SUPPORTED_LANGUAGES.join(", ")}`);
      process.exit(1);
    }
  }

  console.log("SDK Generator\n");

  for (const lang of languages) {
    console.log(`Generating ${lang} SDK...`);

    switch (lang) {
      case "typescript":
        await generateTypeScriptSDK();
        break;
    }

    console.log(`✓ ${lang} SDK generated\n`);
  }

  console.log("Done!");
}

main().catch((error) => {
  console.error("Error:", error);
  process.exit(1);
});
