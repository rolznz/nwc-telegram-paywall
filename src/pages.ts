import type { Config } from "./config.ts";

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (s: string) => String(s).replace(/[&<>"']/g, (c) => ESCAPES[c]);

const sats = (n: number) => `${n.toLocaleString("en-US")} sats`;

// The app's icon, served at /icon.svg: a lightning bolt on an ink tile.
export const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#14222B"/><path d="M36.5 9 17 36.2h12.6L26.4 55 47 26.6H33.8L36.5 9Z" fill="#F7931A"/></svg>`;

const ICONS = {
  bolt: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.6 2 4.5 13.6h6L9 22l9.5-12.2h-6.2L13.6 2Z" fill="currentColor"/></svg>`,
  plane: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.7 3.6 3.2 10.4c-.9.3-.9 1.5 0 1.8l4.4 1.4 1.7 5.3c.2.7 1.1.9 1.6.4l2.5-2.4 4.4 3.2c.6.4 1.4.1 1.5-.6L22 4.8c.2-.9-.6-1.5-1.3-1.2ZM9.7 13.3l7.6-4.7-5.9 6-.3 3-1.4-4.3Z" fill="currentColor"/></svg>`,
  check: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  copy: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="8.5" width="11" height="11" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 5.5V5a2 2 0 0 0-2-2H6.5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2H7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
};

// White card on cool paper, ink text, hairlines, ink buttons and one amber accent.
const CSS = `
:root {
  --bg: #F1F5F6; --card: #FFFFFF; --raised: #EDF2F4; --line: #DCE4E8;
  --text: #14222B; --muted: #5A6B75; --faint: #7C8B94;
  --button: #14222B; --button-text: #FFFFFF;
  --accent: #F7931A; --ok: #1F9D61; --ok-soft: #E3F4EB; --warn-soft: #FBEEDB;
  color-scheme: light dark;
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #0C1215; --card: #141C21; --raised: #1B252B; --line: #27333B;
    --text: #EEF3F5; --muted: #9DACB5; --faint: #7A8A93;
    --button: #EEF3F5; --button-text: #0C1215;
    --ok: #4CC38A; --ok-soft: #173327; --warn-soft: #3A2C14;
  }
}
* { box-sizing: border-box; }
body {
  margin: 0; min-height: 100vh; min-height: 100dvh; display: flex; flex-direction: column; align-items: center; justify-content: center;
  padding: 28px 16px; background: var(--bg); color: var(--text);
  font: 16px/1.55 ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; -webkit-font-smoothing: antialiased;
}
main {
  width: 100%; max-width: 440px; background: var(--card); border: 1px solid var(--line); border-radius: 24px; overflow: hidden;
  box-shadow: 0 1px 2px rgba(20, 34, 43, .04), 0 12px 32px -12px rgba(20, 34, 43, .12);
}
svg { display: block; }
a { color: inherit; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; border-radius: 8px; }
h1, p { margin: 0; }
h1 { font-size: 27px; font-weight: 700; line-height: 1.15; letter-spacing: -0.02em; text-wrap: balance; }
[hidden] { display: none !important; }

.picture { display: block; width: 100%; aspect-ratio: 16 / 10; object-fit: cover; background: var(--raised); }
.body { padding: 28px 28px 26px; }
.eyebrow {
  display: flex; align-items: center; gap: 7px; margin-bottom: 12px;
  color: var(--faint); font-size: 12px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase;
}
.eyebrow svg { width: 15px; height: 15px; }
.lede { margin-top: 10px; color: var(--muted); white-space: pre-line; }

.price {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  margin-top: 22px; padding: 14px 16px; border-radius: 14px; background: var(--raised);
}
.price span { color: var(--muted); font-size: 15px; }
.price strong { display: flex; align-items: center; gap: 5px; font-size: 18px; font-weight: 700; font-variant-numeric: tabular-nums; }
.price svg { width: 17px; height: 17px; color: var(--accent); }

.button {
  display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; min-height: 52px; padding: 13px 20px;
  border: 0; border-radius: 14px; cursor: pointer; background: var(--button); color: var(--button-text);
  font: inherit; font-weight: 600; text-decoration: none; transition: transform .08s ease, opacity .15s ease;
}
.button:hover { opacity: .9; }
.button:active { transform: scale(.98); }
.button svg { width: 18px; height: 18px; flex: none; }
.button.quiet { background: transparent; color: var(--text); box-shadow: inset 0 0 0 1px var(--line); }
.button.quiet:hover { opacity: 1; box-shadow: inset 0 0 0 1px var(--faint); }
form { margin: 14px 0 0; }

.steps { list-style: none; margin: 24px 0 0; padding: 22px 0 0; border-top: 1px solid var(--line); display: grid; gap: 12px; counter-reset: step; }
.steps li { display: flex; align-items: center; gap: 12px; color: var(--muted); font-size: 15px; }
.steps li::before {
  counter-increment: step; content: counter(step); flex: none; width: 26px; height: 26px; border-radius: 50%;
  display: grid; place-items: center; background: var(--raised); color: var(--text); font-size: 13px; font-weight: 600;
}

.top { display: flex; align-items: center; gap: 10px; padding: 14px 20px; border-bottom: 1px solid var(--line); font-size: 14px; font-weight: 600; }
.telegram { flex: none; width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; background: #2AABEE; color: #FFFFFF; }
.telegram svg { width: 17px; height: 17px; margin-left: -1px; }
.top span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.state { text-align: center; }
.state .lede { margin-left: auto; margin-right: auto; max-width: 34ch; }
.badge { width: 60px; height: 60px; margin: 2px auto 18px; border-radius: 50%; display: grid; place-items: center; }
.badge svg { width: 30px; height: 30px; }
.badge.ok { background: var(--ok-soft); color: var(--ok); }
.badge.warn { background: var(--warn-soft); color: var(--accent); }
.badge.plain { background: var(--raised); color: var(--muted); }

.qr {
  display: block; width: 100%; max-width: 292px; margin: 22px auto 0; padding: 16px;
  background: #FFFFFF; border: 1px solid var(--line); border-radius: 18px;
}
.qr svg { width: 100%; height: auto; }
.actions { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 16px; }
.actions .button { min-height: 48px; padding: 11px 12px; font-size: 15px; }
.waiting {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  margin-top: 16px; padding: 12px 16px; border-radius: 14px; background: var(--raised); color: var(--muted); font-size: 15px;
}
.waiting span { display: flex; align-items: center; gap: 10px; }
.waiting i { width: 9px; height: 9px; border-radius: 50%; background: var(--accent); animation: pulse 1.6s ease-in-out infinite; }
.waiting b { color: var(--text); font-weight: 600; font-variant-numeric: tabular-nums; }
@keyframes pulse { 50% { opacity: .25; transform: scale(.8); } }

dialog {
  width: calc(100% - 48px); max-width: 340px; padding: 24px; border: 1px solid var(--line); border-radius: 20px;
  background: var(--card); color: var(--text); text-align: center; box-shadow: 0 24px 48px -12px rgba(12, 18, 21, .35);
}
dialog::backdrop { background: rgba(12, 18, 21, .55); }
dialog .button { margin-top: 20px; }

.spinner {
  width: 30px; height: 30px; margin: 34px auto 16px; border-radius: 50%;
  border: 3px solid var(--raised); border-top-color: var(--text); animation: spin .8s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .waiting i, .spinner { animation: none; } }

.note { margin-top: 16px; color: var(--faint); font-size: 14px; }
.state .button { margin-top: 24px; }
.state .actions .button { margin-top: 0; }
code {
  display: block; margin-top: 18px; padding: 12px 14px; border-radius: 12px; background: var(--raised); color: var(--text);
  font: 13px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace; word-break: break-all; text-align: left; user-select: all;
}
footer { padding: 14px 28px 16px; border-top: 1px solid var(--line); text-align: center; font-size: 14px; }
footer a { color: var(--muted); text-decoration: none; }
footer a:hover { color: var(--text); text-decoration: underline; }
`;

function layout(config: Config, body: string, script = ""): string {
  const footer = config.linkUrl
    ? `<footer><a href="${esc(config.linkUrl)}" rel="noreferrer">${esc(config.linkText)}</a></footer>`
    : "";
  // The description for search results, and what a link to the page shows when it is shared.
  const meta = [
    config.description && `<meta name="description" content="${esc(config.description)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${esc(config.title)}">`,
    config.description && `<meta property="og:description" content="${esc(config.description)}">`,
    config.imageUrl && `<meta property="og:image" content="${esc(config.imageUrl)}">`,
    `<meta name="twitter:card" content="${config.imageUrl ? "summary_large_image" : "summary"}">`,
  ]
    .filter(Boolean)
    .join("\n");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta name="theme-color" content="#F1F5F6" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0C1215" media="(prefers-color-scheme: dark)">
<title>${esc(config.title)}</title>
${meta}
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<style>${CSS}</style>
</head>
<body>
<main>
${body}
${footer}
</main>
${script}
</body>
</html>`;
}

const eyebrow = `<div class="eyebrow">${ICONS.plane}Telegram group</div>`;

export function homePage(config: Config): string {
  const picture = config.imageUrl ? `<img class="picture" src="${esc(config.imageUrl)}" alt="">` : "";
  const description = config.description ? `<p class="lede">${esc(config.description)}</p>` : "";
  return layout(
    config,
    `${picture}
<div class="body">
  ${eyebrow}
  <h1>${esc(config.title)}</h1>
  ${description}
  <div class="price"><span>One invite</span><strong>${ICONS.bolt}${sats(config.priceSats)}</strong></div>
  <form method="post" action="/order">
    <button class="button" type="submit">Pay ${sats(config.priceSats)} to join</button>
  </form>
  <p class="note">Payment is to stop spam only. Be wary of scammers.</p>
  <ol class="steps">
    <li>Pay the invoice with a Lightning wallet</li>
    <li>Get an invite link that works once</li>
    <li>Open it in Telegram and join</li>
  </ol>
</div>`,
  );
}

export function notFoundPage(config: Config, message: string): string {
  return layout(
    config,
    `<div class="body state">
  <h1>${esc(config.title)}</h1>
  <p class="lede">${esc(message)}</p>
  <a class="button" href="/">Back to the start</a>
</div>`,
  );
}

// The page only holds the order's states; the script fills them in from
// /api/order/<id>, asked again three seconds after each answer until the invoice is paid or expires.
export function orderPage(config: Config, paymentHash: string): string {
  return layout(
    config,
    `<header class="top"><i class="telegram">${ICONS.plane}</i><span>${esc(config.title)}</span></header>
<div class="body state">
  <div id="loading">
    <div class="spinner"></div>
    <p class="lede">Getting your invoice…</p>
  </div>

  <div id="pending" hidden>
    <h1>Pay ${sats(config.priceSats)}</h1>
    <p class="lede">Scan the code with a Lightning wallet.</p>
    <a class="qr" id="qr" title="Open in a wallet"></a>
    <div class="actions">
      <a class="button" id="open">${ICONS.bolt}Open wallet</a>
      <button class="button quiet" id="copy" type="button">${ICONS.copy}<span>Copy invoice</span></button>
    </div>
    <div class="waiting"><span><i></i>Waiting for payment</span><b id="left"></b></div>
    <dialog id="notice">
      <p>Paying from this phone? Come back to this page once you've sent the payment. It only completes while this page is open.</p>
      <button class="button" id="understood" type="button">Got it</button>
    </dialog>
  </div>

  <div id="paid" hidden>
    <div class="badge ok">${ICONS.check}</div>
    <h1>You're in</h1>
    <p class="lede">Payment received. This invite works once, so open it with the Telegram account you want in the group.</p>
    <a class="button" id="invite" rel="noreferrer">${ICONS.plane}Open the invite in Telegram</a>
    <p class="note">The link is shown only once. It is saved in this browser, so you can come back to this page here.</p>
  </div>

  <div id="expired" hidden>
    <div class="badge warn">${ICONS.clock}</div>
    <h1>Invoice expired</h1>
    <p class="lede">Nothing was paid: a payment that was still on its way goes back to your wallet.</p>
    <form method="post" action="/order"><button class="button" type="submit">Get a new invoice</button></form>
  </div>

  <div id="claimed" hidden>
    <div class="badge plain">${ICONS.check}</div>
    <h1>Invite already shown</h1>
    <p class="lede">This order was paid and its invite link has been shown, once. If you no longer have it, send this payment hash to the group's admin.</p>
    <code>${esc(paymentHash)}</code>
  </div>
</div>`,
    `<script>
const id = ${JSON.stringify(paymentHash)};
const storeKey = "invite:" + id;
const $ = (name) => document.getElementById(name);
let countdown;

function show(state) {
  for (const name of ["loading", "pending", "paid", "expired", "claimed"]) $(name).hidden = name !== state;
}
function saved() { try { return localStorage.getItem(storeKey); } catch { return null; } }
function showInvite(link) {
  try { localStorage.setItem(storeKey, link); } catch {}
  $("invite").href = link;
  show("paid");
}
// On a phone, leaving for a wallet needs a yes first: the payment only completes back on
// this page, and a phone stops the page while the wallet app is in front. A phone is a
// touch screen whose short side is under 600 px; elsewhere the page stays open, so no notice.
// Asked once; closing the notice without the button does nothing.
const onPhone = matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 600;
let understood = !onPhone;
function afterNotice(action) {
  if (understood) return action();
  $("understood").onclick = () => { understood = true; $("notice").close(); action(); };
  $("notice").showModal();
}
function showPending(order) {
  if (!$("qr").firstChild) {
    $("qr").innerHTML = order.qr;
    $("qr").href = $("open").href = "lightning:" + order.invoice;
    $("qr").onclick = $("open").onclick = (event) => {
      event.preventDefault();
      afterNotice(() => (location.href = "lightning:" + order.invoice));
    };
    const label = $("copy").querySelector("span");
    $("copy").onclick = () => afterNotice(async () => {
      await navigator.clipboard.writeText(order.invoice);
      label.textContent = "Copied";
      setTimeout(() => (label.textContent = "Copy invoice"), 1500);
    });
    const tick = () => {
      const s = Math.max(0, order.expires_at - Math.floor(Date.now() / 1000));
      $("left").textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
    };
    tick();
    countdown = setInterval(tick, 1000);
  }
  show("pending");
}
// One check at a time: the next starts three seconds after the last one answered.
async function poll() {
  let order;
  try { order = await (await fetch("/api/order/" + id)).json(); } catch { order = { status: "error" }; }
  if (order.status === "pending") showPending(order);
  if (order.status === "pending" || order.status === "error") return setTimeout(poll, 3000);
  clearInterval(countdown);
  if (order.status === "paid") return showInvite(order.link);
  show(order.status === "claimed" ? "claimed" : "expired");
}

if (saved()) showInvite(saved());
else poll();
</script>`,
  );
}
