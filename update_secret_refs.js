const fs = require('fs');
const path = require('path');
const root = 'd:/postfb';
const downloadFiles = [
  'download_day_ko_hop.js','download_daylung_thaotb.js','download_ecco.js','download_giay_dep_vn.js',
  'download_giay_nhap.js','download_giay_thaoho.js','download_kinh.js','download_mudas.js',
  'download_order.js','download_polo_hue.js','download_polo_uk.js','download_polo_vn.js',
  'download_quan_nilen.js','download_quanshort.js','download_quantay.js','download_sanlesize.js',
  'download_short_vn2.js','download_slazenger.js','download_somi_vn.js','download_tbn.js',
  'download_trangngantayvnxk.js','download_vi_thaotb.js'
];

function replaceInFile(filePath, oldStr, newStr) {
  const fullPath = path.join(root, filePath);
  if (!fs.existsSync(fullPath)) return false;
  const content = fs.readFileSync(fullPath, 'utf8');
  if (!content.includes(oldStr)) return false;
  fs.writeFileSync(fullPath, content.replace(oldStr, newStr), 'utf8');
  return true;
}

for (const file of downloadFiles) {
  const fp = path.join(root, file);
  if (!fs.existsSync(fp)) continue;
  let content = fs.readFileSync(fp, 'utf8');
  content = content.replace("const { GOOGLE_CREDENTIALS_PATH } = require('./private-config');\n", "const { GOOGLE_SERVICE_ACCOUNT } = require('./private-config');\n");
  content = content.replace("const KEYFILEPATH = GOOGLE_CREDENTIALS_PATH;\n", '');
  content = content.replace("const auth = new google.auth.GoogleAuth({ keyFile: KEYFILEPATH, scopes: SCOPES });", "const auth = new google.auth.GoogleAuth({ credentials: GOOGLE_SERVICE_ACCOUNT, scopes: SCOPES });");
  fs.writeFileSync(fp, content, 'utf8');
  console.log('Updated', file);
}

const fixFile = path.join(root, 'fix_creds_update.js');
if (fs.existsSync(fixFile)) {
  fs.writeFileSync(fixFile, "const { GOOGLE_API_KEY, GROQ_API_KEY } = require('./private-config');\n\nconsole.log('Helper script placeholder. Secrets are now centralized in secret-config.js');\n", 'utf8');
  console.log('Cleaned fix_creds_update.js');
}

const credFile = path.join(root, 'credential_env.js');
if (fs.existsSync(credFile)) {
  fs.writeFileSync(credFile, "module.exports = {\n  // Credentials moved to secret-config.js\n};\n", 'utf8');
  console.log('Cleaned credential_env.js');
}

const gitignorePath = path.join(root, '.gitignore');
let gitignore = fs.readFileSync(gitignorePath, 'utf8');
const ignoreEntries = [
  'credentials.json',
  'credential_env.js',
  'secret-config.js',
  'private-config.js',
  'fix_creds_update.js',
  'rewrite-config.js',
  'csv_state.json',
  'selected_rows.txt'
];
ignoreEntries.forEach(entry => {
  if (!gitignore.includes(entry)) {
    gitignore += `\n${entry}`;
  }
});
// remove duplicate lines
const lines = gitignore.split(/\r?\n/).filter((line, idx, arr) => line.trim() !== '' ? arr.indexOf(line) === idx : true);
fs.writeFileSync(gitignorePath, lines.join('\n') + '\n', 'utf8');
console.log('Updated .gitignore');
