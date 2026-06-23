import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ADMIN_EMAIL, ADMIN_PASSWORD, setState } from "@/lib/demo-store";
import { Loader2 } from "lucide-react";
import logoAsset from "@/assets/nmvip-logo.jpg.asset.json";

export const Route = createFileRoute("/admin-login")({
  head: () => ({ meta: [{ title: "Admin Login — @NMVIPSTORE" }] }),
  component: AdminLogin,
});

function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState(ADMIN_EMAIL);
  const [password, setPassword] = useState(ADMIN_PASSWORD);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    setError(null);
    setTimeout(() => {
      if (email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
        setError("Invalid admin credentials.");
        setPending(false);
        return;
      }
      setState((s) => ({ ...s, session: { kind: "admin", id: 0 } }));
      navigate({ to: "/admin" });
    }, 300);
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-10 relative overflow-hidden"
      style={{ background: "#050505" }}
    >
      {/* ambient glow orbs */}
      <div className="absolute pointer-events-none" style={{ inset: 0, overflow: "hidden" }}>
        <div className="absolute -top-20 -right-20 w-72 h-72 bg-[#00d4aa]/10 rounded-full" style={{ filter: "blur(100px)" }} />
        <div className="absolute -bottom-20 -left-20 w-72 h-72 bg-[#00d4aa]/5 rounded-full" style={{ filter: "blur(100px)" }} />
      </div>
      <div className="w-full max-w-sm relative z-10">
        <div className="flex flex-col items-center mb-6">
          <span
            className="inline-flex items-center justify-center h-16 w-16 rounded-2xl overflow-hidden mb-4"
            style={{
              background: "#0d0d0d",
              border: "1px solid rgba(0,212,170,0.35)",
              boxShadow: "0 0 30px rgba(0,212,170,0.25)",
            }}
          >
            <img src={logoAsset.url} alt="@NMVIPSTORE" className="w-full h-full object-cover" />
          </span>
          <h1 className="text-2xl font-black tracking-widest uppercase text-white">
            ADMIN <span style={{ color: "#00d4aa" }}>PANEL</span>
          </h1>
        </div>

        <div
          className="rounded-3xl p-6"
          style={{
            background: "rgba(255,255,255,0.04)",
            border: "1px solid rgba(255,255,255,0.08)",
            backdropFilter: "blur(24px) saturate(140%)",
            boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
          }}
        >
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: "#00d4aa" }}>Admin Email *</label>
              <input
                type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
                className="w-full h-11 px-4 rounded-xl text-sm outline-none transition-colors"
                style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", color: "#e2e8f0" }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: "#a0aec0" }}>Password *</label>
              <input
                type="password" value={password} onChange={(e) => setPassword(e.target.value)} required
                className="w-full h-11 px-4 rounded-xl text-sm outline-none transition-colors"
                style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", color: "#e2e8f0" }}
              />
            </div>

            {error && (
              <div className="text-xs font-semibold p-2 rounded-lg" style={{ background: "rgba(239,68,68,0.08)", color: "#fca5a5", border: "1px solid rgba(239,68,68,0.15)" }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={pending}
              className="w-full h-12 rounded-xl font-black text-sm uppercase tracking-widest flex items-center justify-center gap-2"
              style={{
                background: pending ? "rgba(0,212,170,0.45)" : "linear-gradient(135deg, #00d4aa 0%, #00b894 100%)",
                color: "#0d0d0d",
                boxShadow: pending ? "none" : "0 4px 18px rgba(0,212,170,0.25)",
              }}
            >
              {pending && <Loader2 className="w-4 h-4 animate-spin" />}
              SIGN IN AS ADMIN
            </button>
          </form>

        </div>
      </div>
    </div>
  );
}
