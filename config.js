const path = require('path');
const fs = require('fs');
const { GROQ_API_KEY } = require('./private-config');

const STATE_FILE = path.join(__dirname, 'csv_state.json');
// Danh sách các file CSV
const csvFiles = [
    'postfb_products_somi_vn.csv',
    //'postfb_products_giaydep_viet.csv',
    //'postfb_giay_dep_vn.csv',
    'postfb_order.csv',
    //'postfb_products_polo.csv',// polo china Hue
    'postfb_products_polo_vn.csv',
    'postfb_quantay.csv',
    'postfb_quanshort.csv',
    'postfb_mudas.csv',
    'postfb_day_khong_hop.csv',
    'postfb_vi.csv',
    //'postfb_quan_nilen.csv',
    //'postfb_vi_thaotb.csv',
    //'postfb_products.csv',
    //'postfb_daylung_thaotb.csv',
    'postfb_uk.csv',//polo UK
    'postfb_quanshort2.csv',
    //'postfb_kinh.csv',
    'postfb_sanlesize.csv',
    'postfb_giay_thaoho.csv',
    //'postfb_tbn.csv',
    'postfb_trangngantayvnxk.csv',
    //'postfb_slazenger.csv',
    'postfb_boxer_tat.csv',
    //'postfb_ecco.csv',
];

/**
 * Hàm quản lý trạng thái: đọc/ghi file để biết đang ở index nào và hướng nào
 */
function getNextCsv() {
    let state = { index: 0, direction: 'down' };

    // 1. Đọc trạng thái cũ nếu có
    if (fs.existsSync(STATE_FILE)) {
        try {
            state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
        } catch (e) {
            console.error("[Config] Error parsing state file, reset to default.");
        }
    }

    const currentIndex = state.index;
    const selectedFile = csvFiles[currentIndex];

    // 2. Tính toán index và hướng cho lần chạy TỚI
    if (state.direction === 'down') {
        if (currentIndex < csvFiles.length - 1) {
            state.index++;
        } else {
            // Đã hết lượt từ trên xuống -> Đổi hướng, chuẩn bị lấy từ dưới lên
            state.direction = 'up';
            state.index = csvFiles.length - 1; 
        }
    } else {
        // Đang chạy từ dưới lên (direction === 'up')
        if (currentIndex > 0) {
            state.index--;
        } else {
            // Đã về lại file đầu tiên -> Xóa trạng thái (hoặc reset) để chạy lại từ đầu
            console.log("[Config] Finished round trip. Resetting...");
            if (fs.existsSync(STATE_FILE)) fs.unlinkSync(STATE_FILE);
            return selectedFile;
        }
    }

    // 3. Lưu trạng thái mới
    fs.writeFileSync(STATE_FILE, JSON.stringify(state), 'utf8');
    
    return selectedFile;
}

const selectedCsv = getNextCsv();
//const selectedCsv = 'postfb_slazenger.csv';
//const selectedCsv = 'postfb_quantay.csv';
//const selectedCsv = 'postfb_day_khong_hop.csv';
//const selectedCsv = 'postfb_uk.csv';
//const selectedCsv = 'postfb_quanshort.csv';
//const selectedCsv = 'postfb_quanshort2.csv';
//const selectedCsv = 'postfb_kinh.csv';
//const selectedCsv = 'postfb_sanlesize.csv';
//const selectedCsv = 'postfb_giay_thaoho.csv';
//const selectedCsv = 'postfb_tbn.csv';
//const selectedCsv = 'postfb_daylung_thaotb.csv';
//const selectedCsv = 'postfb_trangngantayvnxk.csv';
//const selectedCsv = 'postfb_order.csv';
//const selectedCsv = 'postfb_products_polo_vn.csv';
//const selectedCsv = 'postfb_vi.csv';
//const selectedCsv = 'postfb_products.csv';
//const selectedCsv = 'postfb_boxer_tat.csv';
//const selectedCsv = 'postfb_ecco.csv';
//const selectedCsv = 'postfb_daylung_thaotb.csv';
//const selectedCsv = 'postfb_products_somi_vn.csv';
//const selectedCsv = 'postfb_products_polo.csv';// polo china Hue
//const selectedCsv = 'postfb_quan_nilen.csv';
const CONFIG = {
    CSV_FILE_NAME: selectedCsv,
    GROQ_API_KEY,
};

CONFIG.getCSVFilePath = () => {
    return path.join(__dirname, CONFIG.CSV_FILE_NAME);
};

console.log(`[Config] Current sequence CSV: ${CONFIG.CSV_FILE_NAME}`);

module.exports = CONFIG;
