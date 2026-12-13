// Single blog post with comments.
import { supabase, configured, h, $, fmtDate, timeAgo, readingTime, avatar, displayName, renderMarkdown, currentProfile, isStaff, toast, friendlyError, notConfiguredNotice, param, signInUrl } from "./core.js";

const root = $("#post");
const slug = param("slug");

async function load() {
  if (!configured) { root.replaceChildren(notConfiguredNotice("The community blog")); return; }
  if (!slug) { location.replace("blog.html"); return; }

  const { data: p, error } = await supabase
    .from("posts")
    .select("id, slug, title, summary, body, tags, status, review_note, author_id, published_at, created_at, updated_at, author:profiles!posts_author_id_fkey(username, display_name)")
    .eq("slug", slug)
    .maybeSingle();
  if (error || !p) {
    root.replaceChildren(h("div", { class: "c-empty" }, h("strong", {}, "That post doesn't exist (or isn't published yet)."), h("a", { class: "btn-ghost", href: "blog.html" }, "Back to the blog")));
    return;
  }

  document.title = `${p.title} — Solace Blog`;
  document.querySelector('meta[name="description"]')?.setAttribute("content", p.summary || p.title);
  const me = await currentProfile();
  const canEdit = me && (me.id === p.author_id || isStaff(me));

  const statusNote = p.status !== "published"
    ? h("div", { class: "c-callout" }, h("span", {}, "◆"), h("div", {},
        h("strong", {}, p.status === "pending" ? "Waiting for review. " : p.status === "draft" ? "Draft. " : "Not published. "),
        p.status === "pending" ? "Only you and moderators can see this until it's approved." :
        p.status === "rejected" ? (p.review_note ? `Moderator note: ${p.review_note}` : "A moderator didn't approve this post. You can edit and resubmit it.") :
        "Only you can see this."))
    : null;

  root.replaceChildren(
    h("article", { class: "c-article" },
      h("header", { class: "c-article-head" },
        h("div", { class: "breadcrumb" }, h("a", { href: "index.html" }, "Solace"), h("span", {}, "/"), h("a", { href: "blog.html" }, "Blog")),
        statusNote,
        h("div", { class: "c-tags" }, p.tags.map((t) => h("a", { class: "c-pill", href: `blog.html?tag=${encodeURIComponent(t)}` }, "#" + t))),
        h("h1", {}, p.title),
        p.summary ? h("p", { class: "lede" }, p.summary) : null,
        h("div", { class: "c-byline" },
          avatar(p.author, 34),
          h("div", {}, h("strong", {}, displayName(p.author)), h("div", {}, fmtDate(p.published_at || p.updated_at), " · ", readingTime(p.body))),
          canEdit ? h("a", { class: "btn-ghost btn-sm", style: "margin-left:auto", href: `write.html?id=${p.id}` }, "Edit") : null)),
      h("div", { class: "c-prose", html: await renderMarkdown(p.body) })),
    p.status === "published" ? await comments(p, me) : "");
}

async function comments(post, me) {
  const wrap = h("section", { class: "c-comments", id: "comments" });
  const listEl = h("div", { class: "c-stack" });
  const heading = h("h2", { style: "font-size:22px" }, "Comments");

  async function refresh() {
    const { data, error } = await supabase
      .from("comments")
      .select("id, body, created_at, author_id, author:profiles!comments_author_id_fkey(username, display_name)")
      .eq("post_id", post.id)
      .order("created_at");
    if (error) { listEl.replaceChildren(h("p", { class: "c-muted" }, friendlyError(error))); return; }
    heading.textContent = data.length ? `Comments (${data.length})` : "Comments";
    if (!data.length) { listEl.replaceChildren(h("p", { class: "c-muted" }, "No comments yet. Start the conversation.")); return; }
    listEl.replaceChildren(...await Promise.all(data.map(async (c) =>
      h("div", { class: "c-comment" },
        avatar(c.author, 36),
        h("div", { class: "c-comment-body" },
          h("div", { class: "c-byline" }, h("strong", {}, displayName(c.author)), h("span", {}, timeAgo(c.created_at)),
            me && (me.id === c.author_id || isStaff(me))
              ? h("button", { class: "c-pill", type: "button", onclick: async () => {
                  if (!confirm("Delete this comment?")) return;
                  const { error } = await supabase.from("comments").delete().eq("id", c.id);
                  error ? toast(friendlyError(error), "err") : refresh();
                } }, "delete")
              : null),
          h("div", { class: "c-prose", html: await renderMarkdown(c.body) }))))));
  }

  let form;
  if (me) {
    const ta = h("textarea", { class: "c-textarea", name: "body", required: true, maxlength: 4000, placeholder: "Add to the discussion… (Markdown works)", style: "min-height:100px" });
    form = h("form", { class: "c-form", onsubmit: async (e) => {
      e.preventDefault();
      const btn = form.querySelector("button");
      btn.disabled = true;
      const { error } = await supabase.from("comments").insert({ post_id: post.id, body: ta.value.trim() });
      btn.disabled = false;
      if (error) return toast(friendlyError(error), "err");
      ta.value = "";
      refresh();
    } }, ta, h("div", { class: "c-actions" }, h("button", { class: "btn-primary btn-sm", type: "submit" }, "Post comment")));
  } else {
    form = h("div", { class: "c-callout teal" }, h("span", {}, "→"), h("div", {}, h("a", { href: signInUrl(), style: "text-decoration:underline" }, "Sign in"), " to join the conversation."));
  }

  wrap.append(heading, form, listEl);
  await refresh();
  return wrap;
}

load();
