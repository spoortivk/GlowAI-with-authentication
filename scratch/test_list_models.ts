import { GoogleGenAI } from "@google/genai";
import * as dotenv from "dotenv";
dotenv.config();

async function listModels() {
  const apiKey = process.env.GEMINI_API_KEY;
  const ai = new GoogleGenAI({ apiKey });
  try {
    const pager = await ai.models.list();
    const videoModels: string[] = [];
    for await (const m of pager) {
      if (m.name?.includes("veo") || m.name?.includes("video")) {
        videoModels.push(m.name);
      }
    }
    console.log("Matching video models:", videoModels);
  } catch (err: any) {
    console.log("List models error:", err?.message || err);
  }
}

listModels();
