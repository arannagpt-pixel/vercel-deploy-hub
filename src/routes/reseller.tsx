import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ShoppingBag, Package, Search, Radio, Bell, Users, Copy, X, KeyRound, Plus, ArrowDownCircle, Download,
} from "lucide-react";
import { useDemo, setState, fmt, fmtSuffix, fmtDate, nextId, getState, type Product, type Plan } from "@/lib/demo-store";
import { PanelShell, surface, goldBtn } from "@/components/panel-shell";
import { useT, useTData, tr } from "@/lib/i18n";
import { toast } from "sonner";

const copyText = async (text: string, label?: string) => {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(label ?? tr("keyCopied"));
  } catch {
    toast.error(tr("copyFailed"));
  }
};


export const Route = createFileRoute("/reseller")({
  ssr: false,
  head: () => ({ meta: [{ title: "Reseller Dashboard — @NMVIPSTORE" }] }),
  component: ResellerDashboard,
});

const STATUS_CFG: Record<string, { labelKey: "st_safe" | "st_on_process" | "st_maintenance" | "st_unsafe"; color: string; bg: string; border: string }> = {
  safe:        { labelKey: "st_safe",        color: "#4ade80", bg: "#22c55e15", border: "#22c55e40" },
  on_process:  { labelKey: "st_on_process",  color: "#fbbf24", bg: "#00d4aa15", border: "#00d4aa40" },
  maintenance: { labelKey: "st_maintenance", color: "#fb923c", bg: "#f9731615", border: "#f9731640" },
  unsafe:      { labelKey: "st_unsafe",      color: "#ef4444", bg: "#ef444415", border: "#ef444440" },
};


