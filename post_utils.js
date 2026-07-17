const csv = require('csv-parser');
const fs = require('fs'); 
const fsPromises = require('fs').promises; 
const path = require('path');

const LABEL_PHOTO_VIDEO_EN = 'Photo/video';
const LABEL_PHOTO_VIDEO_VN = 'Ảnh/video';
const LABEL_WHAT_IS_UR_MIND_EN = "What\'s on your mind";
const LABEL_WHAT_IS_UR_MIND_VN = "ơi, bạn đang nghĩ gì thế?";
const LABEL_POST_EN = "Post";
const LABEL_POST_VN = "Đăng";
const LABEL_WRITE_SOMETHING_EN = "Write something...";
const LABEL_WRITE_SOMETHING_VN = "Bạn viết gì đi...";

const LABEL_CREATE_PUBLIC_POST_EN = "Create a public post…";
const LABEL_CREATE_PUBLIC_POST_VN = "Tạo bài viết công khai...";

// --- HÀM 1: ĐĂNG FACEBOOK CÁ NHÂN ---
async function postFacebook(facebookURL, productData, context, userName, language) {  
    try {
        const page = await context.newPage();
        await page.goto(facebookURL);
        let contentEditableDivLocator;
        if (language === 'en') {
            await page.waitForSelector(`span:has-text("${LABEL_WHAT_IS_UR_MIND_EN}, ${userName}?")`); 
            await page.locator(`text="${LABEL_WHAT_IS_UR_MIND_EN}, ${userName}?"`).click();
            contentEditableDivLocator = `div[aria-placeholder="${LABEL_WHAT_IS_UR_MIND_EN}, ${userName}?"]`;
        } else {
            await page.waitForSelector(`span:has-text("${userName} ${LABEL_WHAT_IS_UR_MIND_VN}")`); 
            await page.locator(`text="${userName} ${LABEL_WHAT_IS_UR_MIND_VN}"`).click();
            contentEditableDivLocator = `div[aria-placeholder="${userName} ${LABEL_WHAT_IS_UR_MIND_VN}"]`;
        }
        
        await page.waitForSelector(contentEditableDivLocator);
        
        if (productData) {
            let createPostDialog = language === 'en' ? `div[aria-label="${LABEL_PHOTO_VIDEO_EN}"]` : `div[aria-label="${LABEL_PHOTO_VIDEO_VN}"]`;
            await page.waitForSelector(createPostDialog);
            const fileChooserPromise = page.waitForEvent('filechooser');
            
            if (language === 'en') {
                await page.locator(`div[aria-label="${LABEL_PHOTO_VIDEO_EN}"][role="button"]`).nth(1).click();
            } else {
                await page.locator(`div[aria-label="${LABEL_PHOTO_VIDEO_VN}"][role="button"]`).nth(1).click();
            }
           
            const imagePaths = await getImagePaths(productData);
            const fileChooser = await fileChooserPromise;
            await fileChooser.setFiles(imagePaths);
            
            let productName = await getRandomLineContent(productData.name);
            const finalDescription = `${productName}\n ${productData.price}\n ${productData.size}\n`;
            
            await page.locator(contentEditableDivLocator).focus();
            await typeSlowly(page.locator(contentEditableDivLocator), finalDescription);
            await page.waitForTimeout(4000);

            const postLabel = language === 'en' ? LABEL_POST_EN : LABEL_POST_VN;
            const nextLabel = language === 'en' ? "Next" : "Tiếp";

            if (userName == "Thu" || userName == "Thao" || userName == "Nguyen" || userName == "Pierre" || userName == "Pie") {
                await page.click(`div[aria-label="${nextLabel}"]`);
                await page.waitForTimeout(4000);
            }
            await page.click(`div[aria-label="${postLabel}"]`);
        }
        await context.close(); 
        return true;
    } catch (error) {
        console.error("Error posting to Facebook Personal:", error);
        return false;
    }
}

