import type { Message } from "discord.js";
import { getSessionId } from "./bot.js";
import { handleWebhookError } from "./errorHandler.js";
import { createJwt } from "./auth";
import type { Context } from "./context.js";

export const respond = async (message: Message, context: Context) => {
  if ("sendTyping" in message.channel) await message.channel.sendTyping();
  const typingInterval = setInterval(async () => {
    if ("sendTyping" in message.channel) await message.channel.sendTyping();
  }, 10000);

  const sessionId = getSessionId(message.author.id, message.channel.id);

  try {
    const chatInput = (message.content = message.content.replace(
      /<@!?\d+>/g,
      (match) => {
        const userId = match?.match(/\d+/)?.[0] ?? "";
        const user = message?.guild?.members.cache.get(userId);
        return user ? `@${user.displayName}` : match;
      },
    ));
    const jwtToken = await createJwt(message.guild?.id ?? "");
    console.debug("Created JWT token:", {
      jwtToken,
      guildId: message.guild?.id,
    });
    // Send message content to webhook
    const payload = {
      sessionId,
      action: "sendMessage",
      chatInput,
      user: message.author.username,
      channelId: message.channel.id,
      lastMessages: context.messages,
      jwtToken,
    };
    console.debug("Sending message to webhook:", payload);
    const webhookResponse = await fetch(process.env.WEBHOOK_URL ?? "", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${jwtToken ?? ""}`,
      },
      body: JSON.stringify(payload),
    });

    if (!webhookResponse.ok) {
      console.error(
        "Webhook response not OK:",
        webhookResponse.status,
        await webhookResponse.text(),
      );
      throw new Error(
        `Webhook request failed with status ${webhookResponse.status}`,
      );
    }

    const responseData = await webhookResponse.json();

    clearInterval(typingInterval);

    console.debug("response data: ", responseData);
    let response = Buffer.from(responseData.output ?? "", "base64")
      .toString("utf-8")
      .replaceAll("\n\n", "\n");
    response ||= "No response from the bot";
    console.debug("Webhook response:", responseData);
    // Reply to the original message with the webhook response
    await message.reply({
      content: response,
      failIfNotExists: false,
    });
  } catch (error) {
    clearInterval(typingInterval);
    if (error instanceof Error) handleWebhookError(error, message);
    else console.error("Error processing response:", error);
  }
};
