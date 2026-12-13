// Support: live build status, contact/ticket form, "my tickets", and the staff ticket queue.
import { supabase, configured, h, $, fmtDate, timeAgo, displayName, currentProfile, isStaff, toast, friendlyError, param, renderMarkdown, signInUrl } from "./core.js";
import { OS_REPO } from "./config.js";

const CATEGORIES = {
  install: "Installing Solace",
  updates: "Updates & rollback",
  hardware: "Hardware & drivers",
  desktop: "Desktop & shell",
  apps: "Apps & packages",
  website: "This website / my account",
  other: "Something else",
};
const STATUS_LABEL = { open: "open", in_progress: "in progress", resolved: "resolved", closed: "closed" };

// ------------------------------------------------------------------ live build status (GitHub API)
async function buildStatus() {
  const box = $("#buildStatus");
  try {
    const r = await fetch(`https://api.github.com/repos/${OS_REPO}/actions/workflows/build.yml/runs?per_page=5&branch=main`);
    if (!r.ok) throw new Error(r.status);
    const runs = (await r.json()).workflow_runs || [];
    const latest = runs[0];
    const lastGood = runs.find((x) => x.conclusion === "success");
    if (!latest) throw new Error("no runs");
    const running = latest.status !== "completed";
    const ok = latest.conclusion === "success";
    box.replaceChildren(
      h("span", { class: `c-status-dot ${running ? "run" : ok ? "ok" : "fail"}` }),
      h("div", { style: "flex:1" },
        h("strong", {}, running ? `Snapshot ${latest.run_number} is building now` : ok ? "All systems normal" : `Snapshot ${latest.run_number} failed to build`),
        h("div", { class: "c-muted", style: "font-size:13.5px" },
          lastGood ? `Latest published snapshot: ${lastGood.run_number} · ${timeAgo(lastGood.updated_at)}` : "No published snapshot yet",
          !ok && !running ? ". Your installed system is unaffected" : "")),
      h("a", { class: "btn-ghost btn-sm", href: latest.html_url, target: "_blank", rel: "noopener" }, "Build log"));
  } catch {
    box.replaceChildren(h("span", { class: "c-status-dot" }), h("div", {}, h("strong", {}, "Build status unavailable"), h("div", { class: "c-muted", style: "font-size:13.5px" }, "Couldn't reach GitHub right now.")));
  }
}

// ------------------------------------------------------------------ ticket form
async function ticketForm(me) {
  const host = $("#ticketForm");
  if (!configured) {
    host.replaceChildren(h("div", { class: "c-empty" },
      h("strong", {}, "The contact form is almost ready."),
      h("p", {}, "Until it's connected, please open an issue on GitHub. The team reads every one."),
      h("a", { class: "btn-primary", href: `https://github.com/${OS_REPO}/issues/new`, target: "_blank", rel: "noopener" }, "Open a GitHub issue")));
    return;
  }

  const f = {
    name: h("input", { class: "c-input", name: "name", maxlength: 80, autocomplete: "name", placeholder: "Your name" }),
    email: h("input", { class: "c-input", name: "email", type: "email", required: true, autocomplete: "email", placeholder: "you@example.com" }),
    category: h("select", { class: "c-select", name: "category", required: true }, h("option", { value: "" }, "Choose a topic…"), ...Object.entries(CATEGORIES).map(([v, l]) => h("option", { value: v }, l))),
    subject: h("input", { class: "c-input", name: "subject", required: true, minlength: 3, maxlength: 140, placeholder: "Short summary of the problem", value: param("topic") ? `Question about: ${param("topic")}` : "" }),
    body: h("textarea", { class: "c-textarea", name: "body", required: true, minlength: 10, maxlength: 8000, placeholder: "What happened? What did you expect? Steps to reproduce help a lot." }),
    system: h("textarea", { class: "c-textarea mono", name: "system_info", maxlength: 4000, placeholder: "Paste the output of:  solace status", style: "min-height:90px" }),
    trap: h("input", { name: "website", tabindex: "-1", autocomplete: "off" }), // honeypot: real people never fill this
  };
  const btn = h("button", { class: "btn-primary", type: "submit" }, "Send to the team");

  const form = h("form", { class: "c-form", onsubmit: async (e) => {
    e.preventDefault();
    if (f.trap.value) return; // bot
    btn.disabled = true;
    const row = {
      category: f.category.value,
      subject: f.subject.value.trim(),
      body: f.body.value.trim(),
      system_info: f.system.value.trim() || null,
      name: me ? displayName(me) : f.name.value.trim() || null,
      email: me ? me.email : f.email.value.trim(),
    };
    // Anonymous visitors can't read tickets back, so don't ask for the row.
    const { error } = await supabase.from("support_tickets").insert(row);
    btn.disabled = false;
    if (error) return toast(friendlyError(error), "err");
    form.replaceWith(h("div", { class: "c-callout teal" }, h("span", {}, "✓"), h("div", {},
      h("strong", {}, "Got it. Your ticket is with the team. "),
      me ? "You'll see replies under My tickets below." : `We'll reply to ${row.email}.`)));
    if (me) myTickets(me);
  } },
    me
      ? h("div", { class: "c-callout teal" }, h("span", {}, "→"), h("div", {}, "Signed in as ", h("strong", {}, displayName(me)), ". Replies appear below and in your account."))
      : h("div", { class: "c-form-row" }, h("label", { class: "c-field" }, h("span", {}, "Name"), f.name), h("label", { class: "c-field" }, h("span", {}, "Email"), f.email)),
    h("div", { class: "c-form-row" },
      h("label", { class: "c-field" }, h("span", {}, "Topic"), f.category),
      h("label", { class: "c-field" }, h("span", {}, "Subject"), f.subject)),
    h("label", { class: "c-field" }, h("span", {}, "Details"), f.body),
    h("label", { class: "c-field" }, h("span", {}, "System info (optional)"), f.system, h("small", {}, "Open a terminal (Super+Enter), run solace status, and paste the result.")),
    h("label", { class: "c-hp", "aria-hidden": "true" }, "Website", f.trap),
    h("div", { class: "c-actions" }, btn,
      !me ? h("span", { class: "c-muted", style: "font-size:13px" }, h("a", { href: signInUrl(), style: "text-decoration:underline" }, "Sign in"), " to follow replies on this site.") : null));
  if (me) f.email.required = false;
  host.replaceChildren(form);
}

