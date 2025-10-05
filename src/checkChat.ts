import type { Message } from "discord.js";
import { handleWebhookError } from "./errorHandler";
import type { Context } from './context';

type CheckChatResponse = {
	shouldAnswer: boolean;
	reasons: string[];
	messages: string[];
};

export const checkChat = async (message: Message, context: Context): Promise<CheckChatResponse> => {
	const channelId = message.channel.id;
	const WEBHOOK_URL_CHAT_CHECK = process.env.WEBHOOK_URL_CHAT_CHECK ?? "NO_URL";
  const { eveId, messages } = context;
	try {
		const response = await fetch(WEBHOOK_URL_CHAT_CHECK, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				channelId,
				message: message.content,
				from: message.author.username,
				botId: eveId,
				date: new Date().toISOString(),
				lastMessages: messages,
			}),
		});
		const responseData = await response.json();
		console.debug("Chat check response:", responseData);
		return responseData["shouldAnswer"] ?? false;
	} catch (error) {
		let errorMessage = "Error processing chat check";
		if (error instanceof Error) {
			errorMessage = error.message;
			handleWebhookError(error, message);
		} else console.error("Error processing chat check:", error);
		return { shouldAnswer: false, reasons: [errorMessage], messages: [] };
	}
};
