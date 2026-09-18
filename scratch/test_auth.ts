import { initializeApp } from 'firebase/app';
import { getAuth, fetchSignInMethodsForEmail } from 'firebase/auth';
import * as fs from 'fs';

const firebaseConfigData = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));

async function testAuth() {
  const app = initializeApp(firebaseConfigData);
  const auth = getAuth(app);
  try {
    const methods = await fetchSignInMethodsForEmail(auth, 'test@example.com');
    console.log('Firebase Auth connected successfully. Methods for test email:', methods);
  } catch (err: any) {
    console.log('Firebase Auth test error code:', err.code, 'message:', err.message);
  }
}

testAuth();