// --- HÀM 2: ĐĂNG GROUP SALE HT (ĐÃ SỬA LỖI TRUYỀN THAM SỐ) ---
async function postFacebookGroupSaleHT(facebookURL, productData, page, language) {
    try {
        console.log(`Đang truy cập nhóm: ${facebookURL}`);
        await page.goto(facebookURL);

        
        
        // 1. Click mở hộp thoại đăng bài
        const openBoxSelector = 'div[role="main"] div[role="button"]:has-text("Write something..."), div[role="main"] div[role="button"]:has-text("Bạn viết gì đi..."), div[role="main"] span:has-text("What\'s on your mind?")';
        await page.waitForSelector(openBoxSelector, { timeout: 10000 });
        await page.click(openBoxSelector);

        // 2. Focus vào Create your post... 
        const contentEditableDivLocator = 'div[role="textbox"][aria-placeholder*="Create your post"], div[role="textbox"][aria-placeholder*="Tạo bài viết"], div[role="textbox"][aria-placeholder*="Bạn viết gì đi"]';
        await page.waitForSelector(contentEditableDivLocator);
        
        if (productData) {
            // Logic xử lý ảnh
            let createPostDialog = language === 'en' ? `div[aria-label="${LABEL_PHOTO_VIDEO_EN}"]` : `div[aria-label="${LABEL_PHOTO_VIDEO_VN}"]`;
            await page.waitForSelector(createPostDialog);
            const fileChooserPromise = page.waitForEvent('filechooser');
            
            if (language === 'en') {
            const selector = `div[aria-label="${LABEL_PHOTO_VIDEO_EN}"][role="button"]`;
            const count = await page.locator(selector).count();
            console.log(`=> Tìm thấy tổng cộng: ${count} nút Photo/video`);

                await page.locator(`div[aria-label="${LABEL_PHOTO_VIDEO_EN}"][role="button"]`).nth(0).click();
            } else {
                await page.locator(`div[aria-label="${LABEL_PHOTO_VIDEO_VN}"][role="button"]`).nth(0).click();
            }

            const imagePaths = await getImagePaths(productData);
            const fileChooser = await fileChooserPromise;
            await fileChooser.setFiles(imagePaths);

            // Logic xử lý nội dung văn bản
            let productName = await getRandomLineContent(productData.name);
            const finalDescription = `${productName}\n ${productData.price}\n ${productData.size}\n`;
            
            // Focus và gõ chậm bằng hàm typeSlowly định nghĩa bên dưới
            await page.locator(contentEditableDivLocator).focus();
            await typeSlowly(page.locator(contentEditableDivLocator), finalDescription);

            await page.waitForTimeout(4000); 
            
            // Nhấn nút Đăng
            const postLabel = language === 'en' ? LABEL_POST_EN : LABEL_POST_VN;
            await page.click(`div[aria-label="${postLabel}"]`);

            console.log('Post published successfully in Group HT!');
            return true;
        }
    } catch (error) {
        console.error("Error posting to Facebook Group HT:", error.message);
        return false;
    }
}