function ResellerDashboard() {
  const t = useT();
  const td = useTData();
  const navigate = useNavigate();


  const session = useDemo((s) => s.session);
  const resellers = useDemo((s) => s.resellers);
  const products = useDemo((s) => s.products);
  const orders = useDemo((s) => s.orders);
  const txns = useDemo((s) => s.txns);
  const anns = useDemo((s) => s.announcements);

  useEffect(() => {
    if (!session || session.kind !== "reseller") navigate({ to: "/" });
  }, [session, navigate]);

  const me = resellers.find((r) => r.id === session?.id);
  const [tab, setTab] = useState<"products" | "orders" | "subs" | "txns">("products");
  const [search, setSearch] = useState("");
  const [confirm, setConfirm] = useState<{ product: Product; plan: Plan } | null>(null);
  const [showStatus, setShowStatus] = useState(false);
  const [showAnn, setShowAnn] = useState(false);
  const [lastKeys, setLastKeys] = useState<string[] | null>(null);
  const [qty, setQty] = useState(1);
  const [orderSearch, setOrderSearch] = useState("");

  const myOrders = useMemo(
    () => orders.filter((o) => o.resellerId === me?.id).sort((a, b) => b.id - a.id),
    [orders, me?.id],
  );
  const myTxns = useMemo(
    () => txns
      .filter((t) => t.resellerId === me?.id)
      .filter((t) => {
        // Only show admin top-ups and transfers to sub-sellers
        const n = t.note.toLowerCase();
        if (t.type === "credit" && n.includes("top-up")) return true;
        if (t.type === "debit" && n.includes("transfer to")) return true;
        return false;
      })
      .sort((a, b) => b.id - a.id),
    [txns, me?.id],
  );
  const subSellers = useMemo(() => resellers.filter((r) => r.parentId === me?.id), [resellers, me?.id]);
  const subOrders = useMemo(() => {
    const ids = new Set(subSellers.map((s) => s.id));
    return orders.filter((o) => ids.has(o.resellerId)).sort((a, b) => b.id - a.id);
  }, [subSellers, orders]);

  const filtered = useMemo(
    () => {
      const hidden = new Set(me?.hiddenProductIds ?? []);
      return products
        .filter((p) => !hidden.has(p.id))
        .filter((p) => p.name.toLowerCase().includes(search.toLowerCase()) || p.game.toLowerCase().includes(search.toLowerCase()));
    },
    [products, search, me?.hiddenProductIds],
  );

  if (!me) return null;

  const priceFor = (plan: Plan) => {
    const ov = me?.priceOverrides?.[String(plan.id)];
    return typeof ov === "number" ? ov : plan.resellerPrice;
  };

  const buy = (p: Product, plan: Plan) => {
    const unit = priceFor(plan);
    const q = Math.max(1, Math.min(qty, plan.keys.length));
    const total = +(unit * q).toFixed(2);
    if (me.balance < total) {
      alert(t("insufficient"));
      return;
    }
    if (plan.keys.length < q) {
      alert(t("outOfStockAlert"));
      return;
    }

    const keys = plan.keys.slice(0, q);
    const nowIso = new Date().toISOString();
    const newOrders = keys.map((k) => ({
      id: nextId(),
      resellerId: me.id,
      resellerName: me.username,
      productId: p.id,
      productName: p.name,
      planId: plan.id,
      durationDays: plan.durationDays,
      price: unit,
      costPrice: plan.costPrice,
      key: k,
      status: "completed" as const,
      createdAt: nowIso,
    }));
    const txnId = nextId();
    setState((s) => ({
      ...s,
      products: s.products.map((x) =>
        x.id === p.id
          ? { ...x, plans: x.plans.map((pl) => {
              if (pl.id !== plan.id) return pl;
              const remaining = pl.keys.slice(q);
              return { ...pl, keys: remaining, stock: remaining.length };
            }) }
          : x,
      ),
      resellers: s.resellers.map((r) => (r.id === me.id ? { ...r, balance: +(r.balance - total).toFixed(2) } : r)),
      orders: [...newOrders, ...s.orders],
      txns: [
        { id: txnId, resellerId: me.id, type: "debit" as const, amount: total, note: `Order #${newOrders[0].id}${q > 1 ? `+${q - 1}` : ""} — ${p.name} (${plan.label}) ×${q}`, createdAt: nowIso },
        ...s.txns,
      ],
    }));
    setConfirm(null);
    setQty(1);
    setLastKeys(keys);
    toast.success(t(keys.length > 1 ? "purchaseSuccessPlural" : "purchaseSuccess", { n: keys.length }));
  };

  const addSub = () => {
    const username = prompt(t("promptUsername"));
    if (!username) return;
    const email = prompt(t("promptEmail")) ?? `${username}@nm.com`;
    const password = prompt(t("promptPassword")) ?? "1234";

    const id = nextId();
    setState((s) => ({
      ...s,
      resellers: [...s.resellers, { id, username, email, password, balance: 0, parentId: me.id, canCreateSubseller: false }],
    }));
  };

  return (
    <PanelShell title="" subtitle="" loginRedirect="/" brandLabel="@NMVIPSTORE" badgeLabel={null} brandClickable={false} showLanguageToggle>
      {/* Wallet — Neo-Card Stack */}
      <div className="relative mb-8">
        {/* decorative background stack */}
        <div className="absolute -bottom-2 left-4 right-4 h-12 rounded-3xl pointer-events-none" style={{ background: "rgba(15,23,42,0.4)", border: "1px solid #1e293b", zIndex: -1 }} />
        <div className="absolute -bottom-4 left-8 right-8 h-12 rounded-3xl pointer-events-none" style={{ background: "rgba(15,23,42,0.2)", border: "1px solid rgba(30,41,59,0.5)", zIndex: -2 }} />

        <div
          className="relative p-6 rounded-[28px] shadow-2xl overflow-hidden"
          style={{ background: "linear-gradient(to bottom, #0f172a, #000)", border: "1px solid #1e293b" }}
        >
          <div className="absolute -top-16 -right-16 w-40 h-40 rounded-full pointer-events-none" style={{ background: "rgba(0,212,170,0.10)", filter: "blur(60px)" }} />

          <div className="flex justify-between items-start mb-6 relative">
            <div>
              <p className="text-[10px] font-medium text-slate-500 uppercase tracking-widest mb-1">{t("availableBalance")}</p>
              {(() => {
                const v = fmt(me.balance);
                const [whole, dec] = v.split(".");
                return (
                  <h2 className="text-4xl font-bold text-white tracking-tighter">
                    {whole}
                    {dec !== undefined && <span className="text-slate-500">.{dec}</span>}
                  </h2>
                );
              })()}
            </div>
            <div className="px-3 py-1 rounded-full" style={{ background: "rgba(0,212,170,0.08)", border: "1px solid rgba(0,212,170,0.30)" }}>
              <span className="text-[10px] font-bold uppercase tracking-wide" style={{ color: "#00d4aa" }}>@{me.username}</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 relative">
            <button
              type="button"
              onClick={() => setShowStatus(true)}
              className="flex flex-col items-center gap-2 p-3 rounded-2xl transition-all"
              style={{ background: "rgba(30,41,59,0.4)", border: "1px solid rgba(51,65,85,0.5)" }}
            >
              <span className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: "rgba(0,212,170,0.10)" }}>
                <Radio className="w-4 h-4" style={{ color: "#00d4aa" }} />
              </span>
              <span className="text-[10px] font-semibold text-slate-300">{t("liveStatus")}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAnn(true)}
              className="relative flex flex-col items-center gap-2 p-3 rounded-2xl transition-all"
              style={{ background: "rgba(30,41,59,0.4)", border: "1px solid rgba(51,65,85,0.5)" }}
            >
              <span className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: "rgba(0,212,170,0.10)" }}>
                <Bell className="w-4 h-4" style={{ color: "#00d4aa" }} />
              </span>
              <span className="text-[10px] font-semibold text-slate-300">{t("updates")}</span>
              {anns.some((a) => a.active) && <span className="absolute top-2 right-2 w-2 h-2 rounded-full" style={{ background: "#fb923c", boxShadow: "0 0 6px rgba(251,146,60,0.6)" }} />}
            </button>
            <button
              type="button"
              onClick={() => me.canCreateSubseller ? setTab("subs") : setTab("txns")}
              className="flex flex-col items-center gap-2 p-3 rounded-2xl transition-all"
              style={{ background: "rgba(30,41,59,0.4)", border: "1px solid rgba(51,65,85,0.5)" }}
            >
              <span className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: "rgba(0,212,170,0.10)" }}>
                {me.canCreateSubseller ? <Users className="w-4 h-4" style={{ color: "#00d4aa" }} /> : <ArrowDownCircle className="w-4 h-4" style={{ color: "#00d4aa" }} />}
              </span>
              <span className="text-[10px] font-semibold text-slate-300 text-center leading-tight">{me.canCreateSubseller ? t("subSellers") : t("deposits")}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tabs — segmented underline (fintech style) */}
      <div
        className="flex gap-1 mb-5 overflow-x-auto no-scrollbar relative"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.06)", scrollbarWidth: "none" }}
      >
        {[
          { k: "products", label: t("products"), icon: Package },
          { k: "orders", label: t("orders"), icon: ShoppingBag },
          { k: "txns", label: t("deposits"), icon: ArrowDownCircle },
          ...(me.canCreateSubseller ? [{ k: "subs", label: t("subSellers"), icon: Users }] : []),

        ].map(({ k, label, icon: Icon }) => {
          const active = tab === k;
          return (
            <button
              key={k}
              onClick={() => setTab(k as typeof tab)}
              className="relative shrink-0 inline-flex items-center justify-center gap-1.5 px-4 h-11 text-[10px] font-bold uppercase tracking-[0.14em] whitespace-nowrap transition-colors"
              style={{ color: active ? "#00d4aa" : "#71717a" }}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
              {active && (
                <span
                  className="absolute left-2 right-2 -bottom-px h-[2px] rounded-full"
                  style={{ background: "#00d4aa", boxShadow: "0 0 10px rgba(0,212,170,0.6)" }}
                />
              )}
            </button>
          );
        })}
      </div>

      {tab === "products" && (
        <>
          <div className="relative mb-4">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              placeholder={t("searchProducts")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-11 pl-10 pr-4 rounded-xl text-sm outline-none"
              style={surface as React.CSSProperties}
            />
          </div>
          <div className="space-y-4">
            {filtered.map((p) => {
              const cfg = STATUS_CFG[p.status];
              const online = p.status === "safe";
              return (
                <div key={p.id} className="rounded-[24px] p-5" style={{ background: "rgba(15,23,42,0.5)", border: "1px solid #1e293b" }}>
                  {/* product header */}
                  <div className="flex gap-4 mb-5">
                    <div className="relative w-20 h-20 shrink-0 rounded-2xl overflow-hidden" style={{ background: "#1e293b", border: "1px solid #334155" }}>
                      {p.imageUrl ? (
                        <img src={p.imageUrl} alt={p.name} className="h-full w-full object-cover" />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center"><Package className="w-8 h-8 text-slate-600" /></div>
                      )}
                      <div className="absolute inset-0 pointer-events-none" style={{ background: "linear-gradient(135deg, rgba(255,255,255,0.08), transparent)" }} />
                    </div>
                    <div className="flex-1 min-w-0 py-0.5">
                      <div className="flex justify-between items-start gap-2">
                        <h3 className="font-bold text-white text-base tracking-tight truncate">{td(p.name)}</h3>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="w-2 h-2 rounded-full" style={{ background: cfg.color, boxShadow: online ? `0 0 8px ${cfg.color}` : "none" }} />
                          <span className="text-[10px] font-bold uppercase tracking-tighter" style={{ color: cfg.color }}>{t(cfg.labelKey)}</span>
                        </div>
                      </div>
                      <p className="text-slate-500 text-[11px] font-medium uppercase tracking-wider mt-0.5 truncate">{td(p.game)}</p>
                      {p.downloadUrl && (
                        <a
                          href={p.downloadUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md"
                          style={{ background: "rgba(30,41,59,0.8)", color: "#cbd5e1" }}
                        >
                          <Download className="w-3 h-3" /> {t("download")}
                        </a>
                      )}
                    </div>
                  </div>

                  {/* plans */}
                  <div className="space-y-3">
                    {p.plans.map((pl) => {
                      const low = pl.stock > 0 && pl.stock <= 5;
                      const out = pl.stock <= 0;
                      return (
                        <div
                          key={pl.id}
                          className="flex items-center justify-between gap-3 p-3 rounded-xl transition-colors"
                          style={{ background: "rgba(0,0,0,0.4)", border: "1px solid #1e293b" }}
                        >
                          <div className="min-w-0">
                            <p className="text-white font-bold text-base leading-tight">{pl.durationDays === 1 ? t("duration1Day") : t("durationDaysN", { n: pl.durationDays })}</p>
                            {!me.hidePrices && (
                              <p className="font-bold font-mono-num text-lg leading-tight mt-1" style={{ color: "#00d4aa" }}>
                                {fmtSuffix(priceFor(pl))}
                              </p>
                            )}
                          </div>
                          <div className="flex flex-col items-end gap-1.5 shrink-0">
                            <p className="text-[11px] font-semibold" style={{ color: out ? "#ef4444" : low ? "#fb923c" : "#94a3b8" }}>
                              {out ? t("outOfStock") : t("keysLeft", { n: pl.stock })}
                            </p>
                            <button
                              type="button"
                              onClick={() => { setQty(1); setConfirm({ product: p, plan: pl }); }}
                              disabled={out}
                              className="font-bold text-xs px-5 py-2 rounded-lg transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                              style={goldBtn}
                            >
                              {t("buyNow")}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                    {p.plans.length === 0 && <div className="text-center py-4 text-xs text-slate-500">{t("noPlans")}</div>}
                  </div>
                </div>
              );
            })}
            {filtered.length === 0 && <div className="text-center py-12 text-sm text-gray-500">{t("noProducts")}</div>}
          </div>
        </>
      )}

      {tab === "orders" && (
        <div className="space-y-2.5">
          <div className="relative mb-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              placeholder={t("searchOrders")}
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
              className="w-full h-11 pl-10 pr-4 rounded-xl text-sm outline-none"
              style={surface as React.CSSProperties}
            />
          </div>
          {myOrders
            .filter((o) => {
              const q = orderSearch.trim().toLowerCase();
              if (!q) return true;
              return o.productName.toLowerCase().includes(q) || o.key.toLowerCase().includes(q);
            })
            .map((o) => (
            <div key={o.id} className="rounded-xl p-3.5" style={surface as React.CSSProperties}>
              <div className="flex items-start justify-between gap-3 mb-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-[10px] font-mono-num text-zinc-500">#{o.id}</span>
                    <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider px-1.5 py-px rounded" style={{ background: "rgba(0,212,170,0.10)", color: "#00d4aa", border: "1px solid rgba(0,212,170,0.25)" }}>
                      <span className="w-1 h-1 rounded-full" style={{ background: "#00d4aa" }} /> {t("completed")}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-white truncate">{td(o.productName)}</div>

                  <div className="text-[10px] text-zinc-500 mt-0.5">{o.durationDays} {t("days")} · {fmtDate(o.createdAt)}</div>
                </div>
                <div className="text-sm font-bold font-mono-num shrink-0" style={{ color: "#00d4aa" }}>{fmt(o.price)}</div>
              </div>
              <div className="flex items-center gap-2 px-2.5 py-2 rounded-lg" style={{ background: "rgba(0,0,0,0.3)", border: "1px solid rgba(255,255,255,0.04)" }}>
                <KeyRound className="w-3 h-3 shrink-0" style={{ color: "#00d4aa" }} />
                <code className="text-[11px] text-zinc-300 truncate flex-1 font-mono-num">{o.key}</code>
                <button onClick={() => copyText(o.key)} className="text-zinc-500 hover:text-[#00d4aa] transition-colors shrink-0">
                  <Copy className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
          {myOrders.length === 0 && <div className="text-center py-12 text-sm text-zinc-500">{t("noOrders")}</div>}
        </div>
      )}

      {tab === "subs" && me.canCreateSubseller && (
        <>
          <div className="flex justify-between items-center mb-4">
            <div className="text-sm text-gray-400">{t(subSellers.length === 1 ? "subSellerCount" : "subSellerCountPlural", { n: subSellers.length })}</div>
            <button onClick={addSub} className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-black uppercase tracking-widest" style={goldBtn}>
              <Plus className="w-3.5 h-3.5" /> {t("addSubSeller")}
            </button>

          </div>
          <div className="space-y-2 mb-6">
            {subSellers.map((s) => (
              <div key={s.id} className="rounded-xl p-3 flex items-center justify-between" style={surface as React.CSSProperties}>
                <div>
                  <div className="text-sm font-bold text-white">{s.username}</div>
                  <div className="text-xs text-gray-500">{s.email}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-black" style={{ color: "#00d4aa" }}>{fmt(s.balance)}</div>
                  <button
                    onClick={() => {
                      const amt = parseFloat(prompt(t("promptTopUp")) ?? "0");
                      if (!amt || amt <= 0 || amt > me.balance) return;
                      setState((st) => ({
                        ...st,
                        resellers: st.resellers.map((r) =>
                          r.id === s.id ? { ...r, balance: +(r.balance + amt).toFixed(2) } :
                          r.id === me.id ? { ...r, balance: +(r.balance - amt).toFixed(2) } : r,
                        ),
                        txns: [
                          { id: nextId(), resellerId: s.id, type: "credit" as const, amount: amt, note: `Top-up by ${me.username}`, createdAt: new Date().toISOString() },
                          { id: nextId(), resellerId: me.id, type: "debit" as const, amount: amt, note: `Transfer to ${s.username}`, createdAt: new Date().toISOString() },
                          ...st.txns,
                        ],
                      }));
                    }}
                    className="text-[10px] font-bold uppercase tracking-widest mt-1 hover:underline" style={{ color: "#60a5fa" }}
                  >
                    {t("topUp")}
                  </button>
                </div>
              </div>
            ))}
            {subSellers.length === 0 && <div className="text-center py-12 text-sm text-gray-500">{t("noSubSellers")}</div>}
          </div>

          <h2 className="text-xs font-black uppercase tracking-widest text-gray-400 mb-2">{t("subSellerSales")}</h2>
          <div className="space-y-2">
            {subOrders.map((o) => (
              <div key={o.id} className="rounded-xl p-3 flex items-center justify-between" style={surface as React.CSSProperties}>
                <div className="min-w-0">
                  <div className="text-xs text-gray-500">#{o.id} · {o.resellerName} · {fmtDate(o.createdAt)}</div>
                  <div className="text-sm font-bold text-white truncate">{td(o.productName)}</div>
                </div>
                <div className="text-sm font-black" style={{ color: "#00d4aa" }}>{fmt(o.price)}</div>
              </div>
            ))}
            {subOrders.length === 0 && <div className="text-center py-8 text-sm text-gray-500">{t("noSubOrders")}</div>}
          </div>
        </>
      )}

      {tab === "txns" && (
        <div className="space-y-2">
          {myTxns.map((tx) => {
            const credit = tx.type === "credit";
            return (
              <div key={tx.id} className="rounded-xl p-3 flex items-center gap-3" style={surface as React.CSSProperties}>
                <div
                  className="shrink-0 w-9 h-9 rounded-lg inline-flex items-center justify-center"
                  style={{
                    background: credit ? "rgba(0,212,170,0.10)" : "rgba(239,68,68,0.10)",
                    border: `1px solid ${credit ? "rgba(0,212,170,0.25)" : "rgba(239,68,68,0.25)"}`,
                  }}
                >
                  <ArrowDownCircle className="w-4 h-4" style={{ color: credit ? "#00d4aa" : "#ef4444", transform: credit ? "rotate(180deg)" : "none" }} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-zinc-200 truncate">{tx.note}</div>
                  <div className="text-[10px] text-zinc-500 mt-0.5">{fmtDate(tx.createdAt)}</div>
                </div>
                <div className="text-sm font-bold font-mono-num shrink-0" style={{ color: credit ? "#00d4aa" : "#fca5a5" }}>
                  {credit ? "+" : "−"}{fmt(tx.amount)}
                </div>
              </div>
            );
          })}
          {myTxns.length === 0 && <div className="text-center py-12 text-sm text-zinc-500">{t("noTxns")}</div>}

        </div>
      )}

      {/* Confirm modal */}
      {confirm && (
        (() => {
          const maxQty = confirm.plan.keys.length;
          const safeQty = Math.max(1, Math.min(qty, maxQty));
          const unit = priceFor(confirm.plan);
          const total = +(unit * safeQty).toFixed(2);
          return (
            <Modal onClose={() => { setConfirm(null); setQty(1); }} title={t("confirmOrder")}>
              <p className="text-xs text-gray-400 -mt-2 mb-4">{td(confirm.product.name)} · {confirm.plan.durationDays === 1 ? t("duration1Day") : t("durationDaysN", { n: confirm.plan.durationDays })}</p>
              <div className="rounded-2xl p-4 mb-4" style={{ background: "rgba(15,23,42,0.6)", border: "1px solid #1e293b" }}>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400">{t("quantity")}</span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      className="w-9 h-9 rounded-lg text-white text-lg font-bold"
                      style={{ background: "rgba(30,41,59,0.7)", border: "1px solid #334155" }}
                    >−</button>
                    <input
                      type="number"
                      min={1}
                      max={maxQty}
                      value={safeQty}
                      onChange={(e) => {
                        const v = parseInt(e.target.value || "1", 10);
                        if (!Number.isFinite(v)) return;
                        setQty(Math.max(1, Math.min(maxQty, v)));
                      }}
                      className="w-16 h-9 rounded-lg text-center text-white font-bold outline-none"
                      style={{ background: "#0d1117", border: "1px solid #334155" }}
                    />
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                      className="w-9 h-9 rounded-lg text-white text-lg font-bold"
                      style={{ background: "rgba(30,41,59,0.7)", border: "1px solid #334155" }}
                    >+</button>
                  </div>
                </div>
                {!me.hidePrices && (
                  <div className="flex items-center justify-between text-sm pt-3" style={{ borderTop: "1px solid #1e293b" }}>
                    <span className="text-slate-300">{t("priceX", { n: safeQty })}</span>
                    <span className="text-white font-bold font-mono-num">{fmt(total)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between text-sm mt-2">
                  <span className="text-slate-300">{t("yourBalance")}</span>
                  <span className="font-bold font-mono-num" style={{ color: "#facc15" }}>{fmt(me.balance)}</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => { setConfirm(null); setQty(1); }} className="flex-1 h-11 rounded-xl text-xs font-bold uppercase tracking-widest" style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "#cbd5e1" }}>{t("cancel")}</button>
                <button onClick={() => buy(confirm.product, confirm.plan)} className="flex-1 h-11 rounded-xl text-xs font-black uppercase tracking-widest" style={goldBtn}>{t(safeQty > 1 ? "buyKeys" : "buyKey", { n: safeQty })}</button>
              </div>

            </Modal>
          );
        })()
      )}

      {lastKeys && lastKeys.length > 0 && (
        <Modal onClose={() => setLastKeys(null)} title={lastKeys.length > 1 ? t("orderCompleteN", { n: lastKeys.length }) : t("orderComplete")}>
          <div className="space-y-2 mb-3 max-h-[50vh] overflow-y-auto">
            {lastKeys.map((k, i) => (
              <div key={i} className="rounded-xl p-3 flex items-center justify-between gap-2" style={{ background: "#0d1117", border: "1px solid rgba(0,212,170,0.3)" }}>
                <code className="text-xs text-white truncate">{k}</code>
                <button onClick={() => copyText(k)} className="text-gray-400 hover:text-white">
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
          {lastKeys.length > 1 && (
            <button onClick={() => copyText(lastKeys!.join("\n"), tr("allKeysCopied"))} className="w-full h-10 rounded-xl text-[11px] font-bold uppercase tracking-widest mb-2" style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "#cbd5e1" }}>{t("copyAll")}</button>
          )}
          <button onClick={() => setLastKeys(null)} className="w-full h-11 rounded-xl text-xs font-black uppercase tracking-widest" style={goldBtn}>{t("done")}</button>

        </Modal>
      )}

      {showStatus && (
        <Modal onClose={() => setShowStatus(false)} title={t("liveStatus")}>
          <div className="flex flex-wrap gap-1.5 mb-3">
            {Object.entries(STATUS_CFG).map(([k, c]) => (
              <span key={k} className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full"
                style={{ background: c.bg, color: c.color, border: `1px solid ${c.border}` }}>
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: c.color }} />{t(c.labelKey)}
              </span>
            ))}
          </div>

          <div className="space-y-2 max-h-[60vh] overflow-y-auto">
            {getState().products.map((p) => {
              const cfg = STATUS_CFG[p.status];
              return (
                <div key={p.id} className="flex items-center justify-between rounded-xl p-2.5" style={{ background: "#0d1117", border: "1px solid rgba(255,255,255,0.05)" }}>
                  <div>
                    <div className="text-xs text-gray-500">{td(p.game)}</div>
                    <div className="text-sm text-white">{td(p.name)}</div>

                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full"
                    style={{ background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}` }}>
                    <span className="w-1.5 h-1.5 rounded-full" style={{ background: cfg.color }} />{t(cfg.labelKey)}
                  </span>
                </div>
              );
            })}
          </div>
        </Modal>
      )}

      {showAnn && (
        <Modal onClose={() => setShowAnn(false)} title={t("announcements")}>
          <div className="space-y-3 max-h-[60vh] overflow-y-auto">
            {anns.filter((a) => a.active).map((a) => (
              <div key={a.id} className="rounded-xl p-3" style={{ background: "#0d1117", border: "1px solid rgba(0,212,170,0.2)" }}>
                <div className="text-sm font-bold text-white">{a.title}</div>
                <div className="text-xs text-gray-400 mt-1">{a.body}</div>
                <div className="text-[10px] text-gray-500 mt-2">{fmtDate(a.createdAt)}</div>
              </div>
            ))}
            {anns.filter((a) => a.active).length === 0 && <div className="text-center py-8 text-sm text-gray-500">{t("noUpdates")}</div>}
          </div>
        </Modal>
      )}
    </PanelShell>
  );
}

function Modal({ children, onClose, title }: { children: React.ReactNode; onClose: () => void; title: string }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div className="rounded-2xl w-full max-w-md p-5" style={{ background: "#161a22", border: "1px solid rgba(255,255,255,0.08)" }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-black uppercase tracking-widest text-white">{title}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white"><X className="w-4 h-4" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex items-center justify-between py-1">
      <span className="text-xs text-gray-400 uppercase tracking-widest">{label}</span>
      <span className={`text-sm font-bold ${accent ? "" : "text-white"}`} style={accent ? { color: "#00d4aa" } : undefined}>{value}</span>
    </div>
  );
}
