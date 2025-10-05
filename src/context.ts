import type { Message } from "discord.js";

export type Context = {
  messages: {
    content: string;
    id: string;
  }[];
  eveId: string;
};

export const getContext = async (
  message: Message,
  clientId: string,
): Promise<Context> => {
  const lastMessages = await message.channel.messages
    .fetch({ limit: 10 })
    .then((messages) =>
      messages.map((m) => {
        const content = m.content.replace(/<@!?\d+>/g, (mention) => {
          const userId = mention.replace(/<@!?|>/g, "");
          const user = m.client.users.cache.get(userId);
          return user ? `@${user.username}` : mention;
        });
        return { content: m.author?.username + ": " + content, id: m.id };
      }),
    );

  return { messages: lastMessages, eveId: clientId };
};
