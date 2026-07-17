const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');
const { GOOGLE_SERVICE_ACCOUNT } = require('./private-config');

// --- CẤU HÌNH CHUNG ---
const KEYFILEPATH = GOOGLE_SERVICE_ACCOUNT;
const SCOPES = ['https://www.googleapis.com/auth/drive.readonly'];

// --- DANH SÁCH CÁC FOLDER CẦN TẢI ---
const FOLDERS_TO_PROCESS = [
  {
    id: '1ezUBuY0jSvo5smMmv2wAwbMDuZ5cAt9W',
    name: 'Dây lưng nhập khẩu không hộp',
    saveDir: path.join(__dirname, 'images', 'belt','china','hue','khong_hop')
  }
];

const auth = new google.auth.GoogleAuth({ credentials: KEYFILEPATH, scopes: SCOPES });
const drive = google.drive({ version: 'v3', auth });

/**
 * Xóa sạch ảnh cũ trong thư mục hoặc tạo mới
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
 * Tải một file đơn lẻ
 */
async function downloadFile(fileId, fileName, saveDir) {
  const destPath = path.join(saveDir, fileName);
  const dest = fs.createWriteStream(destPath);

  try {
    const res = await drive.files.get({ fileId: fileId, alt: 'media' }, { responseType: 'stream' });

    return new Promise((resolve, reject) => {
      res.data
        .on('end', () => {
          console.log(`✅ Đã tải: ${fileName}`);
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
    console.log('🚀 BẮT ĐẦU TIẾN TRÌNH TẢI ẢNH...');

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
        if (file.mimeType.startsWith('application/vnd.google-apps')) continue;
        await downloadFile(file.id, file.name, folder.saveDir);
      }
      console.log(`✨ Hoàn thành tải nhóm: ${folder.name}`);
    }

    console.log('\n✅ TẤT CẢ ĐÃ HOÀN TẤT!');
  } catch (err) {
    console.error('Lỗi hệ thống nghiêm trọng:', err.message);
  }
}

startProcess();