import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  DollarSign, ShoppingBag, Package, Users, Plus, Trash2, Pencil, Bell, X, Key, Settings, Check, Clock, Tag,
} from "lucide-react";
import { useDemo, setState, fmt, fmtDate, nextId, type Product, type Plan, type Reseller } from "@/lib/demo-store";
import { PanelShell, surface, goldBtn } from "@/components/panel-shell";
import { useT, useTData } from "@/lib/i18n";


export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({ meta: [{ title: "Admin Dashboard — @NMVIPSTORE" }] }),
  component: AdminDashboard,
});

const STATUSES = ["safe", "on_process", "maintenance", "unsafe"] as const;

function AdminDashboard() {
  const t = useT();
  const td = useTData();
  const navigate = useNavigate();

  const session = useDemo((s) => s.session);
  const resellers = useDemo((s) => s.resellers);
  const products = useDemo((s) => s.products);
  const orders = useDemo((s) => s.orders);
  const anns = useDemo((s) => s.announcements);

  useEffect(() => {
    if (!session || session.kind !== "admin") navigate({ to: "/admin-login" });
  }, [session, navigate]);

  const [tab, setTab] = useState<"overview" | "orders" | "products" | "resellers" | "announcements" | "settings">("overview");
  const [orderSearch, setOrderSearch] = useState("");

  const totals = useMemo(() => {
    const revenue = orders.reduce((s, o) => s + o.price, 0);
    const cost = orders.reduce((s, o) => s + o.costPrice, 0);
    return { revenue, cost, profit: +(revenue - cost).toFixed(2), orderCount: orders.length };
  }, [orders]);

  if (!session || session.kind !== "admin") return null;

  return (
    <PanelShell title="" subtitle="" loginRedirect="/admin-login" brandLabel="@NMVIPSTORE" badgeLabel={null} brandClickable={false} showLanguageToggle>
      {/* Tabs */}
      <div className="flex gap-1 mb-5 p-1 rounded-xl overflow-x-auto" style={{ background: "#18181b", border: "1px solid #27272a" }}>
        {[
          { k: "overview", label: t("a_overview"), icon: DollarSign },
          { k: "orders", label: t("a_orders"), icon: ShoppingBag },
          { k: "products", label: t("a_products"), icon: Package },
          { k: "resellers", label: t("a_resellers"), icon: Users },
          { k: "announcements", label: t("a_updates"), icon: Bell },
          { k: "settings", label: "Settings", icon: Settings },


        ].map(({ k, label, icon: Icon }) => (

          <button
            key={k}
            onClick={() => setTab(k as typeof tab)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 h-8 rounded-lg text-[11px] font-semibold tracking-tight whitespace-nowrap transition-colors"
            style={tab === k ? { background: "#27272a", color: "#fafafa", border: "1px solid #3f3f46" } : { background: "transparent", color: "#71717a" }}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-6">
            <Stat label={t("a_totalProfit")} value={fmt(totals.profit)} color="#4ade80" hero />
            <Stat label={t("a_revenue")} value={fmt(totals.revenue)} color="#00d4aa" />
            <Stat label={t("a_cost")} value={fmt(totals.cost)} color="#fca5a5" />
            <Stat label={t("a_ordersCount")} value={String(totals.orderCount)} color="#60a5fa" />
          </div>


          <div className="grid gap-4 lg:grid-cols-2">
            <Section title={t("a_recentOrders")}>
              {orders.slice(0, 5).map((o) => (
                <div key={o.id} className="flex items-center justify-between py-2 border-t first:border-t-0" style={{ borderColor: "rgba(255,255,255,0.05)" }}>
                  <div className="min-w-0">
                    <div className="text-sm text-white truncate">{td(o.productName)}</div>
                    <div className="text-xs text-gray-500">{o.resellerName} · {fmtDate(o.createdAt)}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-black" style={{ color: "#00d4aa" }}>{fmt(o.price)}</div>
                    <div className="text-[10px] text-green-400">+{fmt(+(o.price - o.costPrice).toFixed(2))}</div>
                  </div>
                </div>
              ))}
              {orders.length === 0 && <div className="text-sm text-gray-500 text-center py-6">{t("a_noOrders")}</div>}
            </Section>

            <Section title={t("a_topResellers")}>

              {[...resellers].sort((a, b) => b.balance - a.balance).slice(0, 5).map((r) => (
                <div key={r.id} className="flex items-center justify-between py-2 border-t first:border-t-0" style={{ borderColor: "rgba(255,255,255,0.05)" }}>
                  <div>
                    <div className="text-sm text-white">{r.username}</div>
                    <div className="text-xs text-gray-500">{r.email}</div>
                  </div>
                  <div className="text-sm font-black" style={{ color: "#00d4aa" }}>{fmt(r.balance)}</div>
                </div>
              ))}
            </Section>
          </div>
        </>
      )}

      {tab === "orders" && (
        <div className="space-y-2">
          <input
            value={orderSearch}
            onChange={(e) => setOrderSearch(e.target.value)}
            placeholder={t("a_searchOrders")}
            className="w-full rounded-xl px-3 py-2 text-sm text-white outline-none mb-2"
            style={surface as React.CSSProperties}
          />
          {orders.filter((o) => {
            const q = orderSearch.trim().toLowerCase();
            if (!q) return true;
            const name = String(o.productName ?? "").toLowerCase();
            const key = String(o.key ?? "").toLowerCase();
            const seller = String(o.resellerName ?? "").toLowerCase();
            const id = String(o.id ?? "");
            // If query looks like a key (has a dash), match keys exactly/by prefix only
            if (q.includes("-")) return key === q || key.startsWith(q);
            return name.includes(q) || key.includes(q) || seller.includes(q) || id.includes(q);
          }).map((o, idx) => (
            <div key={`${o.id}-${o.createdAt}-${o.key}-${idx}`} className="rounded-xl p-3 grid grid-cols-[1fr_auto] gap-2 items-center" style={surface as React.CSSProperties}>
              <div className="min-w-0">
                <div className="text-xs text-gray-500">#{o.id} · {fmtDate(o.createdAt)} · {o.resellerName}</div>
                <div className="text-sm font-bold text-white truncate">{td(o.productName)} · {o.durationDays}d</div>
                <code className="text-[11px] text-gray-400">{o.key}</code>
              </div>
              <div className="text-right">
                <div className="text-sm font-black" style={{ color: "#00d4aa" }}>{fmt(o.price)}</div>
                <div className="text-[10px] text-gray-500">{t("a_costLabel", { v: fmt(o.costPrice) })}</div>
                <div className="text-[10px] text-green-400 font-bold">{t("a_profitPlus", { v: fmt(+(o.price - o.costPrice).toFixed(2)) })}</div>
              </div>
            </div>
          ))}
          {orders.length === 0 && <div className="text-center py-12 text-sm text-gray-500">{t("a_noOrders")}</div>}

        </div>
      )}

      {tab === "products" && <ProductsTab />}
      {tab === "resellers" && <ResellersTab />}
      {tab === "announcements" && <AnnouncementsTab />}
      {tab === "settings" && <SettingsTab />}
    </PanelShell>
  );
}

function Stat({ label, value, color, hero }: { label: string; value: string; color: string; hero?: boolean }) {
  return (
    <div
      className="rounded-2xl p-4"
      style={
        hero
          ? { background: "linear-gradient(135deg, rgba(0,212,170,0.12), rgba(0,212,170,0.02))", border: `1px solid ${color}30` }
          : (surface as React.CSSProperties)
      }
    >
      <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">{label}</div>
      <div className="text-3xl font-bold mt-1 font-mono-num tracking-tight" style={{ color }}>{value}</div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl p-4" style={surface as React.CSSProperties}>
      <h2 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-3">{title}</h2>
      {children}
    </div>
  );
}

function ProductsTab() {
  const t = useT();
  const td = useTData();
  const products = useDemo((s) => s.products);
  const [edit, setEdit] = useState<Product | null>(null);
  const blank = (): Product => ({ id: 0, name: "", game: "", imageUrl: "", downloadUrl: "", status: "safe", plans: [] });


  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <div className="text-sm text-gray-400">{t("a_productsCount", { n: products.length })}</div>
        <button onClick={() => setEdit(blank())} className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-black uppercase tracking-widest" style={goldBtn}>
          <Plus className="w-3.5 h-3.5" /> {t("a_addProduct")}
        </button>

      </div>

      <div className="space-y-2">
        {products.map((p) => (
          <div key={p.id} className="rounded-xl p-3 flex items-center justify-between gap-3" style={surface as React.CSSProperties}>
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="h-12 w-12 rounded-full flex items-center justify-center overflow-hidden shrink-0"
                style={{ background: "#0d1117", border: "1px solid rgba(255,255,255,0.08)" }}
              >
                {p.imageUrl ? (
                  <img src={p.imageUrl} alt={p.name} className="h-full w-full object-cover" />
                ) : (
                  <Package className="w-5 h-5 text-gray-600" />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "#00d4aa" }}>{td(p.game)}</div>
                <div className="text-sm font-bold text-white truncate">{td(p.name)}</div>
                <div className="flex items-center gap-3 mt-0.5">
                  <span className="inline-flex items-center gap-1 text-[11px] text-gray-400"><Package className="w-3 h-3" /> {t("a_variants", { n: p.plans.length })}</span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-gray-400"><Key className="w-3 h-3" /> {t("a_keysN", { n: p.plans.reduce((a, x) => a + x.keys.length, 0) })}</span>

                </div>
                <select
                  value={p.status}
                  onChange={(e) => {
                    const status = e.target.value as Product["status"];
                    setState((s) => ({ ...s, products: s.products.map((x) => x.id === p.id ? { ...x, status } : x) }));
                  }}
                  onClick={(e) => e.stopPropagation()}
                  className="mt-1 h-7 px-2 rounded-md text-[11px] outline-none font-bold uppercase tracking-wider"
                  style={{ background: "#0d1117", border: "1px solid rgba(255,255,255,0.1)", color: "#e2e8f0" }}
                >
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setEdit(p)} className="h-9 w-9 rounded-lg flex items-center justify-center" style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
                <Pencil className="w-4 h-4 text-gray-300" />
              </button>
              <button
                onClick={() => { if (confirm(t("a_confirmDelete", { name: p.name }))) setState((s) => ({ ...s, products: s.products.filter((x) => x.id !== p.id) })); }}
                className="h-9 w-9 rounded-lg flex items-center justify-center"
                style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.25)" }}
              >
                <Trash2 className="w-4 h-4 text-red-400" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {edit && (
        <Modal onClose={() => setEdit(null)} title={edit.id ? t("a_editProduct") : t("a_addProduct")}>
          <ProductForm
            value={edit}
            onSave={(v) => {
              setState((s) =>
                v.id
                  ? { ...s, products: s.products.map((x) => (x.id === v.id ? v : x)) }
                  : { ...s, products: [...s.products, { ...v, id: nextId() }] },
              );
              setEdit(null);
            }}
          />
        </Modal>
      )}
    </>
  );
}

function ProductForm({ value, onSave }: { value: Product; onSave: (p: Product) => void }) {
  const t = useT();
  const [v, setV] = useState(value);
  const upd = <K extends keyof Product>(k: K, val: Product[K]) => setV((x) => ({ ...x, [k]: val }));

  return (
    <div className="space-y-3">
      <div className="flex flex-col items-center gap-3">
        <div
          className="h-24 w-24 rounded-full flex items-center justify-center overflow-hidden shrink-0"
          style={{ background: "#0d1117", border: "1.5px solid rgba(0,212,170,0.35)", boxShadow: "0 0 20px rgba(0,212,170,0.15)" }}
        >
          {v.imageUrl ? (
            <img src={v.imageUrl} alt="logo" className="h-full w-full object-cover" />
          ) : (
            <Package className="w-8 h-8 text-gray-600" />
          )}
        </div>
        <div className="flex items-center gap-2">
          <label
            className="inline-flex items-center justify-center h-9 px-4 rounded-lg text-[11px] font-bold uppercase tracking-widest cursor-pointer"
            style={{ background: "rgba(0,212,170,0.1)", color: "#00d4aa", border: "1px solid rgba(0,212,170,0.25)" }}
          >
            {t("a_uploadLogo")}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const r = new FileReader();
                r.onload = () => upd("imageUrl", String(r.result));
                r.readAsDataURL(f);
              }}
            />
          </label>
          {v.imageUrl && (
            <button
              type="button"
              onClick={() => upd("imageUrl", "")}
              className="inline-flex items-center justify-center h-9 px-3 rounded-lg text-[11px] font-bold uppercase tracking-widest"
              style={{ background: "rgba(239,68,68,0.1)", color: "#fca5a5", border: "1px solid rgba(239,68,68,0.25)" }}
            >
              {t("a_remove")}
            </button>
          )}
        </div>
      </div>
      
      
      <Input label={t("a_name")} value={v.name} onChange={(x) => upd("name", x)} />
      <Input label={t("a_supportDevice")} value={v.game} onChange={(x) => upd("game", x)} />
      <Input label={t("a_downloadUrl")} value={v.downloadUrl} onChange={(x) => upd("downloadUrl", x)} />
      <div>
        <label className="block text-xs font-semibold mb-1.5" style={{ color: "#a0aec0" }}>{t("a_status")}</label>
        <select
          value={v.status}
          onChange={(e) => upd("status", e.target.value as Product["status"])}
          className="w-full h-11 px-4 rounded-xl text-sm outline-none"
          style={{ background: "#0d1117", border: "1.5px solid rgba(255,255,255,0.1)", color: "#e2e8f0" }}
        >
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <PlansEditor
        plans={v.plans}
        onChange={(plans) => upd("plans", plans)}
      />
      <button onClick={() => onSave(v)} className="w-full h-11 rounded-xl text-xs font-black uppercase tracking-widest" style={goldBtn}>
        {t("a_save")}
      </button>

    </div>
  );
}

