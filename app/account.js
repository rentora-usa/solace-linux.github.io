// Sign in (magic link / GitHub), profile settings, and "your posts".
import { supabase, configured, h, $, fmtDate, currentProfile, toast, friendlyError, notConfiguredNotice, param, sendMagicLink, signInWithGitHub, signOut, GITHUB_AUTH, avatar, displayName, isStaff } from "./core.js";

const root = $("#account");
// Only follow same-site page names, so ?next= can't redirect people off the site.
const rawNext = param("next");
const next = rawNext && /^[a-z0-9-]+\.html([?#][^:]*)?$/i.test(rawNext) ? rawNext : null;

async function init() {
  if (!configured) { root.replaceChildren(notConfiguredNotice("Accounts")); return; }
  const me = await currentProfile(true);
  if (!me) return renderSignIn();
  if (next) { location.replace(next); return; }
  renderAccount(me);
}

function renderSignIn() {
  const email = h("input", { class: "c-input", type: "email", required: true, autocomplete: "email", placeholder: "you@example.com" });
  const btn = h("button", { class: "btn-primary", type: "submit" }, "Email me a sign-in link");
  const form = h("form", { class: "c-form", onsubmit: async (e) => {
    e.preventDefault();
    btn.disabled = true;
    try {
      await sendMagicLink(email.value.trim(), "account.html" + (next ? `?next=${encodeURIComponent(next)}` : ""));
      form.replaceWith(h("div", { class: "c-callout teal" }, h("span", {}, "✉"), h("div", {},
        h("strong", {}, "Check your inbox. "), `We sent a sign-in link to ${email.value.trim()}. It works once and expires in an hour.`)));
    } catch (err) {
      btn.disabled = false;
      toast(friendlyError(err), "err");
    }
  } },
    h("label", { class: "c-field" }, h("span", {}, "Email"), email, h("small", {}, "No password needed. We'll send you a one-time link.")),
    h("div", { class: "c-actions" }, btn));

  root.replaceChildren(h("div", { class: "c-card", style: "max-width:460px;margin:0 auto;padding:32px" },
    h("div", { class: "c-stack" },
      h("span", { class: "eyebrow" }, "Account"),
      h("h2", { style: "font-size:28px" }, "Sign in to Solace"),
      h("p", { class: "c-muted" }, "Write for the community blog, comment, and follow your support tickets."),
      GITHUB_AUTH ? h("button", { class: "btn-ghost", type: "button", style: "justify-content:center", onclick: () => signInWithGitHub("account.html" + (next ? `?next=${encodeURIComponent(next)}` : "")).catch((e) => toast(friendlyError(e), "err")) }, "Continue with GitHub") : null,
      GITHUB_AUTH ? h("div", { class: "c-muted", style: "text-align:center;font-size:13px" }, "or") : null,
      form)));
}

async function renderAccount(me) {
  const username = h("input", { class: "c-input", name: "username", pattern: "[a-z0-9_]{3,24}", placeholder: "lowercase, 3–24 chars", value: me.username || "" });
  const name = h("input", { class: "c-input", name: "display_name", maxlength: 60, placeholder: "How your name appears on posts", value: me.display_name || "" });
  const saveBtn = h("button", { class: "btn-primary", type: "submit" }, "Save profile");
  const form = h("form", { class: "c-form", onsubmit: async (e) => {
    e.preventDefault();
    if (!username.reportValidity()) return;
    saveBtn.disabled = true;
    const { error } = await supabase.from("profiles").update({ username: username.value.trim() || null, display_name: name.value.trim() || null }).eq("id", me.id);
    saveBtn.disabled = false;
    if (error) return toast(friendlyError(error), "err");
    toast("Profile saved");
  } },
    h("div", { class: "c-form-row" },
      h("label", { class: "c-field" }, h("span", {}, "Display name"), name),
      h("label", { class: "c-field" }, h("span", {}, "Username"), username)),
    h("div", { class: "c-actions" }, saveBtn, h("button", { class: "btn-ghost", type: "button", onclick: signOut }, "Sign out")));

  const postsEl = h("div", { class: "c-queue" }, h("div", { class: "c-skeleton", style: "height:70px" }));

  root.replaceChildren(h("div", { class: "c-grid-2" },
    h("div", { class: "c-stack" },
      h("div", { class: "c-card" },
        h("div", { class: "c-byline", style: "margin-bottom:22px" }, avatar(me, 48),
          h("div", {}, h("strong", { style: "font-size:18px;font-family:'Space Grotesk'" }, displayName(me)), h("div", {}, me.email, isStaff(me) ? ` · ${me.role}` : ""))),
        form),
      h("div", { class: "c-card" },
        h("div", { class: "c-actions", style: "justify-content:space-between;margin-bottom:16px" }, h("h3", {}, "Your posts"), h("a", { class: "btn-primary btn-sm", href: "write.html" }, "Write a post")),
        postsEl)),
    h("div", { class: "c-stack" },
      h("a", { class: "link-card", href: "support.html#my-tickets" }, h("h3", {}, "Your support tickets"), h("p", {}, "See replies from the team and follow up on open requests.")),
      h("a", { class: "link-card", href: "help.html" }, h("h3", {}, "Help center"), h("p", {}, "Guides for installing, updating, rolling back, and customising Solace.")),
      isStaff(me) ? h("a", { class: "link-card", href: "blog.html#review" }, h("h3", {}, "Review queue"), h("p", {}, "Approve or reject posts waiting for moderation.")) : null)));

  const { data, error } = await supabase.from("posts").select("id, slug, title, status, updated_at").eq("author_id", me.id).order("updated_at", { ascending: false });
  if (error) { postsEl.replaceChildren(h("p", { class: "c-muted" }, friendlyError(error))); return; }
  if (!data.length) { postsEl.replaceChildren(h("p", { class: "c-muted" }, "You haven't written anything yet.")); return; }
  postsEl.replaceChildren(...data.map((p) => h("div", { class: "c-queue-item" },
    h("div", {}, h("h4", {}, h("a", { href: `post.html?slug=${encodeURIComponent(p.slug)}` }, p.title)),
      h("div", { class: "meta" }, h("span", { class: `c-badge ${p.status}` }, p.status), "updated ", fmtDate(p.updated_at))),
    h("a", { class: "btn-ghost btn-sm", href: `write.html?id=${p.id}` }, "Edit"))));
}

init();
