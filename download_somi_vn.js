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

// --- CẤU HÌNH CHUNG ---
const DOWNLOADS_DIR = path.join(__dirname, 'downloads');
const CONTENT_FILE = path.join(DOWNLOADS_DIR, 'content_products_somi_vn.csv');
const RESULT_INDEX_FILE = path.join(DOWNLOADS_DIR, 'result_content_somi_vn.csv');
const FINAL_CSV_IN_DL = path.join(DOWNLOADS_DIR, 'postfb_products_somi_vn.csv');
const FINAL_CSV_OUTSIDE = path.join(__dirname, 'postfb_products_somi_vn.csv');

let drive;
const SCOPES = ['https://www.googleapis.com/auth/drive.readonly'];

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

// --- DANH SÁCH CÁC FOLDER CẦN XỬ LÝ ---
const FOLDERS_TO_PROCESS = [
  {
    id: '1PgQ1_6jMWqsOjwHZKffP8VAtpWiowJAp',
    name: 'Dài tay vạt bầu',
    saveDir: path.join(__dirname, 'images', 'somi', 'vn', 'daitay_vatbau'),
    csvPathValue: "images\\somi\\vn\\daitay_vatbau"
  },
  {
    id: '1NRWPiZMoPxPAWT-iyup8wtHAIcoH_630',
    name: 'Ngắn tay vạt ngang xẻ tà',
    saveDir: path.join(__dirname, 'images', 'somi', 'vn', 'ngantay_vatngang_xeta'),
    csvPathValue: "images\\somi\\vn\\ngantay_vatngang_xeta"
  }
];

/**
 * Xóa sạch ảnh cũ trong thư mục
 */
function cleanDirectory(dirPath) {
  if (fs.existsSync(dirPath)) {
    const files = fs.readdirSync(dirPath);
    for (const file of files) {
      const curPath = path.join(dirPath, file);
      if (!fs.lstatSync(curPath).isDirectory()) fs.unlinkSync(curPath);
    }
    console.log(`🧹 Đã dọn dẹp: ${dirPath}`);
  } else {
    fs.mkdirSync(dirPath, { recursive: true });
    console.log(`📁 Đã tạo mới: ${dirPath}`);
  }
}

/**
 * Lấy nội dung từ file content, xử lý index và xóa ký tự lỗi
 */
function getProductInfo() {
  if (!fs.existsSync(CONTENT_FILE)) return { name: "Error_No_Content", index: 1 };

  const rawContent = fs.readFileSync(CONTENT_FILE, 'utf-8');
  const allLines = rawContent.split(/\r?\n/).map(l => l.trim()).filter(l => l !== "");
  const dataLines = allLines.slice(1);

  if (dataLines.length === 0) return { name: "No_Data", index: 1 };

  let currentIndex = 0;
  if (fs.existsSync(RESULT_INDEX_FILE)) {
    const logContent = fs.readFileSync(RESULT_INDEX_FILE, 'utf-8').trim();
    if (logContent) currentIndex = logContent.split(',').length;
  }

  if (currentIndex >= dataLines.length) {
    fs.writeFileSync(RESULT_INDEX_FILE, ""); 
    currentIndex = 0;
  }

  let productName = dataLines[currentIndex];
  productName = productName.replace(/"/g, '').replace(/,/g, ' -');

  const displayIndex = currentIndex + 1;
  const prefix = (currentIndex === 0) ? "" : ",";
  fs.appendFileSync(RESULT_INDEX_FILE, `${prefix}${displayIndex}`);

  return { name: productName, index: displayIndex };
}

/**
 * Ghi vào file CSV (tự động thêm header nếu là dòng đầu tiên)
 */
function writeToFinalCSV(productName, fileName, index, csvPathValue) {
  const header = "name,original,price,color,size,quantity,code,type,path,code,now,image\n";
  
  if (!fs.existsSync(FINAL_CSV_IN_DL)) {
    fs.writeFileSync(FINAL_CSV_IN_DL, header, 'utf8');
  }

  const quantity = 1;
  const code = `sm${index}`;
  const cleanFileName = fileName.replace(/"/g, '');

  const row = `${productName},,,, ,${quantity},${code},,${csvPathValue},${code},,${cleanFileName}\n`;
  fs.appendFileSync(FINAL_CSV_IN_DL, row, 'utf8');
}

/**
 * Tải một file đơn lẻ
 */
async function downloadFile(fileId, fileName, saveDir, csvPathValue) {
  const destPath = path.join(saveDir, fileName);
  const dest = fs.createWriteStream(destPath);

  console.log(`📥 Đang tải file: ${fileName}`);

  try {
    const res = await drive.files.get({ fileId: fileId, alt: 'media' }, { responseType: 'stream' });

    return new Promise((resolve, reject) => {
      res.data
        .on('end', () => {
          const info = getProductInfo();
          writeToFinalCSV(info.name, fileName, info.index, csvPathValue);
          resolve();
        })
        .on('error', (err) => {
          console.error(`❌ Lỗi tải ${fileName}:`, err);
          reject(err);
        })
        .pipe(dest);
    });
  } catch (err) {
    console.error(`❌ Lỗi API khi tải ${fileName}:`, err.message);
  }
}

/**
 * Hàm chính điều phối việc chạy qua các folder
 */
async function startProcess() {
  try {
    drive = getDrive();

    // 1. Khởi tạo môi trường
    if (!fs.existsSync(DOWNLOADS_DIR)) fs.mkdirSync(DOWNLOADS_DIR);
    if (fs.existsSync(FINAL_CSV_IN_DL)) fs.unlinkSync(FINAL_CSV_IN_DL);

    console.log('🚀 BẮT ĐẦU TIẾN TRÌNH TỔNG HỢP...');

    // 2. Chạy vòng lặp qua từng cấu hình Folder
    for (const folder of FOLDERS_TO_PROCESS) {
      console.log(`\n📂 Đang xử lý nhóm: ${folder.name}`);
      
      cleanDirectory(folder.saveDir);

      const res = await drive.files.list({
        q: `'${folder.id}' in parents and trashed = false`,
        fields: 'files(id, name, mimeType)',
      });

      const files = res.data.files;
      if (!files || files.length === 0) {
        console.log(`-- Trống hoặc không tìm thấy file trong nhóm ${folder.name}`);
        continue;
      }

      console.log(`-- Tìm thấy ${files.length} ảnh. Đang tải...`);

      for (const file of files) {
        if (file.mimeType === 'application/vnd.google-apps.folder') continue;
        await downloadFile(file.id, file.name, folder.saveDir, folder.csvPathValue);
      }
      console.log(`✅ Hoàn thành nhóm: ${folder.name}`);
    }

    // 3. Kết thúc và copy file ra ngoài
    if (fs.existsSync(FINAL_CSV_IN_DL)) {
      fs.copyFileSync(FINAL_CSV_IN_DL, FINAL_CSV_OUTSIDE);
      console.log(`\n📝 Đã cập nhật file CSV tổng hợp tại: ${FINAL_CSV_OUTSIDE}`);
    }

    console.log('\n✨ TẤT CẢ ĐÃ HOÀN TẤT! ✨');

  } catch (err) {
    console.error('Lỗi hệ thống nghiêm trọng:', err.message);
    console.error(err.stack);
  }
}

// Chạy chương trình
startProcess();