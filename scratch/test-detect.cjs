const http = require('http');

const data = JSON.stringify({
  prompt: "Make a funny video of a cat stealing pizza from a dog"
});

const req = http.request({
  hostname: '127.0.0.1',
  port: 3000,
  path: '/api/creator/detect-config',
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
