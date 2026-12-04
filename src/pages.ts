import type { Config } from "./config.ts";

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (s: string) =>
  String(s).replace(/[&<>"']/g, (c) => ESCAPES[c]);

const sats = (n: number) => `${n.toLocaleString("en-US")} sats`;

const CSS = `
:root { --bg: #f6f5f2; --card: #fff; --text: #1c1b19; --muted: #6b6860; --line: #e4e1da; --accent: #f7931a; --accent-text: #1c1b19; }
@media (prefers-color-scheme: dark) {
  :root { --bg: #141412; --card: #1e1d1a; --text: #f1efe9; --muted: #a09c92; --line: #33312c; }
}
* { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 24px 16px;
  background: var(--bg); color: var(--text); font: 17px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; }
main { width: 100%; max-width: 440px; background: var(--card); border: 1px solid var(--line); border-radius: 20px; overflow: hidden; }
.picture { display: block; width: 100%; aspect-ratio: 16 / 10; object-fit: cover; }
.body { padding: 28px 28px 24px; text-align: center; }
h1 { margin: 0 0 10px; font-size: 26px; line-height: 1.2; letter-spacing: -0.01em; }
p { margin: 0 0 16px; color: var(--muted); white-space: pre-line; }
.button { display: block; width: 100%; padding: 15px 20px; border: 0; border-radius: 12px; cursor: pointer;
  background: var(--accent); color: var(--accent-text); font: inherit; font-weight: 650; text-decoration: none; }
.button.quiet { background: transparent; color: var(--text); border: 1px solid var(--line); margin-top: 10px; }
.small { font-size: 14px; margin: 14px 0 0; }
.qr { display: block; margin: 4px auto 18px; padding: 14px; width: 100%; max-width: 300px; background: #fff; border-radius: 14px; }
.qr svg { display: block; width: 100%; height: auto; }
code { display: block; margin: 0 0 16px; padding: 10px 12px; border-radius: 10px; background: var(--bg); color: var(--text);
  font: 13px/1.4 ui-monospace, monospace; word-break: break-all; }
footer { padding: 14px 28px 18px; border-top: 1px solid var(--line); text-align: center; font-size: 14px; }
footer a { color: var(--muted); }
[hidden] { display: none !important; }
`;

function layout(config: Config, body: string, script = ""): string {
  const footer = config.linkUrl
    ? `<footer><a href="${esc(config.linkUrl)}" rel="noreferrer">${esc(config.linkText)}</a></footer>`
    : "";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>${esc(config.title)}</title>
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

export function homePage(config: Config): string {
  const picture = config.imageUrl ? `<img class="picture" src="${esc(config.imageUrl)}" alt="">` : "";
  const description = config.description ? `<p>${esc(config.description)}</p>` : "";
  return layout(
    config,
    `${picture}
<div class="body">
  <h1>${esc(config.title)}</h1>
  ${description}
  <form method="post" action="/order">
    <button class="button" type="submit">Pay ${sats(config.priceSats)} to join</button>
  </form>
  <p class="small">Paid over Lightning. You get an invite link that works once.</p>
</div>`,
  );
}

export function notFoundPage(config: Config, message: string): string {
  return layout(
    config,
    `<div class="body">
  <h1>${esc(config.title)}</h1>
  <p>${esc(message)}</p>
  <a class="button" href="/">Back to the start</a>
</div>`,
  );
}

// The page only holds the order's states; the script fills them in from
// /api/order/<id>, asked again three seconds after each answer until the invoice is paid or expires.
export function orderPage(config: Config, paymentHash: string): string {
  return layout(
    config,
    `<div class="body">
  <h1>${esc(config.title)}</h1>

  <div id="loading"><p>Loading…</p></div>

  <div id="pending" hidden>
    <p>Pay ${sats(config.priceSats)} with a Lightning wallet.</p>
    <a class="qr" id="qr" title="Open in a wallet"></a>
    <button class="button" id="copy" type="button">Copy invoice</button>
    <p class="small">Waiting for payment… <span id="left"></span></p>
  </div>

  <div id="paid" hidden>
    <p>Payment received. This invite works once, so open it with the Telegram account you want in the group.</p>
    <a class="button" id="invite" rel="noreferrer">Open the invite in Telegram</a>
    <p class="small">The link is shown only once. It is saved in this browser, so you can come back to this page here.</p>
  </div>

  <div id="expired" hidden>
    <p>This invoice has expired. Nothing was paid: a payment that was still on its way goes back to your wallet.</p>
    <form method="post" action="/order"><button class="button" type="submit">Get a new invoice</button></form>
  </div>

  <div id="claimed" hidden>
    <p>This order was paid and its invite link has been shown, once. If you no longer have it, send this payment hash to the group's admin:</p>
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
function showPending(order) {
  if (!$("qr").firstChild) {
    $("qr").innerHTML = order.qr;
    $("qr").href = "lightning:" + order.invoice;
    $("copy").onclick = async () => {
      await navigator.clipboard.writeText(order.invoice);
      $("copy").textContent = "Copied";
      setTimeout(() => ($("copy").textContent = "Copy invoice"), 1500);
    };
    const tick = () => {
      const s = Math.max(0, order.expires_at - Math.floor(Date.now() / 1000));
      $("left").textContent = "Expires in " + Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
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
