import os

path = r'e:\the-ascent-circle\public\contact.html'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

# Target the problematic block with a broad match if possible
import re

# Replace the Firebase SDKs
content = re.sub(
    r'<script src="https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js"></script>\s*<script src="https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore-compat.js"></script>\s*<script src="https://www.gstatic.com/firebasejs/9.23.0/firebase-auth-compat.js"></script>',
    r'<script src="js/firebase-config.js"></script>',
    content,
    flags=re.IGNORECASE | re.DOTALL
)

# Replace the config block
# Using a regex that accounts for potential special characters
content = re.sub(
    r'const\s+firebaseConfig\s*=\s*\{.*?apiKey:\s*"AIzaSyAiPw7r_CrNXMUq61FA6paSYhD8pnZCQpQ".*?\};',
    r'// Firebase initialized in js/firebase-config.js',
    content,
    flags=re.IGNORECASE | re.DOTALL
)

# Also remove the initializeApp, db, auth lines
content = re.sub(
    r'firebase\.initializeApp\(firebaseConfig\);.*?const\s+db\s*=\s*firebase\.firestore\(\);.*?const\s+auth\s*=\s*firebase\.auth\(\);',
    r'',
    content,
    flags=re.IGNORECASE | re.DOTALL
)

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)

print("Done")
