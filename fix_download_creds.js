const fs = require('fs');
const path = require('path');
const root = path.join(__dirname);
const files = fs.readdirSync(root).filter(name => name.startsWith('download_') && name.endsWith('.js'));
let updated = 0;
for (const file of files) {
  const filePath = path.join(root, file);
  let content = fs.readFileSync(filePath, 'utf8');
  const original = content;

  content = content.replace("const { GOOGLE_CREDENTIALS_PATH } = require('./private-config');", "const { GOOGLE_SERVICE_ACCOUNT } = require('./private-config');");
  content = content.replace("const KEYFILEPATH = GOOGLE_CREDENTIALS_PATH;", "const KEYFILEPATH = GOOGLE_SERVICE_ACCOUNT;");
  content = content.replace("new google.auth.GoogleAuth({ keyFile: KEYFILEPATH, scopes: SCOPES });", "new google.auth.GoogleAuth({ credentials: KEYFILEPATH, scopes: SCOPES });");

  if (content !== original) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log('Updated', file);
    updated += 1;
  }
}
console.log(`Done, updated ${updated} files.`);