async function postFacebookGroupSalePCTH(facebookURL, productData, page, language) {
    try {
        console.log(`Đang truy cập nhóm: ${facebookURL}`);
        await page.goto(facebookURL);

        
        
        // 1. Click mở hộp thoại đăng bài
        // Lưu ý: Thêm textarea vào selector vì đôi khi nút bấm là textarea thu nhỏ
        const openBoxSelector = 'div[role="main"] div[role="button"]:has-text("Bạn viết gì đi..."), div[role="main"] span:has-text("Bạn viết gì đi"), textarea[placeholder*="Bạn viết gì đi"]';
        await page.waitForSelector(openBoxSelector, { timeout: 5000 });
        await page.click(openBoxSelector);
        console.log('Đã click mở hộp thoại đăng bài');

        // 2. Focus vào ô nhập liệu (Sửa từ div sang textarea theo HTML thực tế của bạn)
        // Selector này khớp với thẻ <textarea aria-label="Tạo bài viết..." ...> bạn đã gửi
        //const contentEditableDivLocator = 'textarea[placeholder="Tạo bài viết..."]';
//         console.log(
//   "Số ô input tìm thấy:",
//   await page.locator('div[contenteditable="true"]').count()
// );
//         const contentEditableDivLocator = 'div[contenteditable="true"]';
        //await page.click(contentEditableDivLocator);
        //await page.waitForTimeout(5000);
        //await page.keyboard.press('Tab'); 
        
        console.log("Đã tìm thấy ô nhập liệu và nhấn Tab để focus.");
        if (productData) {
            // Logic xử lý ảnh
            let createPostDialog = language === 'en' ? `div[aria-label="${LABEL_PHOTO_VIDEO_EN}"]` : `div[aria-label="${LABEL_PHOTO_VIDEO_VN}"]`;
            await page.waitForSelector(createPostDialog);
            const fileChooserPromise = page.waitForEvent('filechooser');
            
            if (language === 'en') {
            const selector = `div[aria-label="${LABEL_PHOTO_VIDEO_EN}"][role="button"]`;
            const count = await page.locator(selector).count();
            console.log(`=> Tìm thấy tổng cộng: ${count} nút Photo/video`);

                await page.locator(`div[aria-label="${LABEL_PHOTO_VIDEO_EN}"][role="button"]`).nth(0).click();
            } else {
                await page.locator(`div[aria-label="${LABEL_PHOTO_VIDEO_VN}"][role="button"]`).nth(0).click();
            }

            const imagePaths = await getImagePaths(productData);
            const fileChooser = await fileChooserPromise;
            await fileChooser.setFiles(imagePaths);

            // Logic xử lý nội dung văn bản
            let productName = await getRandomLineContent(productData.name);
            const finalDescription = `${productName}\n ${productData.price}\n ${productData.size}\n`;
            console.log("Logic xử lý nội dung văn bản");
            // Focus và gõ chậm bằng hàm typeSlowly định nghĩa bên dưới
            //await page.locator(contentEditableDivLocator).focus();
            const inputBox = page.locator('div[role="dialog"] div[contenteditable="true"]').first();
            await typeSlowly(inputBox, finalDescription);
            //await typeSlowly(page.locator(contentEditableDivLocator), finalDescription);
            console.log("Sau khi type slowly");
            await page.waitForTimeout(4000); 
            
            // Nhấn nút Đăng
            const postLabel = language === 'en' ? LABEL_POST_EN : LABEL_POST_VN;
            await page.click(`div[aria-label="${postLabel}"]`);

            console.log('Post published successfully in Group PCTH!');
            return true;
        }
    } catch (error) {
        console.error("Error posting to Facebook Group PCTH:", error.message);
        return false;
    }
}

async function postFacebookGroupCNHT(url, productData, page, lang) {
    // Gọi hàm thực thi đăng bài
    await postFacebookGroupSaleHT(url, productData, page, lang);
    
    // Sửa lỗi: Lấy context từ đối tượng page để đóng
    await page.context().close(); 
    return true;
}

