# nwc-telegram-paywall

A small web app that sells invites to a private Telegram group for sats.

A visitor sees your page, clicks the button, gets a Lightning invoice as a QR code and has ten minutes to pay it. Once it is paid, the page shows an invite link that works for one person. The payment goes straight to your own wallet through [Nostr Wallet Connect](https://nwc.dev) (NWC), and a Telegram bot you own makes the link.

There is no database, no admin panel and no account for the buyer. The app itself remembers nothing about an order: the wallet does. No invite link is made before the payment has arrived.

| The page | The invoice | After payment |
|---|---|---|
| <img src="docs/front.png" width="250" alt="The front page: a picture, the title, the price and a pay button"> | <img src="docs/invoice.png" width="250" alt="The invoice as a QR code with a countdown"> | <img src="docs/paid.png" width="250" alt="Payment received, with a button that opens the invite in Telegram"> |

The pictures are from a run with test wallets from [faucet.nwc.dev](https://faucet.nwc.dev). The pages follow the visitor's light or dark setting.

## What you need

A wallet with NWC that supports hold invoices, such as [Alby Hub](https://getalby.com/alby-hub) or [Rizful](https://rizful.com) (the NWC methods `make_hold_invoice`, `settle_hold_invoice` and `lookup_invoice`). Give the app a connection that cannot pay, so it can never spend. You can test it with a wallet from [faucet.nwc.dev](https://faucet.nwc.dev).

### The group

Use a group, not a channel: in a channel only admins can post. Two settings make the paid link the only way in:

- Keep the group private. With a public `@username` anyone can join without a link.
- Under Edit → Permissions, turn off "Add members". Regular members then can't add people and can't see an invite link.

Telegram gives every group a default invite link that can't be deleted. With "Add members" off, only admins see it. If it has ever been shared, revoke it (Edit → Invite links → the link's menu → Revoke): Telegram replaces it with a new one, which stays secret as long as nobody posts it. Every admin has such a link of their own, so keep the admins to yourself and the bot.

### The bot

1. Message [@BotFather](https://t.me/BotFather) and send `/newbot`.
2. Give it a display name, then a username that ends in `bot`.
3. Keep the token it replies with (`1234567890:AAH…`) like a password. `/revoke` in BotFather replaces a leaked one.
4. Add the bot to the group as an admin: Edit → Administrators → Add Admin, search for its username. Telegram offers to add it to the group in the same step.
5. Turn every admin right off except the one for inviting. Depending on the Telegram app it is called "Invite Users via Link", "Add Members" or "Add Users". This is the bot's own right, not the "Add members" switch under Permissions, which stays off.

The bot's links are extra links. They leave the default one alone, and they are listed under Edit → Invite links with the bot's name, each named `paid` plus the start of its payment hash.

### The group's id

Send any message in the group after adding the bot, then open `https://api.telegram.org/bot<token>/getUpdates` and look for `"chat":{"id":-100…`. That number, with its minus sign, is `TELEGRAM_CHAT_ID`. An empty answer means the bot is not in the group yet.

## Settings

| Variable | |
|---|---|
| `NWC_URL` | secret: the wallet connection, `nostr+walletconnect://…` |
| `TELEGRAM_BOT_TOKEN` | secret: the bot's token |
| `TELEGRAM_CHAT_ID` | the group's id, a negative number; on Fly set it with the secrets, not in `fly.toml` |
| `PRICE_SATS` | price of one invite, default `1000`; set `21` while trying it out |
| `PAGE_TITLE` | the page's heading, also the invoice's description |
| `PAGE_DESCRIPTION` | text under the heading, also shown when the page's link is shared (optional) |
| `PAGE_IMAGE_URL` | a picture above the heading, also the preview picture when the link is shared (optional) |
| `PAGE_LINK_URL`, `PAGE_LINK_TEXT` | a link at the bottom, such as your website (optional) |

## Run it locally

```bash
npm install
cp .env.example .env    # then fill it in
npm start               # http://localhost:8080
```

Needs Node 22.18 or newer: the app is TypeScript that Node runs as it is, with no build step. `npm run typecheck` checks the types. `.env` is ignored by git and left out of the Docker image.

## Deploy on Fly

Pick a name for the app (the site will be at `<name>.fly.dev`) and edit the `[env]` values in `fly.toml`, then:

```bash
fly apps create <name>
fly secrets set -a <name> NWC_URL='nostr+walletconnect://…' TELEGRAM_BOT_TOKEN='123:abc' TELEGRAM_CHAT_ID='-100…'
fly deploy -a <name> --ha=false
```

`-a <name>` takes the place of the `app` line in `fly.toml`.

`fly.toml` lets Fly suspend the machine while nobody is on the site and wake it for the next visitor. Nothing runs in the background: the wallet is only asked while a payment page is open and checking, about every 5 to 10 seconds. `--ha=false` keeps it at one machine, which is enough; more than one also works, since the app keeps nothing in memory that an order depends on.

## How it works without a database

Each order is a hold invoice: when the buyer pays, the wallet holds the payment as "accepted" and the buyer's wallet waits, until the app settles it.

- An order's address is its invoice's payment hash. The preimage that settles the invoice is stored in the invoice's metadata in your wallet, so the app needs no memory of it.
- Every check from the payment page looks the invoice up in the wallet, over a connection opened for that check and closed after it.
- The first check that finds the payment held makes the invite link, then settles the invoice, then shows the link. The wallet lets only one settle through, so one payment gives out one link, whatever the number of machines or checks at the same moment.
- Once settled, the order answers "already shown" for good. The buyer's browser has saved the link.
- A payment that nobody checks on (the buyer paid and closed the page) is never settled. Opening the order's page again while the wallet still holds it completes it; otherwise the payment goes back to the buyer when the hold runs out.

What that leaves open:

- The link is shown once. If that answer never reaches the buyer's browser, or they come back in another browser, they see their payment hash and a note to send it to the group's admin. The link is still unused in the group's invite list, named `paid` plus the start of that hash: send it to them.
- Two checks at the very same moment each make a link, but only the one that settles shows its link. The other stays in the invite list, unused and seen by nobody. The same happens if the wallet can't be reached for the settle; the next check tries again with a new link.
- An order can't be paid from the wallet that receives it. The wallet then reports the invoice as an outgoing payment, the app never sees it as held, and nothing is settled. To try the app out, pay from another wallet.
- Each machine makes one new invoice per 30 seconds. A second visitor inside that half minute is asked to try again, and someone asking over and over can keep others waiting.

## Tests

```bash
npm test
```

They need network: each run takes two test wallets from [faucet.nwc.dev](https://faucet.nwc.dev), one as the seller and one that really pays the invoices. Telegram is replaced by a stand-in.