function PlansEditor({ plans, onChange }: { plans: Plan[]; onChange: (p: Plan[]) => void }) {
  const t = useT();
  const update = (id: number, patch: Partial<Plan>) =>

    onChange(plans.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  const remove = (id: number) => onChange(plans.filter((p) => p.id !== id));
  const add = () => {
    const days = 1;
    const np: Plan = { id: nextId(), durationDays: days, label: `${days} Day`, costPrice: 0, resellerPrice: 0, stock: 0, keys: [] };
    onChange([...plans, np]);
    setEditPlan(np);
  };
  const [keysFor, setKeysFor] = useState<{ plan: Plan; title: string } | null>(null);
  const [editPlan, setEditPlan] = useState<Plan | null>(null);

  return (
    <div className="rounded-xl p-3" style={{ background: "#0d1117", border: "1px solid rgba(255,255,255,0.08)" }}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-black uppercase tracking-widest text-gray-400">{t("a_durationVariants")}</span>
        <button type="button" onClick={add} className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-widest px-3 h-8 rounded-lg" style={goldBtn}>
          <Plus className="w-3.5 h-3.5" /> {t("a_addVariant")}
        </button>

      </div>
      <div className="space-y-3">
        {plans.map((p) => {
          const sell = p.resellerPrice;
          const profit = +(p.resellerPrice - p.costPrice).toFixed(2);
          return (
            <div key={p.id} className="rounded-xl p-3" style={{ background: "#11151c", border: "1px solid rgba(255,255,255,0.06)" }}>
              <div className="flex items-start gap-2">
                <div className="h-9 w-9 rounded-full flex items-center justify-center shrink-0" style={{ background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.35)" }}>
                  <Clock className="w-4 h-4" style={{ color: "#f59e0b" }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-white">{p.durationDays === 1 ? "1 " + t("days") : `${p.durationDays} ` + t("days")}</div>
                  <div className="text-[11px] text-gray-500">{t("a_keysAvailable", { n: p.keys.length })}</div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 mt-3">
                <div className="rounded-md px-2 py-1.5 text-center text-[11px] font-bold" style={{ background: "rgba(239,68,68,0.08)", color: "#fca5a5", border: "1px solid rgba(239,68,68,0.3)" }}>{t("a_costPrice", { v: p.costPrice.toFixed(2) })}</div>
                <div className="rounded-md px-2 py-1.5 text-center text-[11px] font-bold" style={{ background: "rgba(34,197,94,0.08)", color: "#4ade80", border: "1px solid rgba(34,197,94,0.3)" }}>{t("a_profitPrice", { v: profit.toFixed(2) })}</div>
                <div className="rounded-md px-2 py-1.5 text-center text-[11px] font-bold" style={{ background: "rgba(245,158,11,0.08)", color: "#f59e0b", border: "1px solid rgba(245,158,11,0.35)" }}>{t("a_sellPrice", { v: sell.toFixed(2) })}</div>
              </div>
              <div className="flex items-center gap-2 mt-3">
                <button type="button" onClick={() => setKeysFor({ plan: p, title: t("a_keysTitle", { label: p.label }) })} className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-md text-[11px] font-black uppercase tracking-widest" style={{ background: "rgba(74,222,128,0.08)", color: "#4ade80", border: "1px solid rgba(74,222,128,0.3)" }}>
                  <Key className="w-3.5 h-3.5" /> {t("a_keysBtn")}
                </button>

                <button type="button" onClick={() => setEditPlan(p)} className="h-9 w-9 rounded-md flex items-center justify-center" style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}>
                  <Pencil className="w-4 h-4 text-gray-300" />
                </button>
                <button type="button" onClick={() => remove(p.id)} className="h-9 w-9 rounded-md flex items-center justify-center" style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.25)" }}>
                  <Trash2 className="w-4 h-4 text-red-400" />
                </button>
              </div>
            </div>
          );
        })}
        {plans.length === 0 && <div className="text-center py-4 text-[11px] text-gray-500">{t("a_noVariants")}</div>}
      </div>
      {keysFor && (
        <Modal onClose={() => setKeysFor(null)} title={keysFor.title}>
          <KeysEditor
            keys={keysFor.plan.keys}
            onSave={(newKeys) => {
              update(keysFor.plan.id, { keys: newKeys, stock: newKeys.length });
              setKeysFor(null);
            }}
          />
        </Modal>
      )}
      {editPlan && (
        <Modal onClose={() => setEditPlan(null)} title={t("a_editVariant")}>
          <VariantForm
            value={editPlan}
            onSave={(v) => {
              update(v.id, v);
              setEditPlan(null);
            }}
            onCancel={() => setEditPlan(null)}
          />
        </Modal>
      )}
    </div>
  );
}

function VariantForm({ value, onSave, onCancel }: { value: Plan; onSave: (p: Plan) => void; onCancel: () => void }) {
  const t = useT();
  const [days, setDays] = useState(String(value.durationDays || 1));

  const [cost, setCost] = useState(String(value.costPrice));
  const [profit, setProfit] = useState(String(+(value.resellerPrice - value.costPrice).toFixed(2)));
  const dN = parseInt(days) || 1;
  const cN = parseFloat(cost) || 0;
  const pN = parseFloat(profit) || 0;
  const sell = +(cN + pN).toFixed(2);
  const save = () => {
    onSave({
      ...value,
      durationDays: dN,
      label: `${dN} ${dN === 1 ? "Day" : "Days"}`,
      costPrice: cN,
      resellerPrice: sell,
    });
  };
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-semibold mb-1.5 text-gray-200">{t("a_durationDays")} <span className="text-amber-400">*</span></label>
        <input type="number" min={1} value={days} onChange={(e) => setDays(e.target.value)}
          className="w-full h-12 px-4 rounded-xl text-sm outline-none"
          style={{ background: "#0d1117", border: "1.5px solid rgba(245,158,11,0.5)", color: "#e2e8f0" }} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="flex items-center gap-1.5 text-xs font-semibold mb-1.5 text-gray-200"><span className="h-2 w-2 rounded-full" style={{ background: "#f87171" }} /> {t("a_costDollar")} <span className="text-amber-400">*</span></label>
          <input type="number" step="0.01" value={cost} onChange={(e) => setCost(e.target.value)}
            className="w-full h-12 px-4 rounded-xl text-sm outline-none"
            style={{ background: "#0d1117", border: "1.5px solid rgba(255,255,255,0.1)", color: "#e2e8f0" }} />
          <div className="text-[11px] text-gray-500 mt-1">{t("a_purchaseCost")}</div>
        </div>
        <div>
          <label className="flex items-center gap-1.5 text-xs font-semibold mb-1.5 text-gray-200"><span className="h-2 w-2 rounded-full" style={{ background: "#4ade80" }} /> {t("a_profitDollar")} <span className="text-amber-400">*</span></label>
          <input type="number" step="0.01" value={profit} onChange={(e) => setProfit(e.target.value)}
            className="w-full h-12 px-4 rounded-xl text-sm outline-none"
            style={{ background: "#0d1117", border: "1.5px solid rgba(255,255,255,0.1)", color: "#e2e8f0" }} />
          <div className="text-[11px] text-gray-500 mt-1">{t("a_yourMargin")}</div>
        </div>
      </div>
      <div className="rounded-xl p-3 flex items-center justify-between" style={{ background: "rgba(245,158,11,0.05)", border: "1px dashed rgba(245,158,11,0.5)" }}>
        <div>
          <div className="text-[10px] font-black uppercase tracking-widest text-gray-400">{t("a_resellerWillSee")}</div>
          <div className="text-[11px] text-gray-400">{t("a_costProfitTotal")}</div>
        </div>
        <div className="text-2xl font-black" style={{ color: "#f59e0b" }}>${sell.toFixed(2)}</div>
      </div>
      <button onClick={save} className="w-full h-12 rounded-xl text-sm font-black tracking-tight" style={goldBtn}>
        {t("a_saveChanges")}
      </button>
      <button onClick={onCancel} className="w-full h-12 rounded-xl text-sm font-semibold text-gray-300" style={{ background: "transparent", border: "1px solid rgba(255,255,255,0.15)" }}>
        {t("a_cancel")}
      </button>
    </div>
  );
}


