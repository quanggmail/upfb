// geminiService.js
const MODEL = "gemini-flash-latest"; 
const URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=`;

async function callGeminiApi(apiKey, prompt, retries = 3) {
    for (let i = 0; i < retries; i++) {
        try {
            const response = await fetch(`${URL}${apiKey}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                    generationConfig: { responseMimeType: "application/json" }
                })
            });

            if (response.status === 503) throw new Error("Server quá tải (503)");
            if (!response.ok) throw new Error(`API Error: ${response.status}`);
            
            const data = await response.json();
            let text = data.candidates[0].content.parts[0].text;
            
            const start = text.indexOf('[');
            const end = text.lastIndexOf(']');
            if (start !== -1 && end !== -1) text = text.substring(start, end + 1);
            
            return JSON.parse(text);
        } catch (err) {
            console.warn(`[Lỗi] Đang thử lại lần (${i + 1}/${retries})...`);
            await new Promise(r => setTimeout(r, 8000));
        }
    }
    throw new Error("Không thể kết nối Gemini sau 3 lần thử.");
}

module.exports = { callGeminiApi };