const fs = require('fs');
const path = require('path');
const createCsvWriter = require('csv-writer').createObjectCsvWriter;
const { callGroqApi } = require('./groqService');
const CONFIG = require('./config');
const API_KEY = CONFIG.GROQ_API_KEY;
const OUTPUT_FILE = path.join(__dirname, 'postfb_trangngantayvnxk.csv');
const IMAGE_DIR = path.join(__dirname, 'images',  'trangngantayvnxk'); // Thư mục chứa ảnh
const SIZE_GUIDE = `Size 95: 50->60kg,
Size 100: 60->70kg,
Size 105: 70->80kg
`;

async function generate() {
    // 1. TỰ ĐỘNG ĐẾM SỐ LƯỢNG FILE ẢNH
    let imageFiles = [];
    if (fs.existsSync(IMAGE_DIR)) {
        imageFiles = fs.readdirSync(IMAGE_DIR).filter(file => 
            /\.(jpg|jpeg|png|webp)$/i.test(file) // Lọc các file ảnh
        );
    }
    
    const total = imageFiles.length;
    if (total === 0) {
        console.error(`⚠️ Không tìm thấy ảnh nào trong: ${IMAGE_DIR}`);
        return;
    }
    
    console.log(`--- BẮT ĐẦU TẠO FILE VỚI ${total} SẢN PHẨM ---`);

    // 2. Tạo mảng productCodes dựa trên số lượng ảnh thực tế
    let productCodes = Array.from({ length: total }, (_, i) => `trangngantayvnxk${i + 1}`);
    const adsMap = new Map();

    const prompt = `Viết nội dung quảng cáo ngắn gọn (từ 45 đến 50 từ) cho các mã sản phẩm sau: ${productCodes.join(', ')}. 
    Sản phẩm: Pierre Cardin trắng ngắn tay.
    Từ khóa nhấn mạnh: chất siêu mát, phù hợp công sở, viên chức, logo thêu nổi bật.
    Yêu cầu: Trả về định dạng JSON đúng cấu trúc: {"ads": [{"code": "trangngantayvnxk1", "content": "..."}, {"code": "trangngantayvnxk2", "content": "..."}]}. 
    KHÔNG sử dụng markdown, KHÔNG viết lời dẫn.`;

    try {
        console.log("✨ Đang gọi API Groq...");
        const batchData = await callGroqApi(API_KEY, prompt);
        batchData.forEach(item => adsMap.set(String(item.code), item.content));
        console.log("✅ Đã lấy xong nội dung từ Groq.");
    } catch (err) {
        console.error("⚠️ CẢNH BÁO: Lỗi API Groq, để trống cột name:", err.message);
    }

    // 3. Map dữ liệu
    const rows = productCodes.map((code, index) => {
        // Lấy tên file ảnh thực tế từ mảng đã lọc ở trên
        const fileName = imageFiles[index];
        
        return {
            name: adsMap.has(code) ? adsMap.get(code) : '',
            original: "",
            price: "",
            color: "",
            size: SIZE_GUIDE,
            quantity: 1,
            code: code,
            type: "trangngantayvnxk",
            path: "images\\\\trangngantayvnxk",
            code_alt: code,
            now: "",
            image: fileName // Gán đúng tên file thực tế vào cột image
        };
    });

    const csvWriter = createCsvWriter({
        path: OUTPUT_FILE,
        header: [
            { id: 'name', title: 'name' }, { id: 'original', title: 'original' },
            { id: 'price', title: 'price' }, { id: 'color', title: 'color' },
            { id: 'size', title: 'size' }, { id: 'quantity', title: 'quantity' },
            { id: 'code', title: 'code' }, { id: 'type', title: 'type' },
            { id: 'path', title: 'path' }, { id: 'code_alt', title: 'code_alt' },
            { id: 'now', title: 'now' }, { id: 'image', title: 'image' }
        ]
    });

    await csvWriter.writeRecords(rows);
    console.log(`✅ Thành công! File đã được lưu tại: ${OUTPUT_FILE}`);
}

generate();