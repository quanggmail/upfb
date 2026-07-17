// groqService.js
const API_URL = "https://api.groq.com/openai/v1/chat/completions";

async function callGroqApi(apiKey, prompt) {
    const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            model: "llama-3.3-70b-versatile",
            messages: [{ role: "user", content: prompt }],
            response_format: { type: "json_object" },
            temperature: 0.7
        })
    });
    
    if (!response.ok) {
        const error = await response.text();
        throw new Error(`Groq API Error: ${response.status} - ${error}`);
    }
    
    const data = await response.json();
    const content = data.choices[0].message.content;
    const parsed = JSON.parse(content);
    
    // Trả về mảng ads nằm trong object kết quả
    return parsed.ads || [];
}

module.exports = { callGroqApi };