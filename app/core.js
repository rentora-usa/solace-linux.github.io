// Shared runtime for the Solace community pages: Supabase client, auth,
// account chip in the nav, markdown rendering, and small DOM helpers.
import { SUPABASE_URL, SUPABASE_ANON_KEY, GITHUB_AUTH } from "./config.js";

export const configured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

let supabase = null;
if (configured) {
  const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
  supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: true, detectSessionInUrl: true, flowType: "pkce" },
  });
}
export { supabase };

// ------------------------------------------------------------------ markdown
let mdLib = null;
async function md() {
  if (!mdLib) {
    const [{ marked }, { default: DOMPurify }] = await Promise.all([
      import("https://esm.sh/marked@15"),
      import("https://esm.sh/dompurify@3"),
    ]);
    marked.setOptions({ gfm: true, breaks: false });
    mdLib = { marked, DOMPurify };
  }
  return mdLib;
}
/** Markdown → sanitised HTML. Safe for user-written content. */
export async function renderMarkdown(text) {
  const { marked, DOMPurify } = await md();
  const html = DOMPurify.sanitize(marked.parse(text || ""), {
    FORBID_TAGS: ["style", "iframe", "form", "input"],
    FORBID_ATTR: ["style"],
  });
  const tpl = document.createElement("template");
  tpl.innerHTML = html;
  tpl.content.querySelectorAll("a[href]").forEach((a) => {
    if (/^https?:/i.test(a.getAttribute("href"))) {
      a.target = "_blank";
      a.rel = "noopener noreferrer nofollow ugc";
    }
  });
  return tpl.innerHTML;
}

// ------------------------------------------------------------------ helpers
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/** Build an element: h("a", { href, class: "x", onclick }, "text", child) */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "html") el.innerHTML = v;
    else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
    else if (k === "dataset") Object.assign(el.dataset, v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function fmtDate(iso, opts = { month: "short", day: "numeric", year: "numeric" }) {
  return iso ? new Date(iso).toLocaleDateString(undefined, opts) : "";
}
export function timeAgo(iso) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  const steps = [[60, "second"], [60, "minute"], [24, "hour"], [7, "day"], [4.35, "week"], [12, "month"], [Infinity, "year"]];
  let v = s;
  for (const [n, unit] of steps) {
    if (Math.abs(v) < n) {
      const r = Math.max(1, Math.round(v));
      return s < 45 ? "just now" : `${r} ${unit}${r === 1 ? "" : "s"} ago`;
    }
    v /= n;
  }
}
export function readingTime(text) {
  return Math.max(1, Math.round((text || "").split(/\s+/).length / 220)) + " min read";
}
export function slugify(title) {
  const base = title.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 70) || "post";
  return `${base}-${Math.random().toString(36).slice(2, 7)}`;
}
export function param(name) {
  return new URLSearchParams(location.search).get(name);
}
export function initials(name) {
  return (name || "?").trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}
export function avatar(profile, size = 32) {
  const name = profile?.display_name || profile?.username || "?";
  let hue = 0;
  for (const ch of name) hue = (hue * 31 + ch.charCodeAt(0)) % 360;
  return h("span", { class: "c-avatar", style: `--h:${hue};--s:${size}px`, "aria-hidden": "true" }, initials(name));
}
export function displayName(p) {
  return p?.display_name || (p?.username ? "@" + p.username : "Solace member");
}

/** Toast message in the corner. kind: "ok" | "err" */
export function toast(message, kind = "ok") {
  let host = $(".c-toasts");
  if (!host) host = document.body.appendChild(h("div", { class: "c-toasts", role: "status", "aria-live": "polite" }));
  const t = h("div", { class: `c-toast ${kind}` }, message);
  host.append(t);
  setTimeout(() => t.classList.add("out"), 3800);
  setTimeout(() => t.remove(), 4300);
}

