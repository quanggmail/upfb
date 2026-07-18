const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');

const SERVICE_ACCOUNT_FILE = process.env.GOOGLE_SERVICE_ACCOUNT_FILE || path.join(__dirname, 'google-creds.json');

function loadServiceAccount() {
  const filePath = SERVICE_ACCOUNT_FILE;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (err) {
    console.error('Failed to read service account JSON from', filePath, '-', err.message);
    throw err;
  }
}

function normalizePrivateKey(key) {
  if (!key || typeof key !== 'string') return key;
  let cleaned = key.trim().replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  cleaned = cleaned.replace(/\n/g, '');
  cleaned = cleaned.replace(/\s+/g, '');
  cleaned = cleaned.replace(/-----BEGIN\s*PRIVATE\s*KEY-----/i, '-----BEGIN PRIVATE KEY-----');
  cleaned = cleaned.replace(/-----END\s*PRIVATE\s*KEY-----/i, '-----END PRIVATE KEY-----');

  const body = cleaned
    .replace('-----BEGIN PRIVATE KEY-----', '')
    .replace('-----END PRIVATE KEY-----', '')
    .trim();

  return `-----BEGIN PRIVATE KEY-----\n${body}\n-----END PRIVATE KEY-----`;
}

const serviceAccount = loadServiceAccount();

// --- CẤU HÌNH ---
const FINAL_CSV_NAME = 'postfb_products_polo.csv';
const FINAL_CSV_PATH = path.join(__dirname, FINAL_CSV_NAME);
const SCOPES = ['https://www.googleapis.com/auth/drive.readonly'];

const FOLDERS_TO_PROCESS = [
  {
    id: '1TKm9xZV1F4lGLUWiWQ1-3RU6IhPpDQYX',
    name: 'Polo Pie nhập Trung',
    saveDir: path.join(__dirname, 'images', 'polo', 'china', 'hue'),
    csvPathValue: "images\\\\polo\\\\china\\\\hue"
  },
];

function getDrive() {
  if (serviceAccount && serviceAccount.private_key) {
    serviceAccount.private_key = normalizePrivateKey(serviceAccount.private_key);
  }

  const auth = new google.auth.GoogleAuth({
    credentials: serviceAccount,
    scopes: SCOPES,
  });
  return google.drive({ version: 'v3', auth });
}

const drive = getDrive();

const SIZE_GUIDE = `size 48 - M: 55-65kg
size 50 - L : 65-70kg
size 52 - XL : 70-75kg
size 54 - 2XL : 75-85kg
Size 56 - 3XL : 85 - 90kg`;

/**
 * Ghi dòng vào CSV
 */
function writeToCSV(fileName, index, csvPathValue) {
  // BỎ BOM (\ufeff) để thư viện code đọc chính xác tên cột
  const header = "name,original,price,color,size,quantity,code,type,path,code_alt,now,image\n";
  
  if (!fs.existsSync(FINAL_CSV_PATH)) {
    // Ghi file UTF-8 thuần túy
    fs.writeFileSync(FINAL_CSV_PATH, header, 'utf8');
  }

  const productName = "Pie polo lẻ size - hàng nhập chính hãng";
  const quantity = 1;
  const codeValue = `pl${index}`;
  const cleanFileName = fileName.replace(/"/g, ''); 

  // Xử lý xuống dòng trong size để không làm vỡ cấu trúc CSV
  // Thay thế dấu xuống dòng thực tế bằng dấu xuống dòng trong ngoặc kép
  const formattedSize = SIZE_GUIDE.replace(/\r?\n/g, '\n');

  const rowData = [
    `"${productName.replace(/"/g, '""')}"`, // Xử lý nếu tên có dấu ngoặc kép
    `""`,
    `""`,
    `""`,
    `"${formattedSize}"`,
    quantity,
    `"${codeValue}"`,
    `""`,
    `"${csvPathValue}"`,
    `"${codeValue}"`,
    `""`,
    `"${cleanFileName}"`
  ];

  const row = rowData.join(",") + "\n";
  fs.appendFileSync(FINAL_CSV_PATH, row, 'utf8');
}

/**
 * Xử lý tải và dọn dẹp (Giữ nguyên logic của bạn nhưng tối ưu log)
 */
function cleanDirectory(dirPath) {
  if (fs.existsSync(dirPath)) {
    const files = fs.readdirSync(dirPath);
    for (const file of files) {
      const curPath = path.join(dirPath, file);
      if (!fs.lstatSync(curPath).isDirectory()) fs.unlinkSync(curPath);
    }
  } else {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

async function downloadFile(fileId, fileName, saveDir, csvPathValue, index) {
  const destPath = path.join(saveDir, fileName);
  const dest = fs.createWriteStream(destPath);
  try {
    const res = await drive.files.get({ fileId: fileId, alt: 'media' }, { responseType: 'stream' });
    return new Promise((resolve, reject) => {
      res.data
        .on('end', () => {
          writeToCSV(fileName, index, csvPathValue);
          console.log(`-- [${index}] Đã ghi CSV & tải: ${fileName}`);
          resolve();
        })
        .on('error', reject)
        .pipe(dest);
    });
  } catch (err) {
    console.error(`❌ Lỗi: ${fileName}`, err.message);
  }
}

async function startProcess() {
  try {
    if (fs.existsSync(FINAL_CSV_PATH)) {
      fs.unlinkSync(FINAL_CSV_PATH);
    }

    console.log('🚀 ĐANG TẠO FILE CSV MỚI...');

    let globalIndex = 1;
    for (const folder of FOLDERS_TO_PROCESS) {
      cleanDirectory(folder.saveDir);
      const res = await drive.files.list({
        q: `'${folder.id}' in parents and trashed = false`,
        fields: 'files(id, name, mimeType)',
      });

      const files = res.data.files;
      if (!files) continue;

      for (const file of files) {
        if (file.mimeType === 'application/vnd.google-apps.folder') continue;
        await downloadFile(file.id, file.name, folder.saveDir, folder.csvPathValue, globalIndex);
        globalIndex++;
      }
    }
    console.log(`\n✅ THÀNH CÔNG! Đã tạo xong: ${FINAL_CSV_NAME}`);
  } catch (err) {
    console.error('❌ Lỗi:', err.message);
  }
}

startProcess();