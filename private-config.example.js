const path = require('path');

module.exports = {
  // Thay giá trị ở đây bằng key thật khi sử dụng local.
  GROQ_API_KEY: process.env.GROQ_API_KEY || 'your-groq-api-key-here',
  GOOGLE_API_KEY: process.env.GOOGLE_API_KEY || 'your-google-api-key-here',
  GOOGLE_CREDENTIALS_PATH: path.join(__dirname, 'credentials.json'),
};
