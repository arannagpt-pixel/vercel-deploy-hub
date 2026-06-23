import { useSyncExternalStore } from "react";

export type Lang = "en" | "zh";

const STORAGE_KEY = "nmvip_lang";

let current: Lang =
  (typeof localStorage !== "undefined" && (localStorage.getItem(STORAGE_KEY) as Lang)) || "en";

const listeners = new Set<() => void>();

export function getLang(): Lang {
  return current;
}

export function setLang(l: Lang) {
  current = l;
  try {
    localStorage.setItem(STORAGE_KEY, l);
  } catch {}
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useLang(): Lang {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => "en" as Lang,
  );
}

type Dict = Record<string, string>;

const en: Dict = {
  logOut: "Log out",
  availableBalance: "Available Balance",
  liveStatus: "Live Status",
  updates: "Updates",
  subSellers: "Sub Sellers",
  deposits: "Deposits",
  products: "Products",
  orders: "Orders",
  searchProducts: "Search products...",
  download: "Download",
  outOfStock: "Out of stock",
  keysLeft: "{n} keys left",
  buyNow: "Buy Now",
  noPlans: "No plans yet.",
  noProducts: "No products found.",
  searchOrders: "Search by product name or key...",
  completed: "Completed",
  days: "days",
  duration1Day: "1 Day",
  durationDaysN: "{n} Days",

  noOrders: "No orders yet.",
  subSellerCount: "{n} sub-seller",
  subSellerCountPlural: "{n} sub-sellers",
  addSubSeller: "Add Sub-seller",
  topUp: "Top up",
  subSellerSales: "Sub-seller Sales",
  noSubSellers: "No sub-sellers yet.",
  noSubOrders: "No sub-seller orders.",
  noTxns: "No transactions yet.",
  confirmOrder: "Confirm Order",
  quantity: "Quantity",
  priceX: "Price × {n}",
  yourBalance: "Your Balance",
  cancel: "Cancel",
  buyKey: "Buy {n} Key",
  buyKeys: "Buy {n} Keys",
  orderComplete: "Order Complete",
  orderCompleteN: "Order Complete ({n} keys)",
  copyAll: "Copy All",
  done: "Done",
  announcements: "Announcements",
  noUpdates: "No updates.",
  st_safe: "Safe",
  st_on_process: "On Process",
  st_maintenance: "Maintenance",
  st_unsafe: "Unsafe",
  insufficient: "Insufficient balance. Contact admin to top up.",
  outOfStockAlert: "Out of stock.",
  purchaseSuccess: "Purchase successful — {n} key delivered",
  purchaseSuccessPlural: "Purchase successful — {n} keys delivered",
  keyCopied: "Key copied!",
  allKeysCopied: "All keys copied!",
  copyFailed: "Failed to copy",
  promptUsername: "Sub-seller username?",
  promptEmail: "Email?",
  promptPassword: "Password?",
  promptTopUp: "Top-up amount?",
  // admin
  a_overview: "Overview",
  a_orders: "Orders",
  a_products: "Products",
  a_resellers: "Resellers",
  a_updates: "Updates",
  a_totalProfit: "Total Profit",
  a_revenue: "Revenue",
  a_cost: "Cost",
  a_ordersCount: "Orders",
  a_recentOrders: "Recent Orders",
  a_topResellers: "Top Resellers (by balance)",
  a_noOrders: "No orders.",
  a_searchOrders: "Search by product name, key, or reseller...",
  a_costLabel: "cost {v}",
  a_profitPlus: "profit +{v}",
  a_productsCount: "{n} products",
  a_addProduct: "Add Product",
  a_variants: "{n} variants",
  a_keysN: "{n} keys",
  a_editProduct: "Edit Product",
  a_uploadLogo: "Upload logo",
  a_remove: "Remove",
  a_name: "Name",
  a_supportDevice: "Support Device",
  a_downloadUrl: "Download URL",
  a_status: "Status",
  a_save: "Save",
  a_durationVariants: "Duration Variants",
  a_addVariant: "Add Variant",
  a_keysAvailable: "{n} keys available",
  a_costPrice: "Cost ${v}",
  a_profitPrice: "Profit ${v}",
  a_sellPrice: "Sell ${v}",
  a_keysBtn: "Keys",
  a_noVariants: "No variants. Add one.",
  a_keysTitle: "Keys — {label}",
  a_editVariant: "Edit Variant",
  a_durationDays: "Duration (days)",
  a_costDollar: "Cost ($)",
  a_profitDollar: "Profit ($)",
  a_purchaseCost: "Your purchase cost",
  a_yourMargin: "Your margin / earning",
  a_resellerWillSee: "Reseller will see",
  a_costProfitTotal: "Cost + Profit = Total Sell Price",
  a_saveChanges: "Save Changes",
  a_cancel: "Cancel",
  a_pasteKeys: "Paste keys, one per line. Each key is sold once and removed from the pool after purchase.",
  a_keyCount: "{n} key",
  a_keyCountPlural: "{n} keys",
  a_clear: "Clear",
  a_saveKeys: "Save Keys",
  a_resellersCount: "{n} resellers",
  a_addReseller: "Add Reseller",
  a_subOf: "(sub of #{n})",
  a_canCreateSubs: "Can create subs",
  a_single: "Single",
  a_viewActivity: "View activity →",
  a_topUpAmount: "Top-up amount for {name}?",
  a_topUp: "Top up",
  a_editReseller: "Edit Reseller",
  a_activity: "{name} — Activity",
  a_balanceTopups: "Balance Top-ups",
  a_noTopups: "No top-ups yet.",
  a_searchOrdersShort: "Search by product name or key...",
  a_username: "Username",
  a_email: "Email",
  a_password: "Password",
  a_balance: "Balance",
  a_allowSubs: "Allow creating sub-sellers",
  a_hidePrices: "Hide prices from this reseller",
  a_perProduct: "Per-product Access & Pricing",
  a_hide: "Hide",
  a_default: "default {v}",
  a_customPlaceholder: "custom $",
  a_noProductsYet: "No products yet.",
  a_leaveCustomEmpty: "Leave custom $ empty to use default price.",
  a_newAnnouncement: "New Announcement",
  a_title: "Title",
  a_body: "Body",
  a_publish: "Publish",
  a_active: "ACTIVE",
  a_hidden: "HIDDEN",
  a_show: "Show",
  a_confirmDelete: "Delete {name}?",
};


