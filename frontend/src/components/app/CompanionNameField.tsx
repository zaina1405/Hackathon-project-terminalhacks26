import { useEffect, useId, useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLook } from "@/lib/duck";
import { applyCompanionName, normalizeCompanionName } from "@/lib/companion-name";

export function CompanionNameField() {
  const { name } = useLook();
  const id = useId();
  const [draft, setDraft] = useState(name);
  const [applied, setApplied] = useState(false);
  useEffect(() => { setDraft(name); }, [name]);
  const clean = normalizeCompanionName(draft);
  return (
    <form onSubmit={(event) => {
      event.preventDefault();
      if (applyCompanionName(draft)) { setDraft(clean); setApplied(true); }
    }}>
      <label className="block text-sm font-medium" htmlFor={id}>Companion name</label>
      <div className="mt-1.5 flex flex-wrap gap-2">
        <input id={id} value={draft} maxLength={16} required onChange={(event) => { setDraft(event.target.value); setApplied(false); }}
          className="min-w-0 flex-1 rounded-xl border border-input bg-background px-3 py-2 outline-hidden focus:ring-3 focus:ring-ring/40" />
        <Button type="submit" disabled={!clean || clean === name}><Check /> Apply</Button>
      </div>
      {applied && <p role="status" className="mt-2 text-xs text-covered">Name applied</p>}
    </form>
  );
}