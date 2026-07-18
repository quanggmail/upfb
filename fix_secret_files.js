const fs = require('fs');
const path = require('path');
const root = path.join(__dirname);

const secretConfigPath = path.join(root, 'secret-config.js');
const secretConfigContent = `module.exports = {
  GROQ_API_KEY: process.env.GROQ_API_KEY || 'your-groq-api-key-here',
  GOOGLE_API_KEY: process.env.GOOGLE_API_KEY || 'your-google-api-key-here',
  GOOGLE_SERVICE_ACCOUNT: process.env.GOOGLE_SERVICE_ACCOUNT
    ? JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT)
    : {
        type: 'service_account',
        project_id: '',
        private_key_id: '',
        private_key: '-----BEGIN PRIVATE KEY-----\\n\\n-----END PRIVATE KEY-----\\n',
        client_email: '',
        client_id: '',
        auth_uri: 'https://accounts.google.com/o/oauth2/auth',
        token_uri: 'https://oauth2.googleapis.com/token',
        auth_provider_x509_cert_url: 'https://www.googleapis.com/oauth2/v1/certs',
        client_x509_cert_url: '',
        universe_domain: 'googleapis.com'
      }
};
`;
fs.writeFileSync(secretConfigPath, secretConfigContent, 'utf8');
console.log('Wrote secret-config.js');

const credTempPath = path.join(root, 'credential_env.js');
if (fs.existsSync(credTempPath)) {
  fs.writeFileSync(credTempPath, "module.exports = {\n  // Secrets moved to secret-config.js\n};\n", 'utf8');
  console.log('Cleaned credential_env.js');
}

const gitignorePath = path.join(root, '.gitignore');
let gitignore = fs.readFileSync(gitignorePath, 'utf8');
const ignored = ['credentials.json', 'credential_env.js', 'secret-config.js', 'private-config.js', 'csv_state.json', 'selected_rows.txt'];
ignored.forEach(item => {
  if (!gitignore.includes(item)) {
    gitignore += `\n${item}`;
  }
});
const lines = gitignore.split(/\r?\n/).filter((line, idx, arr) => line.trim() !== '' ? arr.indexOf(line) === idx : true);
fs.writeFileSync(gitignorePath, lines.join('\n') + '\n', 'utf8');
console.log('Updated .gitignore');
