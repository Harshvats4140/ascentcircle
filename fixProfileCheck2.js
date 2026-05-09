const fs = require('fs');
const path = require('path');

const files = ['public/project-responses.html', 'public/project-detail.html'];

for (const file of files) {
  const fullPath = path.join(__dirname, file);
  let content = fs.readFileSync(fullPath, 'utf8');
  
  const regex = /auth\.onAuthStateChanged\((?:async\s+)?user\s*=>\s*\{\s*if\s*\(!user\)\s*\{\s*window\.location\.href\s*=\s*'login\.html';\s*return;\s*\}/g;
  
  let changed = false;
  content = content.replace(regex, match => {
    if (match.includes('doc.data().name')) return match; // already patched
    changed = true;
    
    // Ensure async is present
    let baseMatch = match.replace(/auth\.onAuthStateChanged\(user\s*=>/, 'auth.onAuthStateChanged(async user =>');
    
    return baseMatch + `\n  try {\n    const uDoc = await db.collection('users').doc(user.uid).get();\n    if (!uDoc.exists) { window.location.href = 'complete-profile.html'; return; }\n    const d = uDoc.data();\n    if (!d.name || !d.phone || !d.year) { window.location.href = 'complete-profile.html'; return; }\n  } catch(e) {}\n`;
  });
  
  if (changed) {
    fs.writeFileSync(fullPath, content);
    console.log('Updated: ' + fullPath);
  }
}
