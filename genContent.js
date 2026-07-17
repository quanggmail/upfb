const fs = require('fs');
const csv = require('csv-parser');
const createCsvWriter = require('csv-writer').createObjectCsvWriter;
const { GOOGLE_API_KEY } = require('./private-config');

const API_KEY = GOOGLE_API_KEY;
const MODEL = "gemini-flash-latest"; // Model ổn định nhất hiện tại
const URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;

async function callGeminiApi(prompt) {
    const response = await fetch(URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json" }
        })
    });
    
    if (!response.ok) {
        const error = await response.text();
        throw new Error(`API Connection Failed: ${response.status} - ${error}`);
    }
    
    const data = await response.json();
    let text = data.candidates[0].content.parts[0].text;
    
    const start = text.indexOf('[');
    const end = text.lastIndexOf(']');
    if (start !== -1 && end !== -1) {
        text = text.substring(start, end + 1);
    }
    return text;
}

async function processAds() {
    let rows = [];
    let productCodes = [];

    console.log("--- BẮT ĐẦU QUÉT FILE CSV ---");

    fs.createReadStream('postfb_products.csv')
        .pipe(csv())
        .on('data', (data) => {
            rows.push(data);
            if (data.code && parseInt(data.quantity || 0) > 0) {
                productCodes.push(data.code);
            }
        })
        .on('end', async () => {
            console.log(`- Tìm thấy ${productCodes.length} sản phẩm.`);
            
            // ĐÃ CHỈNH BATCH SIZE LÊN 50
            const batchSize = 50; 
            const adsMap = new Map();

            for (let i = 0; i < productCodes.length; i += batchSize) {
                const batch = productCodes.slice(i, i + batchSize);
                console.log(`--- Đang xử lý đợt ${Math.floor(i/batchSize) + 1} (${batch.length} mã) ---`);

                const prompt = `Viết nội dung quảng cáo cho các mã: ${batch.join(', ')}. 
                YÊU CẦU BẮT BUỘC: 
                1. Mỗi mã viết 1 đoạn nội dung riêng biệt.
                2. KHÔNG nhắc lại mã sản phẩm, KHÔNG bắt đầu bằng tên thương hiệu hay mã ở đầu câu.
                3. Nội dung tập trung vào chất lượng, cảm giác khi sử dụng, sang trọng, đẳng cấp.
                4. Dưới 20 từ mỗi câu.
                5. Trả về JSON array: [{"code": "mã", "content": "nội dung"}]. Không lời dẫn, không markdown.`;

                try {
                    const text = await callGeminiApi(prompt);
                    const batchData = JSON.parse(text);
                    batchData.forEach(item => adsMap.set(String(item.code), item.content));
                    
                    // TĂNG NGHỈ LÊN 20 GIÂY ĐỂ ĐỠ BỊ QUOTA KHI GỬI 50 MÃ CÙNG LÚC
                    console.log("... Đang nghỉ 20 giây để hệ thống ổn định ...");
                    await new Promise(r => setTimeout(r, 20000));
                } catch (err) {
                    console.error("LỖI ĐỢT NÀY:", err.message);
                }
            }

            const filteredRows = rows.filter(row => parseInt(row.quantity || 0) > 0);
            filteredRows.forEach(row => {
                if (row.code && adsMap.has(String(row.code))) {
                    row.name = adsMap.get(String(row.code));
                }
            });

            const csvWriter = createCsvWriter({
                path: 'postfb_products_updated.csv',
                header: Object.keys(rows[0]).map(key => ({ id: key, title: key }))
            });

            await csvWriter.writeRecords(filteredRows);
            console.log("--- HOÀN THÀNH: Kiểm tra postfb_products_updated.csv ---");
        });
}

processAds();