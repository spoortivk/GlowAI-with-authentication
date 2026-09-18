import { GoogleGenAI } from "@google/genai";
import * as dotenv from "dotenv";
dotenv.config();

async function testVeo() {
  const apiKey = process.env.GEMINI_API_KEY;
  const ai = new GoogleGenAI({ apiKey });
  console.log("Testing Veo without durationSeconds...");
  try {
    const operation = await (ai.models as any).generateVideos({
      model: "veo-3.1-fast-generate-preview",
      source: {
        prompt: "A cute orange cat walking on a kitchen table, cinematic lighting, 9:16 vertical"
      },
      config: {
        aspectRatio: "9:16"
      }
    });
    console.log("Veo operation returned successfully:", operation?.name, operation?.done);
  } catch (err: any) {
    console.log("Veo call error:", err?.message || err);
  }
}

testVeo();