// ------------------------------------------------------------------ ticket thread (shared by user + staff views)
async function thread(ticket, me, { staff = false, onChange } = {}) {
  const box = h("div", { class: "c-thread" });
  async function refresh() {
    const { data, error } = await supabase
      .from("ticket_replies")
      .select("id, body, is_staff, created_at, author:profiles!ticket_replies_author_id_fkey(username, display_name)")
      .eq("ticket_id", ticket.id)
      .order("created_at");
    if (error) { box.replaceChildren(h("p", { class: "c-muted" }, friendlyError(error))); return; }
    const first = h("div", { class: "c-msg" },
      h("header", {}, h("strong", {}, ticket.name || (staff ? "Requester" : "You")), staff && ticket.email ? h("span", {}, `<${ticket.email}>`) : null, h("span", {}, timeAgo(ticket.created_at))),
      h("div", { class: "c-prose", style: "font-size:14.5px", html: await renderMarkdown(ticket.body) }),
      ticket.system_info ? h("pre", { class: "c-mono", style: "white-space:pre-wrap;font-size:12px;margin-top:10px;opacity:.85" }, ticket.system_info) : null);
    const msgs = await Promise.all(data.map(async (m) => h("div", { class: "c-msg" + (m.is_staff ? " staff" : "") },
      h("header", {}, h("strong", {}, m.is_staff ? `${displayName(m.author)} · Solace team` : displayName(m.author)), h("span", {}, timeAgo(m.created_at))),
      h("div", { class: "c-prose", style: "font-size:14.5px", html: await renderMarkdown(m.body) }))));
    box.replaceChildren(first, ...msgs, replyForm);
  }
  const ta = h("textarea", { class: "c-textarea", required: true, maxlength: 8000, placeholder: staff ? "Reply to the user… (Markdown works)" : "Add more detail or reply…", style: "min-height:90px" });
  const statusSel = staff ? h("select", { class: "c-select", style: "width:auto" }, ...Object.entries(STATUS_LABEL).map(([v, l]) => h("option", { value: v, selected: ticket.status === v }, l))) : null;
  const replyForm = h("form", { class: "c-form", onsubmit: async (e) => {
    e.preventDefault();
    const { error } = await supabase.from("ticket_replies").insert({ ticket_id: ticket.id, body: ta.value.trim() });
    if (error) return toast(friendlyError(error), "err");
    ta.value = "";
    await refresh();
    onChange?.();
  } }, ta, h("div", { class: "c-actions" },
    h("button", { class: "btn-primary btn-sm", type: "submit" }, "Send reply"),
    statusSel ? h("span", { class: "c-muted", style: "font-size:13px;margin-left:auto" }, "Status") : null,
    statusSel,
    statusSel ? h("button", { class: "btn-ghost btn-sm", type: "button", onclick: async () => {
      const { error } = await supabase.from("support_tickets").update({ status: statusSel.value }).eq("id", ticket.id);
      if (error) return toast(friendlyError(error), "err");
      ticket.status = statusSel.value;
      toast(`Marked ${STATUS_LABEL[statusSel.value]}`);
      onChange?.();
    } }, "Update") : null));
  if (staff && ticket.email && !ticket.user_id) {
    replyForm.prepend(h("div", { class: "c-callout" }, h("span", {}, "✉"), h("div", {}, "This person wasn't signed in, so they can't see replies here. ", h("a", { href: `mailto:${ticket.email}?subject=${encodeURIComponent("Re: " + ticket.subject)}`, style: "text-decoration:underline" }, "Reply by email"), ", then mark the ticket resolved.")));
  }
  await refresh();
  return box;
}

