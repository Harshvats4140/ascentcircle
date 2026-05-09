const fs = require('fs');
const path = require('path');

function patchFile(file, regex, replacement) {
  const p = path.join(__dirname, file);
  if (!fs.existsSync(p)) return;
  let content = fs.readFileSync(p, 'utf8');
  if (content.includes('!d.name || !d.phone')) return; // already patched
  let originalContent = content;
  content = content.replace(regex, replacement);
  if (content !== originalContent) {
    fs.writeFileSync(p, content);
    console.log('Patched ' + file);
  }
}

patchFile('public/js/notes.js', 
  /auth\.onAuthStateChanged\(user\s*=>\s*\{([\s\S]*?)if\s*\(!user\)\s*\{\s*document\.getElementById\('auth-gate'\)\.classList\.add\('show'\);\s*return;\s*\}/,
  `auth.onAuthStateChanged(async user => {$1if (!user) { document.getElementById('auth-gate').classList.add('show'); return; }\n  try {\n    const uDoc = await db.collection('users').doc(user.uid).get();\n    if (!uDoc.exists) { window.location.href = 'complete-profile.html'; return; }\n    const d = uDoc.data();\n    if (!d.name || !d.phone || !d.year) { window.location.href = 'complete-profile.html'; return; }\n  } catch(e) {}`
);

patchFile('public/js/walloffame.js', 
  /auth\.onAuthStateChanged\(user\s*=>\s*\{([\s\S]*?)if\s*\(!user\)\s*\{\s*document\.getElementById\('auth-gate'\)\.classList\.add\('show'\);\s*return;\s*\}/,
  `auth.onAuthStateChanged(async user => {$1if (!user) { document.getElementById('auth-gate').classList.add('show'); return; }\n  try {\n    const uDoc = await db.collection('users').doc(user.uid).get();\n    if (!uDoc.exists) { window.location.href = 'complete-profile.html'; return; }\n    const d = uDoc.data();\n    if (!d.name || !d.phone || !d.year) { window.location.href = 'complete-profile.html'; return; }\n  } catch(e) {}`
);
