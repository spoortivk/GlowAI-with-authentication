import dotenv from "dotenv";
dotenv.config();

import {
  generateCreativeStoryPackage,
  isKlingBalanceError,
  getEnvKey
} from "../server/creatorStudioHandler";

async function testPipeline() {
  console.log("=== Testing Provider Env Keys ===");
  console.log("Runway Key:", getEnvKey("RUNWAY_API_KEY") ? "Configured (Hidden)" : "Missing");
  console.log("Kling Key:", getEnvKey("KLING_API_KEY") ? "Configured (Hidden)" : "Missing");
  console.log("ElevenLabs Key:", getEnvKey("ELEVENLABS_API_KEY") ? "Configured (Hidden)" : "Missing");

  console.log("\n=== Testing isKlingBalanceError helper ===");
  console.log("Code 1102:", isKlingBalanceError(1102, "Error")); // true
  console.log("Balance text:", isKlingBalanceError(400, "Account balance not enough")); // true
  console.log("Generic text:", isKlingBalanceError(500, "Internal error")); // false

  console.log("\n=== Testing generateCreativeStoryPackage (Live Call) ===");
  const testPrompt = "A funny cat stealing pizza while golden retriever sleeps";
  const project = await generateCreativeStoryPackage(
    testPrompt,
    10,
    "English",
    "9:16",
    "test_user",
    null,
    async () => ({})
  );

  console.log("Project ID:", project.id);
  console.log("Video Ready:", project.videoReady);
  console.log("Active Provider:", project.providerDetails?.video?.activeProvider);
  console.log("Provider Message:", project.providerDetails?.video?.message);
  console.log("Pipeline Steps:");
  for (const step of project.pipelineSteps || []) {
    console.log(` - [${step.status}] ${step.label}: ${step.details} ${step.error ? `(Error: ${step.error})` : ""}`);
  }
}

testPipeline();