function KeysEditor({ keys, onSave }: { keys: string[]; onSave: (k: string[]) => void }) {
  const t = useT();
  const [text, setText] = useState(keys.join("\n"));
  const parsed = text.split("\n").map((s) => s.trim()).filter(Boolean);
  return (
    <div className="space-y-3">
      <div className="text-[11px] text-gray-400">{t("a_pasteKeys")}</div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={12}
        placeholder={"KEY-AAAA-BBBB-CCCC\nKEY-DDDD-EEEE-FFFF"}
        className="w-full px-3 py-2 rounded-xl text-xs font-mono outline-none resize-y"
        style={{ background: "#0d1117", border: "1.5px solid rgba(255,255,255,0.1)", color: "#e2e8f0" }}
      />
      <div className="flex items-center justify-between text-[11px] text-gray-500">
        <span>{t(parsed.length === 1 ? "a_keyCount" : "a_keyCountPlural", { n: parsed.length })}</span>
        <button type="button" onClick={() => setText("")} className="text-red-400 font-bold uppercase tracking-widest">{t("a_clear")}</button>
      </div>
      <button onClick={() => onSave(parsed)} className="w-full h-11 rounded-xl text-xs font-black uppercase tracking-widest" style={goldBtn}>
        {t("a_saveKeys")}

      </button>
    </div>
  );
}

