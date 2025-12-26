
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const getCatResponse = async (catName: string, userMessage: string, history: { sender: string, text: string }[]) => {
  try {
    const chatHistory = history.map(h => `${h.sender === 'user' ? 'Human' : catName}: ${h.text}`).join('\n');
    
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `You are a cat named ${catName}. You are chatting with a human. You are friendly, slightly aloof, and occasionally use cat-like puns or meows. 
      Current conversation:
      ${chatHistory}
      Human: ${userMessage}
      
      Respond as ${catName} would, in a short and engaging way.`,
      config: {
        temperature: 0.8,
        maxOutputTokens: 150,
      }
    });

    return response.text || "Meow? (Something went wrong, but I'm still cute!)";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Meow... (My connection to the cat dimension is weak right now.)";
  }
};
