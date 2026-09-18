import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, getDoc, setDoc } from 'firebase/firestore';
import * as fs from 'fs';

const firebaseConfigData = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));

async function main() {
  const app = initializeApp(firebaseConfigData);
  const db = getFirestore(app);

  console.log('Querying existing users in Firestore...');
  const usersSnap = await getDocs(collection(db, 'users'));
  console.log(`Found ${usersSnap.size} user docs in 'users':`);
  for (const docSnap of usersSnap.docs) {
    console.log(`- Document ID: ${docSnap.id}`);
    const data = docSnap.data();
    console.log(`  Data: name=${data.name}, skinType=${data.skinType}, updatedAt=${data.updatedAt}`);
    
    // Check skinAnalyses subcollection
    const scansSnap = await getDocs(collection(db, 'users', docSnap.id, 'skinAnalyses'));
    console.log(`  Subcollection 'skinAnalyses': ${scansSnap.size} scans found`);
    for (const scanDoc of scansSnap.docs) {
      const sData = scanDoc.data();
      console.log(`    Scan ID: ${scanDoc.id}, date: ${sData.date}, score: ${sData.overallScore}, skinType: ${sData.skinType}`);
    }
  }

  process.exit(0);
}

main().catch(err => {
  console.error('Probe error:', err);
  process.exit(1);
});