function MiniInput({ label, type = "text", value, onChange }: { label: string; type?: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full h-9 px-2 rounded-md text-xs outline-none"
        style={{ background: "#0d1117", border: "1px solid rgba(255,255,255,0.1)", color: "#e2e8f0" }}
      />
    </div>
  );
}

function ResellersTab() {
  const t = useT();
  const resellers = useDemo((s) => s.resellers);

  const [edit, setEdit] = useState<Reseller | null>(null);
  const [view, setView] = useState<Reseller | null>(null);
  const blank = (): Reseller => ({ id: 0, username: "", email: "", password: "1234", balance: 0, parentId: null, canCreateSubseller: false, hiddenProductIds: [], hidePrices: false, priceOverrides: {} });

  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <div className="text-sm text-gray-400">{t("a_resellersCount", { n: resellers.length })}</div>
        <button onClick={() => setEdit(blank())} className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-black uppercase tracking-widest" style={goldBtn}>
          <Plus className="w-3.5 h-3.5" /> {t("a_addReseller")}
        </button>

      </div>

      <div className="space-y-2">
        {resellers.map((r) => (
          <div key={r.id} className="rounded-xl p-3 flex items-center justify-between gap-3" style={surface as React.CSSProperties}>
            <button type="button" onClick={() => setView(r)} className="min-w-0 text-left flex-1">
              <div className="text-sm font-bold text-white truncate">{r.username} {r.parentId && <span className="text-[10px] text-gray-500 ml-1">{t("a_subOf", { n: r.parentId })}</span>}</div>
              <div className="text-xs text-gray-500">{r.email} · {r.canCreateSubseller ? t("a_canCreateSubs") : t("a_single")}</div>
              <div className="text-[10px] text-[#00d4aa] uppercase tracking-widest mt-0.5">{t("a_viewActivity")}</div>

            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  const amt = parseFloat(prompt(t("a_topUpAmount", { name: r.username })) ?? "0");
                  if (!amt) return;
                  setState((s) => ({
                    ...s,
                    resellers: s.resellers.map((x) => x.id === r.id ? { ...x, balance: +(x.balance + amt).toFixed(2) } : x),
                    txns: [{ id: nextId(), resellerId: r.id, type: "credit" as const, amount: amt, note: "Top-up by admin", createdAt: new Date().toISOString() }, ...s.txns],
                  }));
                }}
                className="text-xs font-bold px-3 h-9 rounded-lg" style={{ background: "rgba(96,165,250,0.1)", color: "#60a5fa", border: "1px solid rgba(96,165,250,0.25)" }}
              >
                {fmt(r.balance)} · {t("a_topUp")}
              </button>
              <button onClick={() => setEdit(r)} className="h-9 w-9 rounded-lg flex items-center justify-center" style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
                <Pencil className="w-4 h-4 text-gray-300" />
              </button>
              <button
                onClick={() => { if (confirm(t("a_confirmDelete", { name: r.username }))) setState((s) => ({ ...s, resellers: s.resellers.filter((x) => x.id !== r.id) })); }}
                className="h-9 w-9 rounded-lg flex items-center justify-center" style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.25)" }}
              >
                <Trash2 className="w-4 h-4 text-red-400" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {edit && (
        <Modal onClose={() => setEdit(null)} title={edit.id ? t("a_editReseller") : t("a_addReseller")}>
          <ResellerForm
            value={edit}
            onSave={(v) => {
              setState((s) => v.id
                ? { ...s, resellers: s.resellers.map((x) => x.id === v.id ? v : x) }
                : { ...s, resellers: [...s.resellers, { ...v, id: nextId() }] });
              setEdit(null);
            }}
          />
        </Modal>
      )}
      {view && (
        <Modal onClose={() => setView(null)} title={t("a_activity", { name: view.username })}>
          <ResellerActivity reseller={view} />
        </Modal>
      )}
    </>
  );
}

