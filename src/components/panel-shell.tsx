import { ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { setState } from "@/lib/demo-store";
import { useLang, setLang } from "@/lib/i18n";
import logoAsset from "@/assets/nmvip-logo.jpg";


export function PanelShell({
  title,
  subtitle,
  children,
  loginRedirect,
  brandLabel = "@NMVIPSTORE",
  badgeLabel = "@NMVIPSTORE",
  brandClickable = true,
  showLanguageToggle = false,

}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  loginRedirect: string;
  brandLabel?: string;
  badgeLabel?: string | null;
  brandClickable?: boolean;
  showLanguageToggle?: boolean;
}) {
  const navigate = useNavigate();
  const lang = useLang();

  const brandInner = (
    <>
      <span
        className="inline-flex items-center justify-center h-9 w-9 rounded-lg overflow-hidden"
        style={{
          background: "#000",
          boxShadow: "0 0 15px rgba(0,212,170,0.25)",
          border: "1px solid rgba(0,212,170,0.3)",
        }}
      >
        <img src={logoAsset} alt="NM VIP STORE" className="w-full h-full object-cover" />
      </span>
      <span className="text-sm font-bold tracking-tight text-white">{brandLabel}</span>
    </>
  );
  return (
    <div className="min-h-screen relative" style={{ background: "#050505", color: "#e2e8f0" }}>
      {/* ambient glow orbs */}
      <div className="absolute pointer-events-none" style={{ inset: 0, overflow: "hidden" }}>
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-[#00d4aa]/10 rounded-full" style={{ filter: "blur(140px)" }} />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-[#00d4aa]/5 rounded-full" style={{ filter: "blur(140px)" }} />
      </div>
      {/* dotted grid pattern */}
      <div
        className="absolute pointer-events-none"
        style={{
          inset: 0,
          backgroundImage:
            "radial-gradient(rgba(0,212,170,0.10) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
          maskImage:
            "radial-gradient(ellipse 80% 60% at 50% 0%, #000 30%, transparent 75%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 80% 60% at 50% 0%, #000 30%, transparent 75%)",
        }}
      />

      <header className="sticky top-0 z-40 backdrop-blur-xl" style={{ background: "rgba(5,5,5,0.75)", borderBottom: "1px solid rgba(30,41,59,0.5)" }}>
        <div className="container mx-auto max-w-6xl flex h-14 items-center justify-between px-4">
          {brandClickable ? (
            <Link to="/" className="flex items-center gap-2">{brandInner}</Link>
          ) : (
            <div className="flex items-center gap-2 select-none">{brandInner}</div>
          )}

          <div className="flex items-center gap-3">
            {badgeLabel && (
              <span
                className="inline-flex px-2.5 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase"
                style={{ background: "#0f172a", border: "1px solid #1e293b", color: "#00d4aa" }}
              >
                {badgeLabel}
              </span>
            )}
            {showLanguageToggle && (
              <div
                className="inline-flex items-center rounded-full p-0.5"
                style={{ background: "#0f172a", border: "1px solid #1e293b" }}
              >
                <button
                  type="button"
                  onClick={() => setLang("en")}
                  className="px-2 h-6 rounded-full text-[10px] font-bold tracking-wider transition-colors"
                  style={{
                    background: lang === "en" ? "#00d4aa" : "transparent",
                    color: lang === "en" ? "#050505" : "#94a3b8",
                  }}
                  aria-label="English"
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLang("zh")}
                  className="px-2 h-6 rounded-full text-[10px] font-bold tracking-wider transition-colors"
                  style={{
                    background: lang === "zh" ? "#00d4aa" : "transparent",
                    color: lang === "zh" ? "#050505" : "#94a3b8",
                  }}
                  aria-label="中文"
                >
                  中文
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                setState((s) => ({ ...s, session: null }));
                navigate({ to: loginRedirect });
              }}
              className="text-slate-500 hover:text-white transition-colors"
              aria-label="Log out"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="container mx-auto max-w-6xl px-4 py-6 relative z-10">
        {(title || subtitle) && (
          <div className="mb-5">
            <h1 className="text-xl font-bold tracking-tight text-white">{title}</h1>
            {subtitle && <p className="text-xs text-zinc-500 mt-1">{subtitle}</p>}
          </div>
        )}
        {children}
      </main>
    </div>
  );
}

export const surface: React.CSSProperties = {
  background: "rgba(15,23,42,0.5)",
  border: "1px solid #1e293b",
};

export const glassSurface: React.CSSProperties = {
  background: "rgba(24,24,27,0.6)",
  border: "1px solid rgba(63,63,70,0.5)",
  backdropFilter: "blur(24px) saturate(140%)",
};

export const goldBtn: React.CSSProperties = {
  background: "#00d4aa",
  color: "#050505",
  boxShadow: "0 4px 12px rgba(0,212,170,0.20)",
};