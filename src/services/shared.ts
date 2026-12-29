import type { DomainError } from "@/domain/errors";

export type ServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; errors: DomainError[] };

export function prismaErrorCode(error: unknown): string | undefined {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as { code: unknown }).code === "string"
  ) {
    return (error as { code: string }).code;
  }
  return undefined;
}

export function prismaUniqueTarget(error: unknown): string {
  if (typeof error !== "object" || error === null || !("meta" in error)) {
    return "";
  }
  const meta = (error as { meta?: unknown }).meta;
  if (typeof meta !== "object" || meta === null || !("target" in meta)) {
    return "";
  }
  const target = (meta as { target?: unknown }).target;
  if (Array.isArray(target)) {
    return target.map(String).join(",");
  }
  return typeof target === "string" ? target : "";
}
