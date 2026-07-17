const { GOOGLE_API_KEY } = require('./private-config');
const API_KEY = GOOGLE_API_KEY;
const URL = `https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`;

fetch(URL)
  .then(res => res.json())
  .then(data => {
      console.log("CÁC MODEL BẠN CÓ QUYỀN SỬ DỤNG:");
      data.models.forEach(m => console.log("- " + m.name));
  })
  .catch(err => console.error("Lỗi:", err));