import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import * as fs from 'fs';

const firebaseConfigData = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));

async function testAuthCreate() {
  const app = initializeApp(firebaseConfigData);
  const auth = getAuth(app);
  try {
    const res = await createUserWithEmailAndPassword(auth, 'testglowai@example.com', 'Password123!');
    console.log('Created user:', res.user.uid);
  } catch (err: any) {
    console.log('Error creating user:', err.code, err.message);
  }
}

testAuthCreate();
