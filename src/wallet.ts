import { NWCClient } from "@getalby/sdk/nwc";

// The wallet calls the app makes while answering one request.
export type WalletConnection = Pick<NWCClient, "makeHoldInvoice" | "lookupInvoice" | "settleHoldInvoice">;

export interface Wallet {
  // Runs `use` with a connection of its own, closed when it is done. No connection
  // is kept between requests, so nothing can go stale while the machine is suspended.
  connect<T>(use: (wallet: WalletConnection) => Promise<T>): Promise<T>;
}

export function createWallet(nwcUrl: string): Wallet {
  return {
    async connect(use) {
      const client = new NWCClient({ nostrWalletConnectUrl: nwcUrl });
      try {
        return await use(client);
      } finally {
        client.close();
      }
    },
  };
}
