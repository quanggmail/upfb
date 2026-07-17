const { spawn } = require('child_process');
const path = require('path');

// Danh sách các script gốc
const originalScripts = [
    'postQM.js',
    'postTH.js',
    'postPCTH.js',
    'postQuang2.js',
    'postPCNA.js',
    'postBanhTom.js',
    //'postCT2.js',
    //'postHT2.js',
];

// Định nghĩa thời gian chờ ngẫu nhiên (phút)
const MIN_MINUTES = 38;
const MAX_MINUTES = 59;

/**
 * Hàm trộn ngẫu nhiên mảng (Fisher-Yates Shuffle)
 */
function shuffleArray(array) {
    let shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

/**
 * Chạy một script con
 */
async function runScript(scriptName) {
    return new Promise((resolve, reject) => {
        const scriptPath = path.join(__dirname, scriptName);
        console.log(`---> Đang chạy: ${scriptName}`);

        const scriptProcess = spawn('node', [scriptPath], {
            detached: true,
            stdio: 'inherit'
        });

        scriptProcess.on('error', (error) => {
            console.error(`Lỗi khi chạy ${scriptName}: ${error}`);
            reject(error);
        });

        scriptProcess.on('exit', (code) => {
            console.log(`${scriptName} hoàn thành với mã thoát (code): ${code}`);
            resolve(code);
        });
    });
}

/**
 * Trộn và chạy danh sách script theo thứ tự ngẫu nhiên
 */
async function runScriptsInRandomOrder() {
    const now = new Date();
    const randomizedScripts = shuffleArray(originalScripts);
    
    console.log(`\n================================================================`);
    console.log(`[${now.toLocaleString()}] BẮT ĐẦU CHU KỲ MỚI`);
    console.log(`Thứ tự chạy ngẫu nhiên lần này: ${randomizedScripts.join(' -> ')}`);
    console.log(`================================================================\n`);

    for (const script of randomizedScripts) {
        try {
            await runScript(script);
        } catch (error) {
            console.error(`Lỗi thực thi script ${script}:`, error);
        }
    }
    
    const endTime = new Date();
    console.log(`\n[${endTime.toLocaleString()}] Đã chạy xong tất cả các script.`);
}

/**
 * Tính toán thời gian chờ ngẫu nhiên
 */
function getRandomInterval() {
    const minMs = MIN_MINUTES * 60 * 1000;
    const maxMs = MAX_MINUTES * 60 * 1000;
    return Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
}

/**
 * Vòng lặp chính
 */
async function startLoop() {
    // 1. Chạy lần đầu tiên ngay lập tức
    await runScriptsInRandomOrder();

    // 2. Thiết lập hàm lập lịch cho các lần tiếp theo
    const scheduleNext = () => {
        const interval = getRandomInterval();
        const nextRunTime = new Date(Date.now() + interval);
        
        console.log(`\n[THÔNG BÁO] Nghỉ ngơi...`);
        console.log(`[THÔNG BÁO] Lần chạy tiếp theo sẽ bắt đầu vào lúc: ${nextRunTime.toLocaleString()}`);
        console.log(`[THÔNG BÁO] Thời gian chờ: ${(interval / (60 * 1000)).toFixed(2)} phút.\n`);

        setTimeout(async () => {
            await runScriptsInRandomOrder();
            scheduleNext(); // Sau khi chạy xong lại tiếp tục lập lịch lần tới
        }, interval);
    };

    scheduleNext();
}

// Bắt đầu chương trình
console.log(`Node.js script đã khởi động.`);
console.log(`Các script sẽ được xáo trộn thứ tự mỗi lần chạy.`);
console.log(`Khoảng cách giữa các lần chạy ngẫu nhiên từ ${MIN_MINUTES} đến ${MAX_MINUTES} phút.`);

startLoop();

// Xử lý khi nhấn Ctrl+C để tắt sạch tiến trình con (Dành cho Windows)
process.on('SIGINT', () => {
    console.log("\nĐang dừng vòng lặp và dọn dẹp các tiến trình...");

    for (const script of originalScripts) {
        const processes = getRunningNodeProcesses(script);
        processes.forEach(pid => {
            try {
                process.kill(pid);
                console.log(`Đã đóng tiến trình ${pid} của script ${script}`);
            } catch (err) {
                // Có thể tiến trình đã tự đóng trước đó
            }
        });
    }

    process.exit();
});

function getRunningNodeProcesses(scriptName) {
    const scriptPath = path.join(__dirname, scriptName);
    const processes = [];

    try {
        // Chỉ hoạt động trên Windows (Sử dụng WMIC)
        const wmicOutput = require('child_process').execSync(
            `wmic process where "commandline like '%${scriptPath.replace(/\\/g, '\\\\')}%'" get processid /value`, 
            { encoding: 'utf8' }
        );
        const lines = wmicOutput.split('\r\n');
        for (const line of lines) {
            if (line.startsWith('ProcessId=')) {
                const pid = parseInt(line.substring('ProcessId='.length));
                if (!isNaN(pid)) processes.push(pid);
            }
        }
    } catch (err) {
        // Có thể lệnh wmic không khả dụng hoặc không tìm thấy tiến trình
    }
    return processes;
}