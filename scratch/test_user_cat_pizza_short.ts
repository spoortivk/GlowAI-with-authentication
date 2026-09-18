async function testCatPizzaShort() {
  const baseUrl = 'http://localhost:3000';
  const prompt = "Create a funny 30-second realistic YouTube Short about a cat stealing pizza from a dog. Give them funny natural voices, dialogue, animal sounds, background music and captions.";

  console.log("=== SENDING USER PROMPT TO GLOWBOT AI CHATBOT ===");
  console.log("Prompt:", prompt);

  const res = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: prompt, userId: 'test_creator_user' })
  });

  if (!res.ok) {
    throw new Error(`Chat request failed with status: ${res.status}`);
  }

  const data = await res.json();
  console.log("\n=== GLOWBOT CHAT RESPONSE ===");
  console.log("Answer snippet:", data.answer);
  console.log("isCreator:", data.isCreator);
  console.log("\n=== CREATOR PROJECT PIPELINE STATUS ===");
  console.log("Project ID:", data.creatorProject?.id);
  console.log("Video Ready:", data.creatorProject?.videoReady);
  console.log("Status Title:", data.creatorProject?.statusTitle);
  console.log("Final Video URL:", data.creatorProject?.finalVideoUrl || "None (honest unconfigured state)");
  console.log("Story Title:", data.creatorProject?.story?.title);
  console.log("Characters:", data.creatorProject?.characters?.map((c: any) => `${c.name} (${c.role})`));
  console.log("Scenes count:", data.creatorProject?.scenes?.length);
  console.log("Dialogue lines count:", data.creatorProject?.dialogue?.length);
  console.log("Sound effects count:", data.creatorProject?.soundEffects?.length);
  console.log("Captions count:", data.creatorProject?.captions?.length);
  console.log("YouTube Titles:", data.creatorProject?.youtubeTitles);

  console.log("\n=== REAL BACKEND PIPELINE STEPS ===");
  data.creatorProject?.pipelineSteps?.forEach((step: any) => {
    const icon = step.status === 'completed' ? '✓' : step.status === 'unavailable' ? '⚠️' : '◯';
    console.log(`${icon} [${step.id.padEnd(10)}] ${step.label.padEnd(25)} -> ${step.status.toUpperCase()} (${step.details})`);
  });

  console.log("\n=== PROVIDER DETAILS ===");
  console.log("ElevenLabs:", data.creatorProject?.providerDetails?.elevenlabs);
  console.log("Video Provider:", data.creatorProject?.providerDetails?.video);
  console.log("FFmpeg:", data.creatorProject?.providerDetails?.ffmpeg);

  // Validate Zero-Fake Policy
  if (data.creatorProject?.videoReady && !data.creatorProject?.finalVideoUrl) {
    throw new Error("FAILED ZERO-FAKE POLICY: Marked videoReady as true without a real video URL!");
  }

  if (data.creatorProject?.finalVideoUrl?.includes("fake") || data.creatorProject?.finalVideoUrl?.includes("placeholder")) {
    throw new Error("FAILED ZERO-FAKE POLICY: Found fake video URL!");
  }

  console.log("\n✅ ZERO-FAKE POLICY VERIFIED: System reports honest real status without fabricating media.");
}

testCatPizzaShort().catch((err) => {
  console.error("Test error:", err);
  process.exit(1);
});
