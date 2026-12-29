import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { hasMessage } from "@/i18n";

function collectTsxFiles(directory: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(directory)) {
    const fullPath = path.join(directory, entry);
    if (statSync(fullPath).isDirectory()) {
      files.push(...collectTsxFiles(fullPath));
    } else if (fullPath.endsWith(".tsx")) {
      files.push(fullPath);
    }
  }
  return files;
}

describe("catálogo i18n usado por la interfaz", () => {
  it("CA-01/CA-06: todas las claves literales usadas con t() y tPlural() existen en el catálogo es", () => {
    const projectRoot = process.cwd();
    const files = [
      ...collectTsxFiles(path.join(projectRoot, "src", "app")),
      ...collectTsxFiles(path.join(projectRoot, "src", "components")),
    ];

    const missing: string[] = [];
    const pattern = /\b(t|tPlural)\(\s*"es"\s*,\s*"([^"]+)"/g;

    for (const file of files) {
      const content = readFileSync(file, "utf8");
      for (const match of content.matchAll(pattern)) {
        const [, helper, key] = match;
        const resolvedKey = helper === "tPlural" ? `${key}.other` : key;
        if (!hasMessage("es", resolvedKey)) {
          missing.push(`${path.relative(projectRoot, file)} → ${resolvedKey}`);
        }
      }
    }

    expect(files.length).toBeGreaterThan(0);
    expect(missing).toEqual([]);
  });
});