async function postFacebookGroupSale(facebookURL, productData, page, language) {
    try {
        console.log(`Đang truy cập nhóm: ${facebookURL}`);
        await page.goto(facebookURL);

        
        
        // 1. Click mở hộp thoại đăng bài
        const openBoxSelector = 'div[role="main"] div[role="button"]:has-text("Write something..."), div[role="main"] div[role="button"]:has-text("Bạn viết gì đi..."), div[role="main"] span:has-text("What\'s on your mind?")';
        await page.waitForSelector(openBoxSelector, { timeout: 10000 });
        await page.click(openBoxSelector);

        // 2. Focus vào Create your post... 
        const contentEditableDivLocator = 'div[role="textbox"][aria-placeholder*="Create your post"], div[role="textbox"][aria-placeholder*="Tạo bài viết"], div[role="textbox"][aria-placeholder*="Bạn viết gì đi"]';
        await page.waitForSelector(contentEditableDivLocator);
        
        if (productData) {
            // Logic xử lý ảnh
            let createPostDialog = language === 'en' ? `div[aria-label="${LABEL_PHOTO_VIDEO_EN}"]` : `div[aria-label="${LABEL_PHOTO_VIDEO_VN}"]`;
            await page.waitForSelector(createPostDialog);
            const fileChooserPromise = page.waitForEvent('filechooser');
            
            if (language === 'en') {
            const selector = `div[aria-label="${LABEL_PHOTO_VIDEO_EN}"][role="button"]`;
            const count = await page.locator(selector).count();
            console.log(`=> Tìm thấy tổng cộng: ${count} nút Photo/video`);

                await page.locator(`div[aria-label="${LABEL_PHOTO_VIDEO_EN}"][role="button"]`).nth(0).click();
            } else {
                await page.locator(`div[aria-label="${LABEL_PHOTO_VIDEO_VN}"][role="button"]`).nth(0).click();
            }

            const imagePaths = await getImagePaths(productData);
            const fileChooser = await fileChooserPromise;
            await fileChooser.setFiles(imagePaths);

            // Logic xử lý nội dung văn bản
            let productName = await getRandomLineContent(productData.name);
            const finalDescription = `${productName}\n ${productData.price}\n ${productData.size}\n`;
            
            // Focus và gõ chậm bằng hàm typeSlowly định nghĩa bên dưới
            await page.locator(contentEditableDivLocator).focus();
            await typeSlowly(page.locator(contentEditableDivLocator), finalDescription);

            await page.waitForTimeout(4000); 
            
            // Nhấn nút Đăng
            const postLabel = language === 'en' ? LABEL_POST_EN : LABEL_POST_VN;
            await page.click(`div[aria-label="${postLabel}"]`);

            console.log('Post published successfully in Group HT!');
            return true;
        }
    } catch (error) {
        console.error("Error posting to Facebook Group HT:", error.message);
        return false;
    }
}

// --- CÁC HÀM BỔ TRỢ ---
async function getRandomRowFromCSV(filePath, selectedRowFileTxt) {
    return new Promise((resolve, reject) => {
        const results = [];
        let nowRow = null;
        let validRowsCount = 0;
        const columnCodeColumn = 'code';
        const columnCodes = [];

        fs.createReadStream(filePath)
            .pipe(csv())
            .on('data', (data) => {
                if (data.quantity && parseInt(data.quantity) === 0) return;
                results.push(data);
                validRowsCount++;
                for (const key in data) {
                    if (data[key] === 'yes') { nowRow = data; break; }
                }
                if (data[columnCodeColumn]) columnCodes.push(data[columnCodeColumn]);
            })
            .on('end', async () => {
                if (nowRow) {
                    await writeSelectedRow(nowRow[columnCodeColumn], selectedRowFileTxt);
                    resolve(nowRow);
                } else if (validRowsCount === 0) {
                    resolve(null);
                } else {
                    const allUsed = await checkIfAllColumnCodesUsed(columnCodes.length, selectedRowFileTxt);
                    if (allUsed) await resetSelectedRowsFile(selectedRowFileTxt);

                    let attempts = 0;
                    while (true) {
                        const randomIndex = Math.floor(Math.random() * validRowsCount);
                        const code = results[randomIndex][columnCodeColumn];
                        const exists = await checkIfColumnCodeExists(code, selectedRowFileTxt);
                        if (!exists) {
                            await writeSelectedRow(code, selectedRowFileTxt);
                            resolve(results[randomIndex]);
                            return;
                        }
                        attempts++;
                        if (attempts > validRowsCount * 2) await resetSelectedRowsFile(selectedRowFileTxt);
                    }
                }
            });
    });
}

