const http = require('http');

const config = {
  id: "cfg_test_final_" + Date.now(),
  prompt: "Make a funny video of a cat stealing pizza from a dog",
  ideaSummary: "Cat steals pizza from a sleeping dog",
  category: "animal",
  format: "YouTube Short",
  duration: 15,
  aspectRatio: "9:16",
  visualStyle: "Photorealistic",
  tone: "Funny & Mischievous",
  characters: [
    { name: "Leo the Cat", type: "Cat", role: "Sneaky cat" },
    { name: "Buster the Dog", type: "Bulldog", role: "Sleeping dog" }
  ],
  voiceMode: "Multi-character voices",
  musicStyle: "Playful pizzicato strings",
  sfxStyle: "Tiptoe steps, snoring",
  captions: true,
  mode: "fast",
  status: "detected"
};

const data = JSON.stringify({
  config,
  userId: "user_test",
  language: "English"
});

console.log("Submitting video generation to /api/creator/generate-final...");
const req = http.request({
  hostname: '127.0.0.1',
  port: 3000,
  path: '/api/creator/generate-final',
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
      const parsed = JSON.parse(body);
      console.log('SUCCESS:', parsed.success);
      if (parsed.project) {
        console.log('PROJECT TITLE:', parsed.project.story?.title);
        console.log('VIDEO READY:', parsed.project.videoReady);
        console.log('FINAL VIDEO URL:', parsed.project.finalVideoUrl);
        console.log('SCENES COUNT:', parsed.project.scenes?.length);
        console.log('CHARACTERS COUNT:', parsed.project.characters?.length);
        console.log('PROVIDER STATUS:', parsed.project.providerStatus);
        console.log('ACTIVE PROVIDER:', parsed.project.providerDetails?.video?.activeProvider);
      }
    } catch {
      console.log('RAW BODY:', body.slice(0, 500));
    }
  });
});

req.on('error', (e) => console.error('ERROR:', e.message));
req.write(data);
req.end();
