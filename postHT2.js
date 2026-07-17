const { chromium } = require('playwright');
const fs = require('fs');
const CONFIG = require('./config');
const { 
    getRandomRowFromCSV, 
    postFacebook, 
    postFacebookGroupSale, 
    postFacebookGroupSaleHT, 
    postFacebookGroupCNHT,
    postFacebookGroupCN
} = require('./post_utils');

async function processCSVAndPost() {
    const chromeBetaPath = 'D:\\chromeHT\\chrome\\win64-116.0.5793.0\\chrome-win64\\chrome.exe';
    const userDataDir = 'D:\\profile\\HT_profile';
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
        await postFacebook('https://www.facebook.com', randomRow, context, "Thao", "en");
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
        
        const successSale = await postFacebookGroupSale('https://www.facebook.com/groups/346957033846248', randomRow, context, "en");
        console.log("--- Đang đăng Group Sale 2 ---");
        const context3 = await chromium.launchPersistentContext(userDataDir, {
                executablePath: chromeBetaPath,
                headless: false // Set to true for headless mode
            });
            const successGhien = await postFacebookGroupSale('https://www.facebook.com/groups/ghienpierrecardin', randomRow, context3, "en");

        console.log("--- Đang đăng Group CN ---");
        //await postFacebookGroupCNHT('https://www.facebook.com/groups/283232770796004', randomRow, page, "en");
         const context4 = await chromium.launchPersistentContext(userDataDir, {
                executablePath: chromeBetaPath,
                headless: false // Set to true for headless mode
            });
            const successCN = await postFacebookGroupCN('https://www.facebook.com/groups/283232770796004', randomRow, context4, "en");

        console.log("Hoàn thành tất cả!");
    } catch (error) {
        console.error("Lỗi phần Group:", error.message);
    }
}

processCSVAndPost();