const zh: Dict = {
  logOut: "退出登录",
  availableBalance: "可用余额",
  liveStatus: "实时状态",
  updates: "通知",
  subSellers: "子分销商",
  deposits: "充值",
  products: "产品",
  orders: "订单",
  searchProducts: "搜索产品...",
  download: "下载",
  outOfStock: "缺货",
  keysLeft: "剩余 {n} 个卡密",
  buyNow: "立即购买",
  noPlans: "暂无套餐。",
  noProducts: "未找到产品。",
  searchOrders: "按产品名或卡密搜索...",
  completed: "已完成",
  days: "天",
  duration1Day: "1 天",
  durationDaysN: "{n} 天",

  noOrders: "暂无订单。",
  subSellerCount: "{n} 个子分销商",
  subSellerCountPlural: "{n} 个子分销商",
  addSubSeller: "添加子分销商",
  topUp: "充值",
  subSellerSales: "子分销商销售",
  noSubSellers: "暂无子分销商。",
  noSubOrders: "暂无子分销商订单。",
  noTxns: "暂无交易记录。",
  confirmOrder: "确认订单",
  quantity: "数量",
  priceX: "单价 × {n}",
  yourBalance: "您的余额",
  cancel: "取消",
  buyKey: "购买 {n} 个卡密",
  buyKeys: "购买 {n} 个卡密",
  orderComplete: "订单完成",
  orderCompleteN: "订单完成（{n} 个卡密）",
  copyAll: "全部复制",
  done: "完成",
  announcements: "公告",
  noUpdates: "暂无更新。",
  st_safe: "安全",
  st_on_process: "处理中",
  st_maintenance: "维护中",
  st_unsafe: "不安全",
  insufficient: "余额不足，请联系管理员充值。",
  outOfStockAlert: "缺货。",
  purchaseSuccess: "购买成功 — 已发放 {n} 个卡密",
  purchaseSuccessPlural: "购买成功 — 已发放 {n} 个卡密",
  keyCopied: "卡密已复制！",
  allKeysCopied: "全部卡密已复制！",
  copyFailed: "复制失败",
  promptUsername: "子分销商用户名？",
  promptEmail: "邮箱？",
  promptPassword: "密码？",
  promptTopUp: "充值金额？",
};

const dicts: Record<Lang, Dict> = { en, zh };

function format(s: string, params?: Record<string, string | number>) {
  if (!params) return s;
  return s.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? ""));
}

export function tr(key: keyof typeof en, params?: Record<string, string | number>): string {
  const d = dicts[current];
  return format(d[key] ?? en[key] ?? key, params);
}

export function useT() {
  const lang = useLang();
  return (key: keyof typeof en, params?: Record<string, string | number>) => {
    const d = dicts[lang];
    return format(d[key] ?? en[key] ?? key, params);
  };
}

// Auto-translation of common admin-entered strings (product names, support devices, etc.)
// Keys are lowercased trimmed source strings.
const dataZhMap: Record<string, string> = {
  "android non root": "安卓 免Root",
  "android root": "安卓 Root",
  "android": "安卓",
  "ios non jailbreak": "iOS 免越狱",
  "ios jailbreak": "iOS 越狱",
  "ios": "iOS",
  "pc": "电脑",
  "windows": "Windows",
  "emulator": "模拟器",
  "mobile": "手机",
  "all device": "全部设备",
  "all devices": "全部设备",
  "zolo cheat": "佐罗辅助",
  "zolo": "佐罗",
  "cheat": "辅助",
  "vip": "VIP",
  "premium": "高级版",
  "standard": "标准版",
  "basic": "基础版",
};

export function translateData(s: string | undefined | null): string {
  if (!s) return "";
  if (current !== "zh") return s;
  const key = s.trim().toLowerCase();
  if (dataZhMap[key]) return dataZhMap[key];
  // Try word-by-word substitution (e.g. "Zolo Cheat Pro" → "佐罗 辅助 Pro")
  const parts = s.split(/(\s+)/);
  let changed = false;
  const out = parts.map((p) => {
    const k = p.trim().toLowerCase();
    if (k && dataZhMap[k]) { changed = true; return dataZhMap[k]; }
    return p;
  }).join("");
  return changed ? out : s;
}

export function useTData() {
  const lang = useLang();
  return (s: string | undefined | null) => {
    if (!s) return "";
    if (lang !== "zh") return s;
    const key = s.trim().toLowerCase();
    if (dataZhMap[key]) return dataZhMap[key];
    const parts = s.split(/(\s+)/);
    let changed = false;
    const out = parts.map((p) => {
      const k = p.trim().toLowerCase();
      if (k && dataZhMap[k]) { changed = true; return dataZhMap[k]; }
      return p;
    }).join("");
    return changed ? out : s;
  };
}

