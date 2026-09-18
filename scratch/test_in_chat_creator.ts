// Native Node 18+ fetch is used

async function testInChatCreator() {
  const baseUrl = 'http://localhost:3000';

  console.log('--- 1. Testing Pure Creator Prompt in /api/chat ---');
  const creatorPrompt = "Create a funny 60-second YouTube Short about a golden retriever named Max who dreams of becoming a famous chef. Make it realistic, cinematic, emotional and funny. Give Max a cute character voice and a natural human narrator. Add dialogue, sound effects, captions and YouTube metadata.";
  
  const creatorRes = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: creatorPrompt, userId: 'test_user_max' })
  });

  if (!creatorRes.ok) {
    throw new Error(`Creator chat request failed with status: ${creatorRes.status}`);
  }

  const creatorData = await creatorRes.json();
  console.log('Glowbot Answer Snippet:', creatorData.answer?.slice(0, 150) + '...');
  console.log('isCreator:', creatorData.isCreator);
  console.log('Project ID:', creatorData.creatorProject?.id);
  console.log('Story Title:', creatorData.creatorProject?.story?.title);
  console.log('Characters Count:', creatorData.creatorProject?.characters?.length);
  console.log('Scenes Count:', creatorData.creatorProject?.scenes?.length);
  console.log('Dialogue Lines Count:', creatorData.creatorProject?.dialogue?.length);
  console.log('YouTube Titles:', creatorData.creatorProject?.youtubeTitles);
  console.log('Provider Status:', creatorData.creatorProject?.providerStatus);

  if (!creatorData.creatorProject || !creatorData.isCreator) {
    throw new Error('FAILED: creatorProject was not returned for creator prompt!');
  }

  console.log('\n--- 2. Testing Pure Skincare Prompt in /api/chat ---');
  const skinPrompt = "My skin looks oily. What routine should I follow?";
  const skinRes = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: skinPrompt, userId: 'test_user_skin' })
  });

  const skinData = await skinRes.json();
  console.log('Skincare Answer Snippet:', skinData.answer?.slice(0, 120) + '...');
  console.log('Has creator project:', !!skinData.creatorProject);

  if (skinData.creatorProject) {
    throw new Error('FAILED: Skincare prompt should NOT attach a creator project!');
  }

  console.log('\n--- 3. Testing Mixed Prompt in /api/chat ---');
  const mixedPrompt = "My skin is oily, and also create a funny YouTube Short about a cat.";
  const mixedRes = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: mixedPrompt, userId: 'test_user_mixed' })
  });

  const mixedData = await mixedRes.json();
  console.log('Mixed Answer Snippet:', mixedData.answer?.slice(0, 150) + '...');
  console.log('isCreator:', mixedData.isCreator);
  console.log('Has creator project:', !!mixedData.creatorProject);
  console.log('Story Title:', mixedData.creatorProject?.story?.title);

  if (!mixedData.creatorProject || !mixedData.isCreator) {
    throw new Error('FAILED: Mixed prompt did not attach creator project!');
  }

  console.log('\n✅ ALL IN-CHAT CREATOR TESTS PASSED PERFECTLY!');
}

testInChatCreator().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
