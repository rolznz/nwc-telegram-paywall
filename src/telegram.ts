// The two Bot API calls the app needs. The bot must be an admin of the group
// with the "Invite users via link" right.

export interface Telegram {
  createInviteLink(name: string): Promise<string>;
  groupTitle(): Promise<string>;
}

interface Reply {
  ok: boolean;
  description?: string;
  result: { invite_link: string; title: string };
}

export function createTelegram({ botToken, chatId }: { botToken: string; chatId: string }): Telegram {
  async function call(method: string, params: object) {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, ...params }),
    });
    const body = (await res.json()) as Reply;
    if (!body.ok) throw new Error(`Telegram ${method}: ${body.description ?? res.status}`);
    return body.result;
  }

  return {
    // An invite link that stops working after one person has joined with it.
    async createInviteLink(name) {
      const result = await call("createChatInviteLink", { member_limit: 1, name });
      return result.invite_link;
    },
    // The group's title, to check the token and chat id at startup.
    async groupTitle() {
      const chat = await call("getChat", {});
      return chat.title;
    },
  };
}
