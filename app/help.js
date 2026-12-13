// Help center: category grid + instant search on the home view; article view with sidebar and feedback.
import { categories, articles } from "./help-articles.js";
import { supabase, configured, h, $, renderMarkdown, toast, param } from "./core.js";

const home = $("#helpHome");
const view = $("#helpArticle");
const searchInput = $("#helpSearch");
const results = $("#helpResults");

const bySlug = Object.fromEntries(articles.map((a) => [a.slug, a]));
const catById = Object.fromEntries(categories.map((c) => [c.id, c]));
const plain = (md) => md.replace(/```[\s\S]*?```/g, " ").replace(/<[^>]+>/g, " ").replace(/[#>*_`|\[\]()]/g, " ").replace(/\s+/g, " ");
const index = articles.map((a) => ({ a, title: a.title.toLowerCase(), summary: a.summary.toLowerCase(), text: plain(a.body).toLowerCase() }));

// ------------------------------------------------------------------ search
function search(q) {
  const terms = q.toLowerCase().split(/\s+/).filter((t) => t.length > 1);
  if (!terms.length) return [];
  return index
    .map((d) => {
      let s = 0;
      for (const t of terms) {
        if (d.title.includes(t)) s += 10;
        if (d.summary.includes(t)) s += 4;
        const n = d.text.split(t).length - 1;
        if (n) s += Math.min(n, 5);
        else if (!d.title.includes(t) && !d.summary.includes(t)) return null; // every term must appear somewhere
      }
      return { a: d.a, s, snippet: snippet(d.a, terms) };
    })
    .filter(Boolean)
    .sort((x, y) => y.s - x.s)
    .slice(0, 8);
}
function snippet(a, terms) {
  const text = plain(a.body);
  const i = Math.max(0, text.toLowerCase().indexOf(terms[0]));
  return (i > 40 ? "…" : "") + text.slice(Math.max(0, i - 40), i + 120).trim() + "…";
}
function highlight(text, q) {
  const terms = q.split(/\s+/).filter((t) => t.length > 1).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!terms.length) return [text];
  const parts = text.split(new RegExp(`(${terms.join("|")})`, "ig"));
  return parts.map((p, i) => (i % 2 ? h("mark", {}, p) : p));
}

function renderResults() {
  const q = searchInput.value.trim();
  if (!q) { results.replaceChildren(); return; }
  const hits = search(q);
  results.replaceChildren(...(hits.length
    ? hits.map(({ a, snippet }) => h("a", { class: "c-result", href: `?a=${a.slug}` },
        h("strong", {}, ...highlight(a.title, q)),
        h("span", {}, catById[a.category].title, " · ", ...highlight(snippet, q))))
    : [h("div", { class: "c-result" }, h("strong", {}, "No articles match."), h("span", {}, "Try different words, or ", h("a", { href: "support.html", style: "color:var(--accent)" }, "ask the team"), "."))]));
}

// ------------------------------------------------------------------ home
function renderHome() {
  $("#helpCats").replaceChildren(...categories.map((c) => {
    const list = articles.filter((a) => a.category === c.id);
    return h("div", { class: "c-cat", id: `cat-${c.id}` },
      h("div", { class: "c-cat-icon", "aria-hidden": "true" }, c.icon),
      h("h3", {}, c.title),
      h("p", {}, c.blurb),
      h("ul", {}, list.map((a) => h("li", {}, h("a", { href: `?a=${a.slug}` }, a.title)))),
      h("span", { class: "count" }, `${list.length} articles`));
  }));
  searchInput.addEventListener("input", renderResults);
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && document.activeElement !== searchInput && !view.contains(document.activeElement)) {
      e.preventDefault(); searchInput.focus();
    }
  });
  const q = param("q");
  if (q) { searchInput.value = q; renderResults(); }
}

// ------------------------------------------------------------------ article
async function renderArticle(a) {
  home.hidden = true;
  view.hidden = false;
  document.title = `${a.title} — Solace Help`;
  const cat = catById[a.category];
  const siblings = articles.filter((x) => x.category === a.category);
  const i = siblings.indexOf(a);
  const nextA = siblings[i + 1];

  const side = h("aside", { class: "c-help-side" },
    ...categories.map((c) => h("div", {},
      h("h4", {}, c.title),
      ...articles.filter((x) => x.category === c.id).map((x) => h("a", { href: `?a=${x.slug}`, class: x === a ? "is-active" : null }, x.title)))));

  const feedback = h("div", { class: "c-feedback" });
  const voted = localStorage.getItem(`help-vote-${a.slug}`);
  function thanks(msg) { feedback.replaceChildren(h("strong", {}, msg)); }
  async function vote(helpful) {
    localStorage.setItem(`help-vote-${a.slug}`, helpful ? "up" : "down");
    if (configured) await supabase.from("help_feedback").insert({ article: a.slug, helpful });
    if (helpful) return thanks("Thanks! Glad it helped.");
    const ta = h("textarea", { class: "c-textarea", maxlength: 1000, placeholder: "What was missing or unclear? (optional)", style: "min-height:90px" });
    feedback.replaceChildren(
      h("strong", {}, "Sorry about that. What would have helped?"), ta,
      h("div", { class: "c-feedback-row" },
        h("button", { class: "btn-primary btn-sm", type: "button", onclick: async () => {
          if (configured && ta.value.trim()) await supabase.from("help_feedback").insert({ article: a.slug, helpful: false, comment: ta.value.trim() });
          thanks("Thanks, we'll use this to improve the article.");
        } }, "Send"),
        h("a", { class: "btn-ghost btn-sm", href: `support.html?topic=${encodeURIComponent(a.title)}` }, "Contact support instead")));
  }
  if (voted) thanks("Thanks for your feedback.");
  else feedback.replaceChildren(
    h("strong", {}, "Was this article helpful?"),
    h("div", { class: "c-feedback-row" },
      h("button", { class: "btn-ghost btn-sm", type: "button", onclick: () => vote(true) }, "👍 Yes"),
      h("button", { class: "btn-ghost btn-sm", type: "button", onclick: () => vote(false) }, "👎 No")));

  view.replaceChildren(h("div", { class: "c-help-layout" },
    side,
    h("article", {},
      h("div", { class: "breadcrumb" }, h("a", { href: "help.html" }, "Help center"), h("span", {}, "/"), h("a", { href: `help.html#cat-${cat.id}` }, cat.title)),
      h("h1", { style: "font-size:clamp(30px,4vw,42px);line-height:1.1;margin-bottom:12px" }, a.title),
      h("p", { class: "c-muted", style: "font-size:17px;margin-bottom:32px" }, a.summary),
      h("div", { class: "c-prose", html: await renderMarkdown(a.body) }),
      nextA ? h("a", { class: "c-result", href: `?a=${nextA.slug}`, style: "margin-top:36px" }, h("span", {}, "Next in ", cat.title), h("strong", {}, nextA.title + " →")) : null,
      feedback)));
  window.scrollTo(0, 0);
}

const slug = param("a");
if (slug && bySlug[slug]) renderArticle(bySlug[slug]);
else renderHome();
