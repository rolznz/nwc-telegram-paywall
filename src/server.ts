import { createServer } from "node:http";
import { loadConfig } from "./config.ts";
import { createTelegram } from "./telegram.ts";
import { createWallet } from "./wallet.ts";
import { createApp } from "./app.ts";

const config = loadConfig();
const wallet = createWallet(config.nwcUrl);
const telegram = createTelegram(config);

// Fail at startup, not at the first paying visitor, if the bot can't see the group.
console.log(`Selling invites to "${await telegram.groupTitle()}" for ${config.priceSats} sats`);

createServer(createApp({ config, wallet, telegram })).listen(config.port, () => {
  console.log(`Listening on :${config.port}`);
});
