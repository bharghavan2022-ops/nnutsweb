import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";

/** Consistent JSON error envelope for every API route. */
export type ApiError = {
  ok: false;
  error: { code: string; message: string; fields?: Record<string, string[]> };
};

export function fail(status: number, code: string, message: string, extra: { fields?: Record<string, string[]>; headers?: HeadersInit } = {}) {
  return NextResponse.json<ApiError>(
    { ok: false, error: { code, message, ...(extra.fields ? { fields: extra.fields } : {}) } },
    { status, headers: { "Cache-Control": "no-store", ...extra.headers } },
  );
}

export function ok<T extends object>(body: T, status = 200) {
  return NextResponse.json({ ok: true as const, ...body }, { status, headers: { "Cache-Control": "no-store" } });
}

export function validationError(err: z.ZodError) {
  const { fieldErrors, formErrors } = z.flattenError(err);
  const fields = Object.fromEntries(
    Object.entries(fieldErrors).filter((e): e is [string, string[]] => Array.isArray(e[1]) && e[1].length > 0),
  );
  return fail(422, "validation_failed", formErrors[0] ?? "Please check the highlighted fields.", { fields });
}
