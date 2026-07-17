const { chromium } = require('playwright');
const fs = require('fs');
const CONFIG = require('./config');
const { 
    getRandomRowFromCSV, 
    postFacebook, 
    postFacebookGroupSaleHT, 
    postFacebookGroupCNHT,
    postFacebookGroupSalePCTH
} = require('./post_utils');

async function processCSVAndPost() {
    const chromeBetaPath = 'C:\\Program Files\\CocCoc\\Browser\\Application\\browser.exe';
    const userDataDir = 'C:\\Users\\admin\\AppData\\Local\\CocCoc\\Browser\\User Data';
    if (!fs.existsSync(userDataDir)) fs.mkdirSync(userDataDir, { recursive: true });

    const csvPath = CONFIG.getCSVFilePath();
    const randomRow = await getRandomRowFromCSV(csvPath, 'selected_rows.txt');
    if (!randomRow) return;

    let context;

    // --- BƯỚC 1: ĐĂNG BÀI CÁ NHÂN ---
    try {
        console.log("--- Đang đăng bài cá nhân ---");
        context = await chromium.launchPersistentContext(userDataDir, {
            executablePath: chromeBetaPath,
            headless: false,
            args: ['--disable-notifications']
        });
        // Gọi hàm cũ của bạn (Hàm này có thể tự đóng context khi xong)
        //await postFacebook('https://www.facebook.com', randomRow, context, "Pie", "vn");
    } catch (e) {
        console.error("Lỗi bài cá nhân:", e.message);
    }

    // --- BƯỚC 2: ĐĂNG GROUP (KHỞI TẠO LẠI NẾU CẦN) ---
    try {
        console.log("--- Chuẩn bị đăng Group ---");
        
        // Kiểm tra nếu context cũ đã bị đóng hoặc chưa khởi tạo, thì mở mới
        if (!context || context.pages().length === 0) {
            context = await chromium.launchPersistentContext(userDataDir, {
                executablePath: chromeBetaPath,
                headless: false,
                args: ['--disable-notifications']
            });
        }

        const page = await context.newPage();

        console.log("--- Đang đăng Group Sale 1 ---");
        await postFacebookGroupSalePCTH('https://www.facebook.com/groups/346957033846248', randomRow, page, "vn");

        console.log("--- Đang đăng Group Sale 2 ---");
        await postFacebookGroupSalePCTH('https://www.facebook.com/groups/ghienpierrecardin', randomRow, page, "vn");

        //console.log("--- Đang đăng Group CN ---");
        //await postFacebookGroupSalePCTH('https://www.facebook.com/groups/283232770796004', randomRow, page, "vn");

        console.log("Hoàn thành tất cả!");
    } catch (error) {
        console.error("Lỗi phần Group:", error.message);
    }
}

processCSVAndPost();