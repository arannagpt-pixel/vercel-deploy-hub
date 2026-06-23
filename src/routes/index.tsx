import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { getState, setState } from "@/lib/demo-store";
import logoAsset from "@/assets/nmvip-logo.jpg.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "@NMVIPSTORE" },
      { name: "description", content: "@NMVIPSTORE reseller panel — gaming keys, orders, profit." },
      { property: "og:title", content: "@NMVIPSTORE" },
      { property: "og:description", content: "@NMVIPSTORE reseller panel." },
      { property: "og:type", content: "website" },
    ],
  }),
  component: ResellerLogin,
});

function ResellerLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("demo@nm.com");
  const [password, setPassword] = useState("demo");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    setError(null);
    setTimeout(() => {
      const r = getState().resellers.find((x) => x.email === email && x.password === password);
      if (!r) {
        setError("Invalid credentials. Try demo@nm.com / demo");
        setPending(false);
        return;
      }
      setState((s) => ({ ...s, session: { kind: "reseller", id: r.id } }));
      navigate({ to: "/reseller" });
    }, 350);
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-10 relative overflow-hidden"
      style={{ background: "#080c12" }}
    >
      <div
        className="absolute pointer-events-none"
        style={{
          inset: 0,
          background:
            "radial-gradient(ellipse 70% 55% at 50% 45%, rgba(0,212,170,0.08) 0%, transparent 70%)",
        }}
      />
      <div className="w-full max-w-sm relative">
        <div className="flex flex-col items-center mb-6">
          <span
            className="inline-flex items-center justify-center h-16 w-16 rounded-2xl overflow-hidden mb-4"
            style={{
              background: "#0d0d0d",
              boxShadow: "0 0 24px rgba(0,212,170,0.55)",
              border: "1px solid rgba(0,212,170,0.35)",
            }}
          >
            <img src={logoAsset.url} alt="@NMVIPSTORE" className="w-full h-full object-cover" />
          </span>
          <h1 className="text-2xl font-black tracking-widest uppercase text-white">
            @<span style={{ color: "#00d4aa" }}>NMVIPSTORE</span>
          </h1>
          <p className="text-xs font-black tracking-[0.3em] uppercase mt-1" style={{ color: "#00d4aa" }}>
            RESELLER LOGIN
          </p>
        </div>

        <div
          className="rounded-2xl p-6"
          style={{
            background: "rgba(17,24,39,0.85)",
            border: "1px solid rgba(0,212,170,0.15)",
            boxShadow: "0 8px 32px rgba(0,0,0,0.6)",
          }}
        >
          <form onSubmit={submit} className="space-y-4">
            <Field label="Email" type="email" value={email} onChange={setEmail} />
            <Field label="Password" type="password" value={password} onChange={setPassword} accent="muted" />

            {error && (
              <div className="text-xs font-semibold p-2 rounded-lg" style={{ background: "rgba(239,68,68,0.1)", color: "#fca5a5" }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={pending}
              className="w-full h-12 rounded-xl font-black text-sm uppercase tracking-widest flex items-center justify-center gap-2 transition-all"
              style={{
                background: pending ? "rgba(0,212,170,0.45)" : "linear-gradient(135deg, #00d4aa 0%, #00b894 100%)",
                color: "#0d0d0d",
                boxShadow: pending ? "none" : "0 4px 18px rgba(0,212,170,0.35)",
                cursor: pending ? "not-allowed" : "pointer",
              }}
            >
              {pending && <Loader2 className="w-4 h-4 animate-spin" />}
              LOG IN
            </button>
          </form>
        </div>

      </div>
    </div>
  );
}

function Field({
  label, type, value, onChange, accent = "gold",
}: { label: string; type: string; value: string; onChange: (v: string) => void; accent?: "gold" | "muted" }) {
  return (
    <div>
      <label className="block text-xs font-semibold mb-1.5" style={{ color: accent === "gold" ? "#00d4aa" : "#a0aec0" }}>
        {label} *
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        className="w-full h-11 px-4 rounded-xl text-sm outline-none transition-all"
        style={{
          background: "#0d1117",
          border: `1.5px solid ${accent === "gold" ? "rgba(0,212,170,0.3)" : "rgba(255,255,255,0.1)"}`,
          color: "#e2e8f0",
          caretColor: "#00d4aa",
        }}
      />
    </div>
  );
}
