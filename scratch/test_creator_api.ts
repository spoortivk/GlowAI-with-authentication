async function testEndpoints() {
  const baseUrl = 'http://localhost:3000';
  console.log('Testing server health at:', baseUrl);

  try {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    console.log('Health status:', healthRes.status, await healthRes.json());
  } catch (err: any) {
    console.log('Health check error:', err.message);
    return;
  }

  try {
    const provRes = await fetch(`${baseUrl}/api/creator/providers/status`);
    console.log('Providers status:', provRes.status, await provRes.json());
  } catch (err: any) {
    console.log('Providers status error:', err.message);
  }

  try {
    const voiceRes = await fetch(`${baseUrl}/api/creator/generate-voice`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Hello world', voiceId: 'pNInz6obpgDQGcFmaJgB' })
    });
    console.log('Voice unconfigured test:', voiceRes.status, await voiceRes.json());
  } catch (err: any) {
    console.log('Voice test error:', err.message);
  }

  try {
    const videoRes = await fetch(`${baseUrl}/api/creator/video-generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider: 'kling', prompt: 'Funny cat' })
    });
    console.log('Video provider test:', videoRes.status, await videoRes.json());
  } catch (err: any) {
    console.log('Video test error:', err.message);
  }

  try {
    console.log('Generating test comedy project...');
    const genRes = await fetch(`${baseUrl}/api/creator/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: 'Make a very funny 45-second story about a cat stealing pizza from a dog.',
        duration: 45,
        language: 'English',
        format: '9:16'
      })
    });
    const genData: any = await genRes.json();
    console.log('Generation status:', genRes.status, 'Success:', genData.success);
    if (genData.project) {
      console.log('Project Title:', genData.project.story?.title);
      console.log('Hook:', genData.project.story?.openingHook);
      console.log('Punchline:', genData.project.story?.punchline);
      console.log('Scenes count:', genData.project.scenes?.length);
      console.log('Dialogue count:', genData.project.dialogue?.length);
      console.log('CapCut timeline count:', genData.project.capcutEditingPlan?.timeline?.length);
      console.log('Checklist count:', genData.project.productionChecklist?.length);
    }
  } catch (err: any) {
    console.log('Generate test error:', err.message);
  }
}

testEndpoints();
