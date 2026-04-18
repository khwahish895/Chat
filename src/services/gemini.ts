import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export const geminiService = {
  async summarizeChat(messages: { sender: string; text: string }[]) {
    if (messages.length === 0) return "No messages to summarize.";
    
    const context = messages.slice(-50).map(m => `${m.sender}: ${m.text}`).join('\n');
    const prompt = `Summarize the following chat conversation concisely, focusing on the main topics and decisions made:\n\n${context}`;
    
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          systemInstruction: "You are a helpful assistant that summarizes chat conversations. Be concise and professional.",
        }
      });
      return response.text || "Could not generate summary.";
    } catch (error) {
      console.error("Summary generation error:", error);
      return "Failed to summarize.";
    }
  },

  async suggestReplies(messages: { sender: string; text: string }[]) {
    if (messages.length === 0) return [];

    const context = messages.slice(-10).map(m => `${m.sender}: ${m.text}`).join('\n');
    const prompt = `Based on the latest messages in this chat, suggest 3 quick, relevant, and helpful replies that I could send. Return them as a JSON array of strings.\n\nLatest messages:\n${context}`;

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        }
      });
      return JSON.parse(response.text || '[]');
    } catch (error) {
      console.error("Suggestion generation error:", error);
      return [];
    }
  }
};