async function postFacebookGroupSale(facebookURL, productData, context, language) {  // Function to encapsulate posting logic
    try {
       
        const page = await context.newPage();
        await page.goto(facebookURL);
        let contentEditableDivLocator;

        
        if (language === 'en') {
            await page.waitForSelector(`span:has-text("${LABEL_WRITE_SOMETHING_EN}")`);
            await page.locator(`text="${LABEL_WRITE_SOMETHING_EN}"`).click();
            contentEditableDivLocator = `div[aria-placeholder="${LABEL_WRITE_SOMETHING_EN}"]`;

        } else {
            
            await page.waitForSelector(`span:has-text("${LABEL_WRITE_SOMETHING_VN}")`);
            await page.locator(`text="${LABEL_WRITE_SOMETHING_VN}"`).click();
            contentEditableDivLocator = `div[aria-placeholder="${LABEL_WRITE_SOMETHING_VN}"]`;
        }
        
        
        await page.waitForSelector(contentEditableDivLocator);
     
        if (productData) {
            let createPostDialog;
            if (language === 'en') {
                createPostDialog = `div[aria-label="${LABEL_PHOTO_VIDEO_EN}"]`;
            } else {
                createPostDialog = `div[aria-label="${LABEL_PHOTO_VIDEO_VN}"]`;
            }

            await page.waitForSelector(createPostDialog);
            const fileChooserPromise = page.waitForEvent('filechooser');
            if (language === 'en') {
                await page.waitForSelector(`div[aria-label="${LABEL_PHOTO_VIDEO_EN}"]`);
                await page.locator(`div[aria-label="${LABEL_PHOTO_VIDEO_EN}"][role="button"]`).click();

            
            } else {
                await page.waitForSelector(`div[aria-label="${LABEL_PHOTO_VIDEO_VN}"]`);
                await page.locator(`div[aria-label="${LABEL_PHOTO_VIDEO_VN}"][role="button"]`).click();
            }

           
            
            const imagePaths = await getImagePaths(productData);
            const fileChooser = await fileChooserPromise;
            await fileChooser.setFiles(imagePaths);

            productName = await getRandomLineContent(productData.name);
            console.log(productName);
            const finalDescription = `${productName}\n ${productData.price}\n ${productData.size}\n`;
            
            await page.locator(contentEditableDivLocator).focus();
            async function typeSlowly(locator, text, delay = 50) {
                for (let i = 0; i < text.length; i++) {
                    await locator.type(text[i], { delay });
                }
            }
            await typeSlowly(page.locator(contentEditableDivLocator), finalDescription);

            await page.waitForTimeout(4000); 
            
            if (language === 'en') {
                await page.click(`div[aria-label="${LABEL_POST_EN}"]`);
            } else {
                await page.click(`div[aria-label="${LABEL_POST_VN}"]`);
            } 
        

            console.log('Post published successfully!');
        } else {
            console.log("No product data to post.");
        }


        await context.close(); // Close the browser context *inside* the function
        return true; // Indicate success

    } catch (error) {
        console.error("Error posting to Facebook Group:", error);

        return false; // Indicate failure
    }
}

async function postFacebookGroupCN(facebookURL, productData, context, language) {
    try {
       
        const page = await context.newPage();
        await page.goto(facebookURL);
        let contentEditableDivLocator;
        
        if (language === 'en') {
            await page.waitForSelector(`span:has-text("${LABEL_WRITE_SOMETHING_EN}")`);
            await page.locator(`text="${LABEL_WRITE_SOMETHING_EN}"`).click();
            contentEditableDivLocator = `div[aria-placeholder="${LABEL_CREATE_PUBLIC_POST_EN}"]`;

        } else {
            
            await page.waitForSelector(`span:has-text("${LABEL_WRITE_SOMETHING_VN}")`);
            await page.locator(`text="${LABEL_WRITE_SOMETHING_VN}"`).click();
            
            contentEditableDivLocator = `div[aria-placeholder="${LABEL_CREATE_PUBLIC_POST_VN}"]`;
        }
        
        
        await page.waitForSelector(contentEditableDivLocator);
        
        
        if (productData) {
            let createPostDialog;
            if (language === 'en') {
                createPostDialog = `div[aria-placeholder="${LABEL_CREATE_PUBLIC_POST_EN}"]`;
            } else {
                createPostDialog = `div[aria-placeholder="${LABEL_CREATE_PUBLIC_POST_VN}"]`;
            }

            await page.waitForSelector(createPostDialog);
            const fileChooserPromise = page.waitForEvent('filechooser');
            if (language === 'en') {
                await page.waitForSelector(`div[aria-label="${LABEL_PHOTO_VIDEO_EN}"]`);
                await page.click(`div[aria-label="${LABEL_PHOTO_VIDEO_EN}"]`);
            
            } else {
                await page.waitForSelector(`div[aria-label="${LABEL_PHOTO_VIDEO_VN}"]`);
                await page.click(`div[aria-label="${LABEL_PHOTO_VIDEO_VN}"]`);
            }
            
            const imagePaths = await getImagePaths(productData);
            const fileChooser = await fileChooserPromise;
            await fileChooser.setFiles(imagePaths);

            productName = await getRandomLineContent(productData.name);
            console.log(productName);
            const finalDescription = `${productName}\n ${productData.price}\n ${productData.size}\n`;
            
            await page.locator(contentEditableDivLocator).focus();
            async function typeSlowly(locator, text, delay = 50) {
                for (let i = 0; i < text.length; i++) {
                    await locator.type(text[i], { delay });
                }
            }
            await typeSlowly(page.locator(contentEditableDivLocator), finalDescription);

            await page.waitForTimeout(4000); 
            
            if (language === 'en') {
                await page.click(`div[aria-label="${LABEL_POST_EN}"]`);
            } else {
                await page.click(`div[aria-label="${LABEL_POST_VN}"]`);
            } 
        

            console.log('Post published successfully!');
        } else {
            console.log("No product data to post.");
        }


        await context.close(); // Close the browser context *inside* the function
        return true; // Indicate success

    } catch (error) {
        console.error("Error posting to Facebook Group:", error);

        return false; // Indicate failure
    }
}

