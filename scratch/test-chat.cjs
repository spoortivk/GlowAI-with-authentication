const http = require('http');

async function sendChat(question, activeVideoConfig = null) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({
      messages: [],
      userProfile: { userId: "test_user", name: "Alex" },
      question,
      activeVideoConfig
    });

    const req = http.request({
      hostname: '127.0.0.1',
      port: 3000,
      path: '/api/chat',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    }, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch {
          resolve({ status: res.statusCode, raw: body });
        }
      });
    });

    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

async function run() {
  console.log('--- TEST 1: Initial Prompt -> Video Blueprint Card ---');
  const res1 = await sendChat("Make a funny video of a cat stealing pizza from a dog");
  console.log('Status:', res1.status);
  console.log('Answer preview:', res1.data?.answer?.slice(0, 100) + '...');
  console.log('VideoConfig detected:', {
    category: res1.data?.videoConfig?.category,
    duration: res1.data?.videoConfig?.duration,
    aspectRatio: res1.data?.videoConfig?.aspectRatio,
    visualStyle: res1.data?.videoConfig?.visualStyle
  });

  const activeConfig = res1.data?.videoConfig;

  console.log('\n--- TEST 2: Conversational Modification -> Updated Config ---');
  const res2 = await sendChat("make it 15 seconds and 16:9", activeConfig);
  console.log('Status:', res2.status);
  console.log('Answer preview:', res2.data?.answer?.slice(0, 100) + '...');
  console.log('Updated VideoConfig:', {
    duration: res2.data?.videoConfig?.duration,
    aspectRatio: res2.data?.videoConfig?.aspectRatio,
    format: res2.data?.videoConfig?.format
  });

  console.log('\n--- TEST 3: Inspire Me Intent ---');
  const res3 = await sendChat("Inspire me with video ideas");
  console.log('Status:', res3.status);
  console.log('Ideas count:', res3.data?.videoIdeas?.length);
  console.log('First idea:', res3.data?.videoIdeas?.[0]?.title);
}

run().catch(console.error);
