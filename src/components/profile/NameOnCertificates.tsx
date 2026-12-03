"use client";

import { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { ApiError, certificatesApi } from "@/lib/api";
import { useToast } from "@/components/ui/Toast";

/**
 * How the person's name is written in Hindi on their Hindi certificates. Certificates never spell a name by themselves:
 * left empty, they show the name as it is.
 */
export default function NameOnCertificates() {
  const toast = useToast();
  const [hindiName, setHindiName] = useState("");
  const [savedName, setSavedName] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    certificatesApi
      .names()
      .then((names) => {
        if (cancelled) return;
        setHindiName(names.names.hi ?? "");
        setSavedName(names.names.hi ?? "");
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  async function save() {
    setSaving(true);
    try {
      const result = await certificatesApi.saveNames({ hi: hindiName.trim() });
      setSavedName(result.names.hi ?? "");
      setHindiName(result.names.hi ?? "");
      toast.show({ tone: "success", message: "Saved. Your Hindi certificates use this spelling." });
    } catch (err) {
      toast.show({ tone: "error", message: err instanceof ApiError ? err.message : "Could not save. Please try again." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-[#d4af37]/30 bg-[#fff8ec] p-4">
      <label htmlFor="hindi-name" className="text-sm font-bold text-[#3e1815]">
        {"Your name in Hindi, for Hindi certificates"}
      </label>
      <p className="text-xs text-[#6b4f4f]">{"Write it exactly as it should appear. Leave it empty and your certificates show your name as it is."}</p>
      <div className="flex flex-wrap gap-2">
        <input
          id="hindi-name"
          value={hindiName}
          onChange={(e) => setHindiName(e.target.value.slice(0, 150))}
          lang="hi"
          translate="no"
          placeholder="उदाहरण: श्याम सुंदर शर्मा"
          className="notranslate min-w-0 flex-1 rounded-lg border border-[#e0b94f]/60 bg-white px-3 py-2 text-sm text-[#3e1815] focus:border-primary focus:outline-none"
        />
        <button type="button" onClick={save} disabled={saving || hindiName.trim() === savedName} className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Save className="h-4 w-4" aria-hidden />}
          {"Save"}
        </button>
      </div>
    </div>
  );
}
