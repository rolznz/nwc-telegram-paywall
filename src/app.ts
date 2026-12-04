import type { IncomingMessage, ServerResponse } from "node:http";
import { createHash, randomBytes } from "node:crypto";
import QRCode from "qrcode";
import { Nip47WalletError } from "@getalby/sdk/nwc";
import { homePage, orderPage, notFoundPage, ICON_SVG } from "./pages.ts";
import type { Config } from "./config.ts";
import type { Telegram } from "./telegram.ts";
import type { Wallet, WalletConnection } from "./wallet.ts";

// What /api/order/<id> answers.
export type OrderStatus =
  | { status: "pending"; invoice: string; qr: string; expires_at: number }
  | { status: "expired" }
  | { status: "paid"; link: string }
  | { status: "claimed" };

interface AppOptions {
  config: Config;
  wallet: Wallet;
  telegram: Pick<Telegram, "createInviteLink">;
  now?: () => number;
}

export const INVOICE_EXPIRY_SECONDS = 10 * 60;
// One new invoice per this many seconds, for the whole site: each one is a
// request to the wallet.
export const ORDER_INTERVAL_SECONDS = 30;

// The app keeps nothing about an order: the wallet does. Each order is a hold
// invoice, which the wallet holds as "accepted" once it is paid, until the app
// settles it. The first check that finds it accepted makes the invite link and
// settles; the wallet lets only one settle through, so one payment gives one
// link, on any number of machines. Returns a handler for node:http.
export function createApp({ config, wallet, telegram, now = () => Date.now() }: AppOptions) {
  // An order's id is its invoice's payment hash.
  const paymentHashOf = (id: string) => (/^[0-9a-f]{64}$/.test(id) ? id : null);

  let lastOrder = -Infinity; // when the last invoice was asked for

  function allowOrder(): boolean {
    if (now() - lastOrder < ORDER_INTERVAL_SECONDS * 1000) return false;
    lastOrder = now();
    return true;
  }

  async function orderStatus(wallet: WalletConnection, hash: string): Promise<OrderStatus | null> {
    let tx;
    try {
      tx = await wallet.lookupInvoice({ payment_hash: hash });
    } catch (err) {
      if (err instanceof Nip47WalletError && err.code === "NOT_FOUND") return null;
      throw err;
    }

    if (tx.state === "pending" && tx.expires_at * 1000 > now()) {
      return {
        status: "pending",
        invoice: tx.invoice,
        qr: await QRCode.toString(tx.invoice.toUpperCase(), { type: "svg", margin: 0 }),
        expires_at: tx.expires_at,
      };
    }

    if (tx.state === "accepted") {
      // The preimage that settles the invoice was put in its metadata when it was
      // made. A held invoice without one is not an order of this app.
      const preimage = tx.metadata?.preimage;
      if (typeof preimage !== "string") return null;
      const link = await telegram.createInviteLink(`paid ${hash.slice(0, 16)}`);
      // Throws if another request settled it first: then that one gave out its
      // link, and this link is never shown to anyone.
      await wallet.settleHoldInvoice({ preimage });
      return { status: "paid", link };
    }

    // Settled: the link went out with the request that settled it.
    if (tx.state === "settled") return { status: "claimed" };

    // Never paid in time, or held too long without a check and given back.
    return { status: "expired" };
  }

  function send(res: ServerResponse, status: number, type: string, body: string, headers: Record<string, string> = {}) {
    res.writeHead(status, {
      "content-type": type,
      "cache-control": "no-store",
      // The order's address is what gives the invite: never pass it on to other sites.
      "referrer-policy": "no-referrer",
      ...headers,
    });
    res.end(body);
  }
  const html = (res: ServerResponse, status: number, body: string) => send(res, status, "text/html; charset=utf-8", body);
  const json = (res: ServerResponse, status: number, body: object) => send(res, status, "application/json", JSON.stringify(body));

  return async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    try {
      const pathname = (req.url ?? "/").split("?")[0];

      if (req.method === "GET" && pathname === "/") {
        return html(res, 200, homePage(config));
      }

      if (req.method === "GET" && pathname === "/icon.svg") {
        return send(res, 200, "image/svg+xml", ICON_SVG, { "cache-control": "public, max-age=86400" });
      }

      if (req.method === "POST" && pathname === "/order") {
        if (!allowOrder()) {
          return html(res, 429, notFoundPage(config, "Someone else just asked for an invoice. Try again in half a minute."));
        }
        const preimage = randomBytes(32);
        const hash = createHash("sha256").update(preimage).digest("hex");
        await wallet.connect((connection) =>
          connection.makeHoldInvoice({
            amount: config.priceSats * 1000,
            description: config.title,
            expiry: INVOICE_EXPIRY_SECONDS,
            payment_hash: hash,
            metadata: { preimage: preimage.toString("hex") },
          }),
        );
        return send(res, 303, "text/plain", "", { location: `/order/${hash}` });
      }

      const page = /^\/order\/([^/]+)$/.exec(pathname);
      if (req.method === "GET" && page) {
        const hash = paymentHashOf(page[1]);
        if (!hash) return html(res, 404, notFoundPage(config, "This page does not exist."));
        return html(res, 200, orderPage(config, hash));
      }

      const api = /^\/api\/order\/([^/]+)$/.exec(pathname);
      if (req.method === "GET" && api) {
        const hash = paymentHashOf(api[1]);
        const status = hash && (await wallet.connect((connection) => orderStatus(connection, hash)));
        if (!status) return json(res, 404, { status: "not_found" });
        return json(res, 200, status);
      }

      return html(res, 404, notFoundPage(config, "This page does not exist."));
    } catch (err) {
      console.error(err);
      // The payment page's checks get JSON and simply try again; a person gets a page.
      if (req.url?.startsWith("/api/")) return json(res, 502, { status: "error" });
      return html(res, 502, notFoundPage(config, "The wallet or Telegram could not be reached. Try again in a moment."));
    }
  };
}