/** Show a friendly placeholder when Supabase isn't connected yet. */
export function notConfiguredNotice(what) {
  return h("div", { class: "c-empty" },
    h("strong", {}, `${what} is almost ready.`),
    h("p", {}, "The community backend hasn't been connected yet. Check back soon. In the meantime, the help center works fully offline."),
    h("a", { class: "btn-ghost", href: "help.html" }, "Browse the help center"));
}

export function friendlyError(err) {
  const m = err?.message || String(err);
  if (/JWT|session/i.test(m)) return "Your session expired. Please sign in again.";
  if (/violates check constraint/i.test(m)) return "Something in the form is too short or too long. Please check and try again.";
  if (/duplicate key/i.test(m)) return "That name is already taken.";
  if (/Failed to fetch|NetworkError/i.test(m)) return "Couldn't reach the server. Check your connection.";
  return m;
}

// ------------------------------------------------------------------ auth
let cachedProfile;
export async function session() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session;
}
export async function currentUser() {
  return (await session())?.user ?? null;
}
export async function currentProfile(force = false) {
  if (!supabase) return null;
  if (cachedProfile !== undefined && !force) return cachedProfile;
  const user = await currentUser();
  if (!user) return (cachedProfile = null);
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  cachedProfile = data ? { ...data, email: user.email } : { id: user.id, email: user.email, role: "member" };
  return cachedProfile;
}
export const isStaff = (p) => p && (p.role === "admin" || p.role === "moderator");

export function signInUrl() {
  return `account.html?next=${encodeURIComponent(location.pathname.split("/").pop() + location.search + location.hash)}`;
}

export async function sendMagicLink(email, next) {
  const redirect = new URL(next || "account.html", location.href).href;
  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect } });
  if (error) throw error;
}
export async function signInWithGitHub(next) {
  const redirect = new URL(next || "account.html", location.href).href;
  const { error } = await supabase.auth.signInWithOAuth({ provider: "github", options: { redirectTo: redirect } });
  if (error) throw error;
}
export async function signOut() {
  await supabase?.auth.signOut();
  cachedProfile = null;
  location.reload();
}
export { GITHUB_AUTH };

// ------------------------------------------------------------------ nav account chip
async function mountAccountChip() {
  const actions = $(".nav-actions");
  if (!actions || $(".c-account", actions)) return;
  const chip = h("div", { class: "c-account" });
  actions.insertBefore(chip, actions.querySelector(".btn-primary"));
  if (!configured) return;

  const p = await currentProfile();
  if (!p) {
    chip.append(h("a", { class: "c-signin", href: signInUrl() }, "Sign in"));
    return;
  }
  const menu = h("div", { class: "c-menu", role: "menu" },
    h("div", { class: "c-menu-head" }, h("strong", {}, displayName(p)), h("span", {}, p.email || "")),
    h("a", { href: "account.html", role: "menuitem" }, "Account"),
    h("a", { href: "write.html", role: "menuitem" }, "Write a post"),
    h("a", { href: "support.html#my-tickets", role: "menuitem" }, "My tickets"),
    isStaff(p) ? h("a", { href: "support.html#staff", role: "menuitem" }, "Staff: tickets") : null,
    isStaff(p) ? h("a", { href: "blog.html#review", role: "menuitem" }, "Staff: review posts") : null,
    h("button", { type: "button", role: "menuitem", onclick: signOut }, "Sign out"));
  const btn = h("button", { class: "c-avatar-btn", type: "button", "aria-haspopup": "true", "aria-label": "Account menu", onclick: (e) => { e.stopPropagation(); chip.classList.toggle("is-open"); } }, avatar(p, 30));
  chip.append(btn, menu);
  document.addEventListener("click", () => chip.classList.remove("is-open"));
}

// Reveal any .reveal elements added after script.js ran its observer.
export function revealNow(root = document) {
  $$(".reveal:not(.is-visible)", root).forEach((el) => el.classList.add("is-visible"));
}

mountAccountChip();
supabase?.auth.onAuthStateChange((event) => {
  if (event === "SIGNED_IN" || event === "SIGNED_OUT") cachedProfile = undefined;
});