function ResellerActivity({ reseller }: { reseller: Reseller }) {
  const t = useT();
  const td = useTData();
  const orders = useDemo((s) => s.orders);
  const txns = useDemo((s) => s.txns);
  const [q, setQ] = useState("");
  const myOrders = orders
    .filter((o) => o.resellerId === reseller.id)
    .filter((o) => {
      const s = q.trim().toLowerCase();
      if (!s) return true;
      return o.productName.toLowerCase().includes(s) || o.key.toLowerCase().includes(s);
    })
    .sort((a, b) => b.id - a.id);
  const balanceTxns = txns
    .filter((tx) => tx.resellerId === reseller.id && tx.type === "credit" && tx.note.toLowerCase().includes("top-up"))
    .sort((a, b) => b.id - a.id);
  return (
    <div className="space-y-4">
      <div>
        <div className="text-[11px] font-black uppercase tracking-widest text-gray-400 mb-2">{t("a_balanceTopups")}</div>
        <div className="space-y-1.5 max-h-40 overflow-y-auto">
          {balanceTxns.map((tx) => (
            <div key={tx.id} className="flex items-center justify-between rounded-lg p-2" style={{ background: "#0d1117", border: "1px solid rgba(255,255,255,0.05)" }}>
              <div className="text-[11px] text-gray-400">{fmtDate(tx.createdAt)}</div>
              <div className="text-xs font-bold" style={{ color: "#00d4aa" }}>+{fmt(tx.amount)}</div>
            </div>
          ))}
          {balanceTxns.length === 0 && <div className="text-center py-2 text-[11px] text-gray-500">{t("a_noTopups")}</div>}
        </div>
      </div>
      <div>
        <div className="text-[11px] font-black uppercase tracking-widest text-gray-400 mb-2">{t("a_orders")}</div>
        <input
          placeholder={t("a_searchOrdersShort")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="w-full h-9 px-3 rounded-lg text-xs outline-none mb-2"
          style={{ background: "#0d1117", border: "1px solid rgba(255,255,255,0.1)", color: "#e2e8f0" }}
        />
        <div className="space-y-1.5 max-h-72 overflow-y-auto">
          {myOrders.map((o) => (
            <div key={o.id} className="rounded-lg p-2" style={{ background: "#0d1117", border: "1px solid rgba(255,255,255,0.05)" }}>
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold text-white truncate">{td(o.productName)} · {o.durationDays}d</div>
                <div className="text-xs font-bold" style={{ color: "#00d4aa" }}>{fmt(o.price)}</div>
              </div>
              <div className="text-[10px] text-gray-500 mt-0.5">{fmtDate(o.createdAt)}</div>
              <code className="text-[10px] text-gray-400">{o.key}</code>
            </div>
          ))}
          {myOrders.length === 0 && <div className="text-center py-2 text-[11px] text-gray-500">{t("a_noOrders")}</div>}

        </div>
      </div>
    </div>
  );
}

function ResellerForm({ value, onSave }: { value: Reseller; onSave: (r: Reseller) => void }) {
  const t = useT();
  const td = useTData();
  const [v, setV] = useState(value);
  const products = useDemo((s) => s.products);

  const upd = <K extends keyof Reseller>(k: K, val: Reseller[K]) => setV((x) => ({ ...x, [k]: val }));
  const hidden = new Set(v.hiddenProductIds ?? []);
  const overrides = v.priceOverrides ?? {};
  const toggleHide = (pid: number) => {
    const next = new Set(hidden);
    if (next.has(pid)) next.delete(pid); else next.add(pid);
    upd("hiddenProductIds", Array.from(next));
  };
  const setOverride = (planId: number, raw: string) => {
    const next = { ...overrides };
    const num = parseFloat(raw);
    if (!raw || isNaN(num)) delete next[String(planId)];
    else next[String(planId)] = num;
    upd("priceOverrides", next);
  };
  return (
    <div className="space-y-3">
      <Input label={t("a_username")} value={v.username} onChange={(x) => upd("username", x)} />
      <Input label={t("a_email")} type="email" value={v.email} onChange={(x) => upd("email", x)} />
      <Input label={t("a_password")} value={v.password} onChange={(x) => upd("password", x)} />
      <Input label={t("a_balance")} type="number" value={String(v.balance)} onChange={(x) => upd("balance", parseFloat(x) || 0)} />
      <label className="flex items-center gap-2 cursor-pointer text-sm text-gray-300">
        <input type="checkbox" checked={v.canCreateSubseller} onChange={(e) => upd("canCreateSubseller", e.target.checked)} />
        {t("a_allowSubs")}
      </label>
      <label className="flex items-center gap-2 cursor-pointer text-sm text-gray-300">
        <input type="checkbox" checked={!!v.hidePrices} onChange={(e) => upd("hidePrices", e.target.checked)} />
        {t("a_hidePrices")}
      </label>

      <div className="rounded-xl p-3" style={{ background: "#0d1117", border: "1px solid rgba(255,255,255,0.08)" }}>
        <div className="text-[11px] font-black uppercase tracking-widest text-gray-400 mb-2">{t("a_perProduct")}</div>
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {products.map((p) => {
            const isHidden = hidden.has(p.id);
            return (
              <div key={p.id} className="rounded-lg p-2" style={{ background: "#161a22", border: "1px solid rgba(255,255,255,0.05)" }}>
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span className="text-xs font-bold text-white truncate">{td(p.name)}</span>
                  <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-gray-400">
                    <input type="checkbox" checked={isHidden} onChange={() => toggleHide(p.id)} />
                    {t("a_hide")}
                  </span>
                </label>
                {!isHidden && p.plans.length > 0 && (
                  <div className="mt-2 space-y-1.5">
                    {p.plans.map((pl) => (
                      <div key={pl.id} className="grid grid-cols-[1fr_auto_auto] items-center gap-2">
                        <span className="text-[11px] text-gray-400">{pl.label}</span>
                        <span className="text-[10px] text-gray-500">{t("a_default", { v: fmt(pl.resellerPrice) })}</span>
                        <input
                          type="number"
                          step="0.01"
                          placeholder={t("a_customPlaceholder")}
                          value={overrides[String(pl.id)] !== undefined ? String(overrides[String(pl.id)]) : ""}
                          onChange={(e) => setOverride(pl.id, e.target.value)}
                          className="w-24 h-8 px-2 rounded-md text-xs outline-none"
                          style={{ background: "#0d1117", border: "1px solid rgba(255,255,255,0.1)", color: "#e2e8f0" }}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {products.length === 0 && <div className="text-center py-3 text-[11px] text-gray-500">{t("a_noProductsYet")}</div>}
        </div>
        <div className="text-[10px] text-gray-500 mt-2">{t("a_leaveCustomEmpty")}</div>
      </div>

      <button onClick={() => onSave(v)} className="w-full h-11 rounded-xl text-xs font-black uppercase tracking-widest" style={goldBtn}>{t("a_save")}</button>
    </div>
  );
}


function AnnouncementsTab() {
  const t = useT();
  const anns = useDemo((s) => s.announcements);

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const add = () => {
    if (!title.trim()) return;
    setState((s) => ({
      ...s,
      announcements: [{ id: nextId(), title, body, createdAt: new Date().toISOString(), active: true }, ...s.announcements],
    }));
    setTitle("");
    setBody("");
  };
  return (
    <>
      <div className="rounded-2xl p-4 mb-4" style={surface as React.CSSProperties}>
        <h2 className="text-xs font-black uppercase tracking-widest text-gray-400 mb-3">{t("a_newAnnouncement")}</h2>
        <div className="space-y-3">
          <Input label={t("a_title")} value={title} onChange={setTitle} />
          <div>
            <label className="block text-xs font-semibold mb-1.5" style={{ color: "#a0aec0" }}>{t("a_body")}</label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={3}
              className="w-full px-4 py-3 rounded-xl text-sm outline-none"
              style={{ background: "#0d1117", border: "1.5px solid rgba(255,255,255,0.1)", color: "#e2e8f0" }}
            />
          </div>
          <button onClick={add} className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl text-xs font-black uppercase tracking-widest" style={goldBtn}>
            <Plus className="w-3.5 h-3.5" /> {t("a_publish")}
          </button>

        </div>
      </div>

      <div className="space-y-2">
        {anns.map((a) => (
          <div key={a.id} className="rounded-xl p-3 flex items-start justify-between gap-3" style={surface as React.CSSProperties}>
            <div className="min-w-0">
              <div className="text-sm font-bold text-white">{a.title}</div>
              <div className="text-xs text-gray-400 mt-1">{a.body}</div>
              <div className="text-[10px] text-gray-500 mt-2">{fmtDate(a.createdAt)} · {a.active ? t("a_active") : t("a_hidden")}</div>
            </div>
            <div className="flex gap-1">
              <button
                onClick={() => setState((s) => ({ ...s, announcements: s.announcements.map((x) => x.id === a.id ? { ...x, active: !x.active } : x) }))}
                className="text-[10px] font-bold px-2 h-7 rounded-lg uppercase tracking-widest"
                style={{ background: "rgba(0,212,170,0.1)", color: "#00d4aa", border: "1px solid rgba(0,212,170,0.25)" }}
              >
                {a.active ? t("a_hide") : t("a_show")}
              </button>

              <button
                onClick={() => setState((s) => ({ ...s, announcements: s.announcements.filter((x) => x.id !== a.id) }))}
                className="h-7 w-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.25)" }}
              >
                <Trash2 className="w-3.5 h-3.5 text-red-400" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function SettingsTab() {
  const creds = useDemo((s) => s.adminCreds);
  const [email, setEmail] = useState(creds.email);
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const saveEmail = () => {
    const e = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) {
      setMsg({ kind: "err", text: "Enter a valid email address." });
      return;
    }
    setState((s) => ({ ...s, adminCreds: { ...s.adminCreds, email: e } }));
    setMsg({ kind: "ok", text: "Admin email updated." });
  };

  const savePassword = () => {
    if (currentPw !== creds.password) {
      setMsg({ kind: "err", text: "Current password is incorrect." });
      return;
    }
    if (newPw.length < 4) {
      setMsg({ kind: "err", text: "New password must be at least 4 characters." });
      return;
    }
    if (newPw !== confirmPw) {
      setMsg({ kind: "err", text: "New password and confirmation do not match." });
      return;
    }
    setState((s) => ({ ...s, adminCreds: { ...s.adminCreds, password: newPw } }));
    setCurrentPw("");
    setNewPw("");
    setConfirmPw("");
    setMsg({ kind: "ok", text: "Admin password updated." });
  };

  return (
    <div className="space-y-4 max-w-xl">
      <div className="rounded-2xl p-4" style={surface as React.CSSProperties}>
        <h2 className="text-xs font-black uppercase tracking-widest text-gray-400 mb-3">Admin Email</h2>
        <div className="space-y-3">
          <Input label="Email" type="email" value={email} onChange={setEmail} />
          <button onClick={saveEmail} className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl text-xs font-black uppercase tracking-widest" style={goldBtn}>
            <Check className="w-3.5 h-3.5" /> Update Email
          </button>
        </div>
      </div>

      <div className="rounded-2xl p-4" style={surface as React.CSSProperties}>
        <h2 className="text-xs font-black uppercase tracking-widest text-gray-400 mb-3">Change Password</h2>
        <div className="space-y-3">
          <Input label="Current Password" type="password" value={currentPw} onChange={setCurrentPw} />
          <Input label="New Password" type="password" value={newPw} onChange={setNewPw} />
          <Input label="Confirm New Password" type="password" value={confirmPw} onChange={setConfirmPw} />
          <button onClick={savePassword} className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl text-xs font-black uppercase tracking-widest" style={goldBtn}>
            <Check className="w-3.5 h-3.5" /> Update Password
          </button>
        </div>
      </div>

      {msg && (
        <div
          className="text-xs font-semibold p-3 rounded-xl"
          style={
            msg.kind === "ok"
              ? { background: "rgba(0,212,170,0.1)", color: "#00d4aa", border: "1px solid rgba(0,212,170,0.25)" }
              : { background: "rgba(239,68,68,0.1)", color: "#fca5a5", border: "1px solid rgba(239,68,68,0.25)" }
          }
        >
          {msg.text}
        </div>
      )}

      <div className="text-[11px] text-gray-500">
        Current admin email: <span className="text-gray-300 font-mono">{creds.email}</span>
      </div>
    </div>
  );
}

function Input({ label, type = "text", value, onChange }: { label: string; type?: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="block text-xs font-semibold mb-1.5" style={{ color: "#a0aec0" }}>{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full h-11 px-4 rounded-xl text-sm outline-none"
        style={{ background: "#0d1117", border: "1.5px solid rgba(255,255,255,0.1)", color: "#e2e8f0" }}
      />
    </div>
  );
}

function Modal({ children, onClose, title }: { children: React.ReactNode; onClose: () => void; title: string }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div className="rounded-2xl w-full max-w-md p-5 max-h-[90vh] overflow-y-auto relative" style={{ background: "#161a22", border: "1px solid rgba(255,255,255,0.08)" }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4 sticky top-0 z-10 -mx-5 -mt-5 px-5 pt-5 pb-3" style={{ background: "#161a22", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
          <h2 className="text-sm font-black uppercase tracking-widest text-white">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="h-9 w-9 rounded-lg flex items-center justify-center text-gray-300 hover:text-white" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}><X className="w-4 h-4" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
