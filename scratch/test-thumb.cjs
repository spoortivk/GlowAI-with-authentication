const http = require('http');

const data = JSON.stringify({
  prompt: "A mischievous orange cat wearing sunglasses sneaking away with a pepperoni pizza slice while an English bulldog sleeps in the background, cinematic 4k YouTube thumbnail, vibrant lighting",
  projectId: "test_proj_thumb",
  textOverlay: "HE DID WHAT?!"
});

const req = http.request({
  hostname: '127.0.0.1',
  port: 3000,
  path: '/api/creator/generate-thumbnail',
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
      console.log('THUMBNAIL URL:', parsed.thumbnailUrl ? parsed.thumbnailUrl.slice(0, 100) + '...' : null);
    } catch {
      console.log('RAW BODY:', body.slice(0, 200));
    }
  });
});

req.on('error', (e) => console.error('ERROR:', e.message));
req.write(data);
req.end();
