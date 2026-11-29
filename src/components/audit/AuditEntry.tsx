"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { parseInstagramProfile } from "@/lib/audit/instagram";
import { Arrow, buttonClasses } from "@/components/ui/Button";

/** Homepage paste-profile entry point — validates locally, then hands off to /9x-audit. */
export function AuditEntry() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const parsed = parseInstagramProfile(value);
        if (!parsed.ok) return setError(parsed.error);
        router.push(`/9x-audit?profile=${encodeURIComponent(parsed.handle)}#audit`);
      }}
      className="w-full"
    >
      <label htmlFor="audit-entry" className="eyebrow text-muted-dark">
        Your business Instagram
      </label>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row">
        <input
          id="audit-entry"
          type="text"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="instagram.com/yourbrand"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError(null);
          }}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "audit-entry-error" : undefined}
          className="h-14 min-w-0 rounded-full sm:flex-1 border border-line-dark bg-transparent px-6 text-lg text-paper placeholder:text-paper/35 focus:border-paper focus:outline-none"
        />
        <button type="submit" className={buttonClasses("inverse", "lg")}>
          Run the audit <Arrow />
        </button>
      </div>
      <p id="audit-entry-error" role="alert" className="mt-3 min-h-6 text-sm text-signal">
        {error}
      </p>
    </form>
  );
}
