// Post editor: Markdown with live preview, save draft or submit for review.
import { supabase, configured, h, $, renderMarkdown, currentProfile, toast, friendlyError, notConfiguredNotice, param, signInUrl, slugify } from "./core.js";

const root = $("#editor");
const id = param("id");
const DRAFT_KEY = "solace-post-draft";

async function init() {
  if (!configured) { root.replaceChildren(notConfiguredNotice("Writing for the blog")); return; }
  const me = await currentProfile();
  if (!me) { location.replace(signInUrl()); return; }

  let post = { title: "", summary: "", body: "", tags: [], status: "draft" };
  if (id) {
    const { data, error } = await supabase.from("posts").select("*").eq("id", id).maybeSingle();
    if (error || !data) { root.replaceChildren(h("div", { class: "c-empty" }, h("strong", {}, "Couldn't open that post."))); return; }
    post = data;
  } else {
    try { Object.assign(post, JSON.parse(localStorage.getItem(DRAFT_KEY) || "{}")); } catch {}
  }

  const title = h("input", { class: "c-input", name: "title", required: true, minlength: 3, maxlength: 140, placeholder: "A clear, specific title", value: post.title });
  title.style.cssText = "font-family:'Space Grotesk',sans-serif;font-size:24px;font-weight:600;padding:14px 16px";
  const summary = h("input", { class: "c-input", name: "summary", maxlength: 300, placeholder: "One-sentence summary shown on the blog index", value: post.summary });
  const tags = h("input", { class: "c-input", name: "tags", placeholder: "setup, theming, hardware (up to 5)", value: post.tags.join(", ") });
  const body = h("textarea", { class: "c-textarea mono", name: "body", required: true, maxlength: 40000, placeholder: "Write in Markdown…\n\n## A heading\n\nSome text, a `command`, and a list:\n\n- one\n- two" });
  body.value = post.body;
  const preview = h("div", { class: "c-preview c-prose" });
  const counter = h("span", {});

  let t;
  async function update() {
    counter.textContent = `${body.value.trim().split(/\s+/).filter(Boolean).length} words`;
    preview.innerHTML = body.value.trim() ? await renderMarkdown(body.value) : '<p class="c-muted">Preview appears here.</p>';
    if (!id) localStorage.setItem(DRAFT_KEY, JSON.stringify({ title: title.value, summary: summary.value, body: body.value, tags: parseTags() }));
  }
  [title, summary, tags, body].forEach((el) => el.addEventListener("input", () => { clearTimeout(t); t = setTimeout(update, 150); }));

  function parseTags() {
    return [...new Set(tags.value.split(",").map((s) => s.trim().toLowerCase().replace(/^#/, "").replace(/[^a-z0-9-]/g, "")).filter(Boolean))].slice(0, 5);
  }

  async function save(status) {
    if (!title.reportValidity() || !body.value.trim()) { toast("Add a title and some content first.", "err"); return; }
    const row = { title: title.value.trim(), summary: summary.value.trim(), body: body.value, tags: parseTags(), status };
    $$buttons(true);
    let res;
    if (id) res = await supabase.from("posts").update(row).eq("id", id).select("slug").single();
    else res = await supabase.from("posts").insert({ ...row, slug: slugify(row.title) }).select("slug, id").single();
    $$buttons(false);
    if (res.error) return toast(friendlyError(res.error), "err");
    if (!id) localStorage.removeItem(DRAFT_KEY);
    toast(status === "pending" ? "Submitted! A moderator will review it soon." : "Draft saved.");
    setTimeout(() => location.assign(`post.html?slug=${encodeURIComponent(res.data.slug)}`), 600);
  }
  const submitBtn = h("button", { class: "btn-primary", type: "button", onclick: () => save("pending") }, post.status === "published" ? "Resubmit changes" : "Submit for review");
  const draftBtn = h("button", { class: "btn-ghost", type: "button", onclick: () => save("draft") }, "Save draft");
  function $$buttons(d) { submitBtn.disabled = d; draftBtn.disabled = d; }

  const delBtn = id ? h("button", { class: "btn-ghost btn-danger", type: "button", style: "margin-left:auto", onclick: async () => {
    if (!confirm("Delete this post permanently?")) return;
    const { error } = await supabase.from("posts").delete().eq("id", id);
    if (error) return toast(friendlyError(error), "err");
    location.assign("account.html");
  } }, "Delete") : null;

  root.replaceChildren(h("div", { class: "c-form" },
    post.status === "published" ? h("div", { class: "c-callout" }, h("span", {}, "◆"), h("div", {}, "This post is live. Saving changes sends it back to moderators for a quick review, and it's hidden until they approve it.")) : null,
    post.status === "rejected" && post.review_note ? h("div", { class: "c-callout" }, h("span", {}, "◆"), h("div", {}, h("strong", {}, "Moderator note: "), post.review_note)) : null,
    title,
    h("div", { class: "c-form-row" },
      h("label", { class: "c-field" }, h("span", {}, "Summary"), summary),
      h("label", { class: "c-field" }, h("span", {}, "Tags"), tags)),
    h("div", { class: "c-editor" },
      h("div", { class: "c-editor-bar" }, h("span", {}, "markdown"), counter),
      body, preview),
    h("div", { class: "c-actions" }, submitBtn, draftBtn,
      h("span", { class: "c-muted", style: "font-size:13px" }, "Posts are reviewed by a moderator before they go public."),
      delBtn)));
  update();
}

init();
