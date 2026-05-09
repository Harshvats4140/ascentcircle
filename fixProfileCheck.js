const fs = require('fs');
const path = require('path');

function processDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      if (file !== 'old html' && file !== 'css' && file !== 'assets') {
        processDir(fullPath);
      }
    } else if (fullPath.endsWith('.html') || fullPath.endsWith('.js')) {
      if (file === 'login.html' || file === 'signup.html' || file === 'complete-profile.html') continue;
      
      let content = fs.readFileSync(fullPath, 'utf8');
      
      const regex = /auth\.onAuthStateChanged\((?:async\s+)?user\s*=>\s*\{\s*if\s*\(!user\)\s*\{\s*window\.location\.href\s*=\s*'login\.html';\s*return;\s*\}\s*const\s+isPhoneAccount\s*=\s*user\.email\s*&&\s*user\.email\.endsWith\('@phoneuser\.ascentcircle'\);\s*if\s*\(!isPhoneAccount\s*&&\s*!user\.emailVerified\)\s*\{\s*auth\.signOut\(\)\.then\(\(\)\s*=>\s*window\.location\.href\s*=\s*'login\.html'\);\s*return;\s*\}/g;
      
      let changed = false;
      content = content.replace(regex, match => {
        if (match.includes('doc.data().name')) return match; // already patched
        changed = true;
        
        // Ensure async is present
        let baseMatch = match.replace(/auth\.onAuthStateChanged\(user\s*=>/, 'auth.onAuthStateChanged(async user =>');
        
        return baseMatch + `\n  try {\n    const uDoc = await db.collection('users').doc(user.uid).get();\n    if (!uDoc.exists) { window.location.href = 'complete-profile.html'; return; }\n    const d = uDoc.data();\n    if (!d.name || !d.phone || !d.year) { window.location.href = 'complete-profile.html'; return; }\n  } catch(e) {}`;
      });
      
      if (changed) {
        fs.writeFileSync(fullPath, content);
        console.log('Updated: ' + fullPath);
      }
    }
  }
}

processDir(path.join(__dirname, 'public'));
