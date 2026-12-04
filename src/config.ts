// Everything that differs between deployments comes from the environment:
// page content and price from fly.toml's [env], the two secrets from `fly secrets`.

export interface Config {
  nwcUrl: string;
  botToken: string;
  chatId: string;
  priceSats: number;
  title: string;
  description: string;
  imageUrl: string;
  linkUrl: string;
  linkText: string;
  port: number;
}

function required(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const priceSats = Number(env.PRICE_SATS ?? 1000);
  if (!Number.isInteger(priceSats) || priceSats <= 0) {
    throw new Error("PRICE_SATS must be a whole number of sats above zero");
  }
  return {
    nwcUrl: required(env, "NWC_URL"),
    botToken: required(env, "TELEGRAM_BOT_TOKEN"),
    chatId: required(env, "TELEGRAM_CHAT_ID"),
    priceSats,
    title: env.PAGE_TITLE || "Join the group on Telegram",
    description: env.PAGE_DESCRIPTION || "",
    imageUrl: env.PAGE_IMAGE_URL || "",
    linkUrl: env.PAGE_LINK_URL || "",
    linkText: env.PAGE_LINK_TEXT || env.PAGE_LINK_URL || "",
    port: Number(env.PORT ?? 8080),
  };
}
