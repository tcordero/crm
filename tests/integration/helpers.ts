import type { DomainError } from "@/domain/errors";
import { prisma } from "@/lib/prisma";
import type { ServiceResult } from "@/services/shared";

export async function cleanDatabase(): Promise<void> {
  await prisma.contact.deleteMany();
  await prisma.company.deleteMany();
}

export function expectFieldError(
  result: ServiceResult<unknown>,
  field: DomainError["field"],
  code: DomainError["code"],
): void {
  if (result.ok) {
    throw new Error(`Se esperaba el error ${code} y la operación fue exitosa`);
  }
  const match = result.errors.find(
    (error) => error.field === field && error.code === code,
  );
  if (!match) {
    throw new Error(
      `Se esperaba ${field}:${code}; errores recibidos: ${JSON.stringify(result.errors)}`,
    );
  }
}

export function errorCodes(result: ServiceResult<unknown>): string[] {
  if (result.ok) {
    throw new Error("Se esperaban errores y la operación fue exitosa");
  }
  return result.errors.map((error) => error.code).sort();
}
