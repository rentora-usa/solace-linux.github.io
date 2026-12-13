// Community blog index: featured post, tag filter, grid, and the staff review queue.
import { supabase, configured, h, $, fmtDate, readingTime, avatar, displayName, currentProfile, isStaff, toast, friendlyError, notConfiguredNotice, signInUrl } from "./core.js";

const list = $("#posts");
const filterbar = $("#tagFilter");
const writeBtn = $("#writeBtn");
let activeTag = new URLSearchParams(location.search).get("tag");

function postUrl(p) { return `post.html?slug=${encodeURIComponent(p.slug)}`; }

function byline(p) {
  return h("div", { class: "c-byline" },
    avatar(p.author, 26),
    h("strong", {}, displayName(p.author)),
    h("span", { class: "sep" }, "·"),
    h("span", {}, fmtDate(p.published_at)),
    h("span", { class: "sep" }, "·"),
    h("span", {}, readingTime(p.body)));
}

function featureCard(p) {
  return h("a", { class: "c-feature", href: postUrl(p) },
    h("div", { class: "c-feature-art" }, h("span", {}, "featured · " + (p.tags[0] || "community"))),
    h("div", { class: "c-feature-body" },
      h("div", { class: "c-tags" }, p.tags.map((t) => h("span", { class: "c-pill" }, "#" + t))),
      h("h2", {}, p.title),
      p.summary ? h("p", { class: "c-muted" }, p.summary) : null,
      byline(p)));
}

function postCard(p) {
  return h("a", { class: "c-post-card", href: postUrl(p) },
    h("div", { class: "c-tags" }, p.tags.slice(0, 3).map((t) => h("span", { class: "c-pill" }, "#" + t))),
    h("h3", {}, p.title),
    h("p", {}, p.summary || p.body.replace(/[#>*_`\[\]()!-]/g, "").slice(0, 160) + "…"),
    byline(p));
}

function renderTags(posts) {
  const counts = {};
  posts.forEach((p) => p.tags.forEach((t) => (counts[t] = (counts[t] || 0) + 1)));
  const tags = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 12);
  filterbar.replaceChildren(
    h("button", { class: "c-pill" + (activeTag ? "" : " is-active"), type: "button", onclick: () => setTag(null, posts) }, "All posts"),
    ...tags.map(([t, n]) => h("button", { class: "c-pill" + (activeTag === t ? " is-active" : ""), type: "button", onclick: () => setTag(t, posts) }, `#${t} ${n}`)));
}

function setTag(tag, posts) {
  activeTag = tag;
  const url = new URL(location.href);
  tag ? url.searchParams.set("tag", tag) : url.searchParams.delete("tag");
  history.replaceState(null, "", url);
  render(posts);
}

function render(posts) {
  renderTags(posts);
  const shown = activeTag ? posts.filter((p) => p.tags.includes(activeTag)) : posts;
  if (!shown.length) {
    list.replaceChildren(h("div", { class: "c-empty" },
      h("strong", {}, activeTag ? `No posts tagged #${activeTag} yet.` : "No posts yet. Yours could be the first."),
      h("p", {}, "Share a setup, a fix you found, a workflow, or what you're building on Solace."),
      h("a", { class: "btn-primary", href: "write.html" }, "Write a post")));
    return;
  }
  const [first, ...rest] = shown;
  list.replaceChildren(featureCard(first), rest.length ? h("div", { class: "c-post-grid" }, rest.map(postCard)) : "");
}

async function load() {
  if (!configured) { list.replaceChildren(notConfiguredNotice("The community blog")); filterbar.remove(); return; }
  const { data, error } = await supabase
    .from("posts")
    .select("id, slug, title, summary, body, tags, published_at, author:profiles!posts_author_id_fkey(username, display_name)")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(60);
  if (error) { list.replaceChildren(h("div", { class: "c-empty" }, h("strong", {}, "Couldn't load posts."), h("p", {}, friendlyError(error)))); return; }
  render(data);
}

// ------------------------------------------------------------------ staff review queue
async function loadReview() {
  const me = await currentProfile();
  writeBtn.href = me || !configured ? "write.html" : "account.html?next=write.html";
  if (!isStaff(me)) return;
  const box = $("#review");
  box.hidden = false;
  const q = $("#reviewQueue");
  const { data, error } = await supabase
    .from("posts")
    .select("id, slug, title, summary, tags, status, created_at, updated_at, author:profiles!posts_author_id_fkey(username, display_name)")
    .eq("status", "pending")
    .order("updated_at", { ascending: true });
  if (error) { q.replaceChildren(h("p", { class: "c-muted" }, friendlyError(error))); return; }
  $("#reviewCount").textContent = data.length;
  if (!data.length) { q.replaceChildren(h("p", { class: "c-muted" }, "Nothing waiting for review. 🎉")); return; }

  q.replaceChildren(...data.map((p) => {
    const item = h("div", { class: "c-queue-item" },
      h("div", {},
        h("h4", {}, h("a", { href: `post.html?slug=${encodeURIComponent(p.slug)}&preview=1` }, p.title)),
        h("div", { class: "meta" }, h("span", { class: "c-badge pending" }, "pending"), displayName(p.author), " · submitted ", fmtDate(p.updated_at), p.tags.length ? " · #" + p.tags.join(" #") : "")),
      h("div", { class: "c-actions" },
        h("a", { class: "btn-ghost btn-sm", href: `post.html?slug=${encodeURIComponent(p.slug)}&preview=1` }, "Read"),
        h("button", { class: "btn-ghost btn-sm btn-danger", type: "button", onclick: () => decide(p, "rejected", item) }, "Reject"),
        h("button", { class: "btn-primary btn-sm", type: "button", onclick: () => decide(p, "published", item) }, "Publish")));
    return item;
  }));
}

async function decide(p, status, item) {
  let review_note = null;
  if (status === "rejected") {
    review_note = prompt("Optional note to the author (why it wasn't published):", "") ?? null;
  }
  const { error } = await supabase.from("posts").update({ status, review_note }).eq("id", p.id);
  if (error) return toast(friendlyError(error), "err");
  item.remove();
  toast(status === "published" ? `Published “${p.title}”` : `Rejected “${p.title}”`);
  const c = $("#reviewCount"); c.textContent = Math.max(0, Number(c.textContent) - 1);
  if (status === "published") load();
}

load();
loadReview();