async function writeSelectedRow(rowIndex, selectedRowFileTxt) {
    const filePath = path.join(__dirname, selectedRowFileTxt);
    try {
        const contentToWrite = (fs.existsSync(filePath) && fs.readFileSync(filePath, 'utf8').length > 0) ? `,${rowIndex}` : `${rowIndex}`;
        fs.appendFileSync(filePath, contentToWrite);
    } catch (error) { console.error(error); }
}

async function checkIfColumnCodeExists(index, selectedRowFileTxt) {
    const filePath = path.join(__dirname, selectedRowFileTxt);
    if (!fs.existsSync(filePath)) return false;
    const fileContent = fs.readFileSync(filePath, 'utf8');
    return fileContent.split(',').includes(index.toString());
}

async function checkIfAllColumnCodesUsed(totalRows, selectedRowFileTxt) {
    const filePath = path.join(__dirname, selectedRowFileTxt);
    if (!fs.existsSync(filePath)) return false;
    const fileContent = fs.readFileSync(filePath, 'utf8');
    return fileContent.split(',').filter(x => x).length >= totalRows;
}

async function resetSelectedRowsFile(selectedRowFileTxt) {
    const filePath = path.join(__dirname, selectedRowFileTxt);
    fs.writeFileSync(filePath, '');
}

async function getRandomLineContent(text) {
    if (!text || typeof text !== 'string') return ""; 
    const lines = text.split('\n');
    const randomIndex = Math.floor(Math.random() * lines.length);
    return lines[randomIndex].trim().replace(/\./g, '\n');
}

function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

async function getImagePaths(productData) {
    const fullDirPath = path.join(__dirname, productData.path); 
    let imageFilenames = [];
    if (productData.image === '*') {
        const files = fs.readdirSync(fullDirPath);
        imageFilenames = files.filter(f => /\.(jpg|jpeg|png|webp)$/i.test(f));
    } else if (productData.image) {
        imageFilenames = productData.image.split(',').map(f => f.trim());
    }
    return shuffleArray(imageFilenames.map(f => path.join(fullDirPath, f)));
}

async function typeSlowly(locator, text, delay = 100) {
    if (!text) return;
    for (const char of text) {
        await locator.type(char, { delay });
    }
}

// --- MODULE EXPORTS ---
module.exports = {
    getRandomRowFromCSV,
    getRandomLineContent,
    getImagePaths,
    typeSlowly,
    postFacebook,
    postFacebookGroupSaleHT,
    postFacebookGroupCNHT,
    postFacebookGroupSale,
    postFacebookGroupCN,
    postFacebookGroupSalePCTH
};