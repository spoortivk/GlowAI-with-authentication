const http = require('http');

const initialConfig = {
  id: "cfg_test_123",
  prompt: "Make a funny video of a cat stealing pizza from a dog",
  ideaSummary: "Funny video of a cat stealing pizza from a dog",
  category: "animal",
  format: "YouTube Short",
  duration: 20,
  aspectRatio: "9:16",
  visualStyle: "Photorealistic",
  tone: "Funny & Mischievous",
  characters: [],
  voiceMode: "Multi-character voices",
  musicStyle: "Playful pizzicato",
  sfxStyle: "Tiptoe steps",
  captions: true,
  mode: "fast",
  status: "detected"
};

const data = JSON.stringify({
  currentConfig: initialConfig,
  modificationPrompt: "make it 15s and 16:9 landscape"
});

const req = http.request({
  hostname: '127.0.0.1',
  port: 3000,
  path: '/api/creator/modify-config',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(data)
  }
}, (res) => {
  let body = '';
  res.on('data', chunk => body += chunk);
  res.on('end', () => {
    console.log('STATUS:', res.statusCode);
    try {
      console.log('RESPONSE:', JSON.stringify(JSON.parse(body), null, 2));
    } catch {
      console.log('RAW BODY:', body);
    }
  });
});

req.on('error', (e) => {
  console.error('ERROR:', e.message);
});

req.write(data);
req.end();
