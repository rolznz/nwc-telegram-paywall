// Round trips against real test wallets from https://faucet.nwc.dev (needs network):
// one is the seller's wallet the app makes invoices with, the other pays them.
// Telegram is the only stand-in: it hands out numbered links and counts them.

import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { NWCClient } from "@getalby/sdk/nwc";
import { createWallet } from "../src/wallet.ts";
import type { Config } from "../src/config.ts";
import type { OrderStatus } from "../src/app.ts";
import { createApp, INVOICE_EXPIRY_SECONDS, ORDER_INTERVAL_SECONDS } from "../src/app.ts";

const PRICE_SATS = 21;

async function faucetWallet(): Promise<TestWallet> {
  const res = await fetch("https://faucet.nwc.dev?balance=10000", { method: "POST" });
  assert.equal(res.status, 200, "faucet.nwc.dev gave no wallet");
  const nwcUrl = (await res.text()).trim();
  return { nwcUrl, client: new NWCClient({ nostrWalletConnectUrl: nwcUrl }) };
}

type TestWallet = { nwcUrl: string; client: NWCClient };
let seller: TestWallet, payer: TestWallet;
const servers: Server[] = [];

before(async () => {
  [seller, payer] = await Promise.all([faucetWallet(), faucetWallet()]);
});
after(() => {
  for (const server of servers) server.close();
  seller.client.close();
  payer.client.close();
});

// A running copy of the app with its own memory, as after a restart.
// `clock.ahead` moves its idea of the time forward, in seconds.
async function startApp() {
  const clock = { ahead: 0 };
  const links: string[] = [];
  const telegram = {
    async createInviteLink(name: string) {
      links.push(name);
      return `https://t.me/+invite${links.length}`;
    },
  };
  const config: Config = {
    nwcUrl: seller.nwcUrl,
    botToken: "",
    chatId: "",
    priceSats: PRICE_SATS,
    title: "Test group",
    description: "",
    imageUrl: "",
    linkUrl: "",
    linkText: "",
    port: 0,
  };
  const app = createApp({ config, wallet: createWallet(seller.nwcUrl), telegram, now: () => Date.now() + clock.ahead * 1000 });
  const server = createServer(app);
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return {
    clock,
    links,
    get: (path: string) => fetch(base + path),
    post: (path: string) => fetch(base + path, { method: "POST", redirect: "manual" }),
    status: async (id: string) => (await (await fetch(`${base}/api/order/${id}`)).json()) as OrderStatus,
    async order() {
      const res = await this.post("/order");
      assert.equal(res.status, 303);
      return res.headers.get("location")!.replace("/order/", "");
    },
  };
}

test("the front page shows the title and the price", async () => {
  const app = await startApp();
  const html = await (await app.get("/")).text();
  assert.match(html, /Test group/);
  assert.match(html, /Pay 21 sats to join/);

  const icon = await app.get("/icon.svg");
  assert.equal(icon.headers.get("content-type"), "image/svg+xml");
  assert.match(await icon.text(), /^<svg/);
});

const walletState = async (id: string) => (await seller.client.lookupInvoice({ payment_hash: id })).state;

// Pays an order's invoice and waits until the seller's wallet holds the payment.
// The payer's own call only returns once the app settles, so it is not waited for.
async function payAndHold(id: string, invoice: string) {
  payer.client.payInvoice({ invoice }).catch(() => {});
  while ((await walletState(id)) !== "accepted") await new Promise((resolve) => setTimeout(resolve, 500));
}

test("a paid order gives its invite link once", async () => {
  const app = await startApp();
  const id = await app.order();
  assert.equal((await app.get(`/order/${id}`)).status, 200);

  const pending = await app.status(id);
  assert.equal(pending.status, "pending");
  assert.match(pending.invoice, /^ln/);
  assert.match(pending.qr, /<svg/);

  await payAndHold(id, pending.invoice);
  assert.equal(app.links.length, 0); // nothing is made before a page checks

  const paid = await app.status(id);
  assert.deepEqual(paid, { status: "paid", link: "https://t.me/+invite1" });
  assert.equal(await walletState(id), "settled");

  // Every later look, here or on another machine, gets no link.
  assert.deepEqual(await app.status(id), { status: "claimed" });
  const other = await startApp();
  assert.deepEqual(await other.status(id), { status: "claimed" });
  assert.equal(app.links.length, 1);
  assert.equal(other.links.length, 0);
});

test("two checks at the same moment give out one link between them", async () => {
  const app = await startApp();
  const id = await app.order();
  const pending = await app.status(id);
  assert.equal(pending.status, "pending");
  await payAndHold(id, pending.invoice);

  const answers = await Promise.all([app.status(id), app.status(id)]);
  assert.equal(answers.filter((answer) => answer.status === "paid").length, 1);
  assert.deepEqual(await app.status(id), { status: "claimed" });
});

test("an unpaid order expires after ten minutes", async () => {
  const app = await startApp();
  const id = await app.order();
  assert.equal((await app.status(id)).status, "pending");
  app.clock.ahead = INVOICE_EXPIRY_SECONDS + 5;
  assert.deepEqual(await app.status(id), { status: "expired" });
  assert.equal(app.links.length, 0);
});

test("a payment hash the wallet does not know is no order", async () => {
  const app = await startApp();
  const res = await app.get(`/api/order/${"ab".repeat(32)}`);
  assert.equal(res.status, 404);
  assert.deepEqual(await res.json(), { status: "not_found" });
  assert.equal((await app.get("/order/not-a-payment-hash")).status, 404);
  assert.equal(app.links.length, 0);
});

test("one new invoice per half minute, for the whole site", async () => {
  const app = await startApp();
  await app.order();
  assert.equal((await app.post("/order")).status, 429);
  app.clock.ahead = ORDER_INTERVAL_SECONDS + 1;
  await app.order();
});