function ticketRow(t, me, opts) {
  const det = h("details", { class: "c-ticket" },
    h("summary", {},
      h("div", {},
        h("strong", { style: "font-family:'Space Grotesk',sans-serif" }, t.subject),
        h("div", { class: "c-muted", style: "font-size:12.5px;margin-top:3px" }, CATEGORIES[t.category], " · opened ", fmtDate(t.created_at), " · updated ", timeAgo(t.updated_at), opts?.staff && t.email ? ` · ${t.email}` : "")),
      h("span", { class: `c-badge ${t.status}` }, STATUS_LABEL[t.status])),
    h("div", { class: "c-ticket-body" }));
  let loaded = false;
  det.addEventListener("toggle", async () => {
    if (det.open && !loaded) { loaded = true; det.querySelector(".c-ticket-body").append(await thread(t, me, opts)); }
  });
  return det;
}

// ------------------------------------------------------------------ my tickets
async function myTickets(me) {
  const sec = $("#my-tickets");
  if (!me) return;
  sec.hidden = false;
  const list = $("#myTicketList");
  const { data, error } = await supabase.from("support_tickets").select("*").eq("user_id", me.id).order("updated_at", { ascending: false });
  if (error) { list.replaceChildren(h("p", { class: "c-muted" }, friendlyError(error))); return; }
  list.replaceChildren(...(data.length ? data.map((t) => ticketRow(t, me)) : [h("p", { class: "c-muted" }, "You haven't opened any tickets.")]));
}

// ------------------------------------------------------------------ staff queue
async function staffQueue(me) {
  if (!isStaff(me)) return;
  const sec = $("#staff");
  sec.hidden = false;
  const list = $("#staffList");
  const bar = $("#staffFilter");
  let filter = "active";
  async function load() {
    let q = supabase.from("support_tickets").select("*").order("updated_at", { ascending: false }).limit(100);
    if (filter === "active") q = q.in("status", ["open", "in_progress"]);
    else if (filter !== "all") q = q.eq("status", filter);
    const { data, error } = await q;
    if (error) { list.replaceChildren(h("p", { class: "c-muted" }, friendlyError(error))); return; }
    $("#staffCount").textContent = filter === "active" ? data.length : "";
    list.replaceChildren(...(data.length ? data.map((t) => ticketRow(t, me, { staff: true, onChange: () => {} })) : [h("p", { class: "c-muted" }, "No tickets here. 🎉")]));
  }
  bar.replaceChildren(...[["active", "Needs attention"], ["open", "Open"], ["in_progress", "In progress"], ["resolved", "Resolved"], ["all", "All"]].map(([v, l]) =>
    h("button", { class: "c-pill" + (v === filter ? " is-active" : ""), type: "button", onclick: (e) => {
      filter = v; bar.querySelectorAll(".c-pill").forEach((b) => b.classList.remove("is-active")); e.currentTarget.classList.add("is-active"); load();
    } }, l)));
  load();
}

// ------------------------------------------------------------------ boot
buildStatus();
const me = configured ? await currentProfile() : null;
ticketForm(me);
if (me) { myTickets(me); staffQueue(me); }
if (location.hash) setTimeout(() => document.querySelector(location.hash)?.scrollIntoView({ behavior: "smooth" }), 400);
