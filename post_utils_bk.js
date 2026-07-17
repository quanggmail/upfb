const csv = require('csv-parser');
const fs = require('fs'); // Dùng cho createReadStream, existsSync (API callback/đồng bộ)
const fsPromises = require('fs').promises; // Dùng cho readFile, writeFile, open, readdir (API Promise/await)
const path = require('path');

const createCsvWriter = require('csv-writer').createObjectCsvWriter; // Install csv-writer
const LABEL_PHOTO_VIDEO_EN = 'Photo/video';
const LABEL_PHOTO_VIDEO_VN = 'Ảnh/video';

const LABEL_WHAT_IS_UR_MIND_EN = "What\'s on your mind";
const LABEL_WHAT_IS_UR_MIND_VN = "ơi, bạn đang nghĩ gì thế?";

const LABEL_ADD_PHOTO_VIDEO_EN = "Add photos/videos";
const LABEL_ADD_PHOTO_VIDEO_VN = "Thêm ảnh/video";

const LABEL_POST_EN = "Post";
const LABEL_POST_VN = "Đăng";

const LABEL_WRITE_SOMETHING_EN = "Write something...";
const LABEL_WRITE_SOMETHING_VN = "Bạn viết gì đi...";

const LABEL_CREATE_PUBLIC_POST_EN = "Create a public post…";
const LABEL_CREATE_PUBLIC_POST_VN = "Tạo bài viết công khai...";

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
            //await page.locator(`span:has-text("${userName} ${LABEL_WHAT_IS_UR_MIND_VN}")`).first().click();
            await page.locator(`text="${userName} ${LABEL_WHAT_IS_UR_MIND_VN}"`).click();
            contentEditableDivLocator = `div[aria-placeholder="${userName} ${LABEL_WHAT_IS_UR_MIND_VN}"]`;
        }
    
        
        await page.waitForSelector(contentEditableDivLocator);
        
        let description = "";
        
      
        if (productData) { // Check if productData exists
             let createPostDialog;
            if (language === 'en') {
                createPostDialog = `div[aria-label="${LABEL_PHOTO_VIDEO_EN}"]`;
            } else {
                createPostDialog = `div[aria-label="${LABEL_PHOTO_VIDEO_VN}"]`;
            }
            
            await page.waitForSelector(createPostDialog);
            const fileChooserPromise = page.waitForEvent('filechooser');
            
            if (language === 'en') {
                await page.locator(`div[aria-label="${LABEL_PHOTO_VIDEO_EN}"][role="button"]`).nth(1).click();
                
            } else {
                await page.locator(`div[aria-label="${LABEL_PHOTO_VIDEO_VN}"][role="button"]`).nth(1).click();
            }
           
            try {
            const imagePaths = await getImagePaths(productData);
            
            const fileChooser = await fileChooserPromise;
            await fileChooser.setFiles(imagePaths);
            console.log('File chooser successfully detected.');
            } catch (error) {
            console.log('Error in File chooser');
            console.error(`An error occurred during image upload process: ${error.message}`);
            }
            
            productName = await getRandomLineContent(productData.name);
            console.log(productName);

            const finalDescription = `${productName}\n ${productData.price}\n ${productData.size}\n`;
            
            await page.locator(contentEditableDivLocator).focus();
            
            await typeSlowly(page.locator(contentEditableDivLocator), finalDescription);
            await page.waitForTimeout(4000);
            if (language === 'en') {
                if (userName == "Thu" || userName == "Thao" || userName == "Nguyen") {
                    await page.click(`div[aria-label="Next"]`);
                    await page.waitForTimeout(4000);
                    await page.click(`div[aria-label="${LABEL_POST_EN}"]`);
                } else {
                    await page.click(`div[aria-label="${LABEL_POST_EN}"]`);
                }
                
            } else {
                if (userName == "Pierre" || userName == "Pie" || userName == "Thao") {
                    await page.click(`div[aria-label="Tiếp"]`);
                    await page.waitForTimeout(4000);
                    await page.click(`div[aria-label="${LABEL_POST_VN}"]`);
                } else {
                    await page.click(`div[aria-label="${LABEL_POST_VN}"]`);
                }
                
            } 
            
        } else {
            console.log("No product data to post.");
        }


        await context.close(); // Close the browser context *inside* the function
        return true; // Indicate success

    } catch (error) {
        console.error("Error posting to Facebook:", error);
        return false; // Indicate failure
    }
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


async function getRandomRowFromCSV(filePath, selectedRowFileTxt) {
    return new Promise((resolve, reject) => {
        const results = [];
        let nowRow = null;
        let validRowsCount = 0; // Count rows after filtering
        const columnCodes = []; // Array to store column codes
        const columnCodeColumn = 'code'; // Column name is now "code"

        // SỬ DỤNG fs GỐC (fs.createReadStream)
        fs.createReadStream(filePath)
            .pipe(csv())
            .on('data', (data) => {
                if (data.quantity && parseInt(data.quantity) === 0) {
                    //console.log(`Skipping row due to quantity 0: ${JSON.stringify(data)}`);
                    console.log(`Skipping row due to quantity 0`);
                    return;
                }
                results.push(data);
                validRowsCount++; // Increment count for valid rows

                for (const key in data) {
                    if (data[key] === 'yes') {
                        nowRow = data;
                        console.log(`Found row with 'yes' value: ${JSON.stringify(data)}`);
                        break;
                    }
                }

                // Extract column code
                if (data[columnCodeColumn]) {
                    columnCodes.push(data[columnCodeColumn]);
                } else {
                    console.warn(`Column '${columnCodeColumn}' not found in row: ${JSON.stringify(data)}`);
                }

            })
            .on('end', async () => {
                console.log(`CSV file processing completed. Total valid rows: ${validRowsCount}`);
                if (nowRow) {
                    const columnCode = nowRow[columnCodeColumn];
                    console.log(`Row with 'yes' found, Column Code: ${columnCode}`);
                    try {
                        await writeSelectedRow(columnCode, selectedRowFileTxt);
                        resolve(nowRow);
                    } catch (writeError) {
                        console.error(`Error writing selected row to file: ${writeError}`);
                        reject(writeError);
                    }
                    return;
                } else if (validRowsCount === 0) {
                    console.log("No valid rows found in CSV after filtering.");
                    resolve(null);
                } else if (validRowsCount === 1) {
                    const columnCode = results[0][columnCodeColumn];
                    console.log("Only one valid row found, selecting it. Column Code: ", columnCode);
                    try {
                        await writeSelectedRow(columnCode, selectedRowFileTxt);
                        resolve(results[0]);
                    } catch (writeError) {
                        console.error(`Error writing selected row to file: ${writeError}`);
                        reject(writeError);
                    }
                } else {
                    try {
                        // SỬA: Thay totalRows bằng Set size nếu cần (nhưng giữ nguyên logic cũ nếu ổn)
                        const allUsed = await checkIfAllColumnCodesUsed(columnCodes.length, selectedRowFileTxt);

                        if (allUsed) {
                            console.log("All column codes used. Resetting selected_rows.txt");
                            await resetSelectedRowsFile(selectedRowFileTxt);
                        }

                        let randomColumnCode;
                        let attempts = 0;
                        const maxAttempts = validRowsCount * 2;

                        do {
                            // Generate randomIndex from 1 to validRowsCount
                            const randomIndex = Math.floor(Math.random() * validRowsCount);
                            randomColumnCode = results[randomIndex][columnCodeColumn];

                            const exists = await checkIfColumnCodeExists(randomColumnCode, selectedRowFileTxt);
                            if (!exists) {
                                console.log(`Selected random column code: ${randomColumnCode}`);
                                await writeSelectedRow(randomColumnCode, selectedRowFileTxt);
                                resolve(results[randomIndex]);
                                return;
                            } else {
                                console.log(`Column code ${randomColumnCode} already used. Trying again.`);
                            }
                            attempts++;
                            if (attempts >= maxAttempts) {
                                console.error("Maximum attempts reached for finding a unique column code.");
                                await resetSelectedRowsFile(selectedRowFileTxt);
                                attempts = 0;
                            }
                        } while (true);

                    } catch (error) {
                        console.error(`Error during random selection: ${error}`);
                        reject(error);
                    }
                }
            })
            .on('error', (error) => {
                console.error(`Error reading CSV file: ${error}`);
                reject(error);
            });
    });
}



async function checkIfColumnCodeExists(index, selectedRowFileTxt) {
    try {
        const filePath = path.join(__dirname, selectedRowFileTxt);
        // Check if the file exists first to avoid errors (Dùng fs gốc)
        if (!fs.existsSync(filePath)) {
            return false; // File doesn't exist, so index can't exist
        }
        // Dùng fsPromises
        const fileContent = await fsPromises.readFile(filePath, 'utf8');
        const indices = fileContent.split(',');
        return indices.includes(index.toString());
    } catch (error) {
        if (error.code === 'ENOENT') {
            return false; // File doesn't exist, so index can't exist
        }
        console.error("Error checking if index exists:", error);
        return true; // Return true to prevent infinite loop if there's an error
    }
}


async function checkIfAllColumnCodesUsed(totalRows, selectedRowFileTxt) {
    try {
        const filePath = path.join(__dirname, selectedRowFileTxt);
        // Dùng fs gốc
        if (!fs.existsSync(filePath)) {
            return false; // No indices used yet
        }
        // Dùng fsPromises
        const fileContent = await fsPromises.readFile(filePath, 'utf8');
        const indices = fileContent.split(',');
        return indices.length === totalRows; // All used if lengths match

    } catch (error) {
        console.error("Error checking if all indices used:", error);
        return false; // Assume not all used to avoid issues
    }
}

async function resetSelectedRowsFile(selectedRowFileTxt) {
    try {
        const filePath = path.join(__dirname, selectedRowFileTxt);
        // Dùng fsPromises
        await fsPromises.writeFile(filePath, ''); // Overwrite with empty string
        console.log(`${selectedRowFileTxt} has been reset.`);
    } catch (error) {
        console.error(`Error resetting ${selectedRowFileTxt}:`, error);
    }
}


async function writeSelectedRow(rowIndex, selectedRowFileTxt) {
    const filePath = path.join(__dirname, selectedRowFileTxt);

    try {
        // Dùng fsPromises
        const fileHandle = await fsPromises.open(filePath, 'a');

        const stats = await fsPromises.stat(filePath);
        const isFirstWrite = stats.size === 0;

        const contentToWrite = isFirstWrite ? `${rowIndex}` : `,${rowIndex}`;

        await fileHandle.write(contentToWrite);
        await fileHandle.close();

        console.log(`Row index ${rowIndex} written to ${selectedRowFileTxt}`);

    } catch (error) {
        console.error("Error writing to selected rows TXT:", error);
    }
}



async function getRandomLineContent(text) {
    /**
     * Gets a random line from a string where each line is separated by a newline character,
     * AND replaces dots with newlines within the randomly selected line.
     *
     * @param {string} text The input string with lines separated by newline characters.
     * @returns {string|null} The content of a random line from the input string (with dots replaced by newlines),
     * or null if the input is empty.
     */
    // THÊM KIỂM TRA ĐỂ TRÁNH LỖI TypeError: Cannot read properties of undefined (reading 'split')
    if (!text || typeof text !== 'string') {
        console.error("Lỗi: Dữ liệu tên sản phẩm (productData.name) không phải là chuỗi hợp lệ. Trả về rỗng.");
        return ""; 
    }
    
    const lines = text.split('\n');
    if (lines.length === 0) {
        return null;
    }
    const randomIndex = Math.floor(Math.random() * lines.length);
    let randomLine = lines[randomIndex].trim(); // Get the line content and trim whitespace

    // Replace dots with newlines within the selected line:
    randomLine = randomLine.replace(/\./g, '\n'); 

    return randomLine;
}

/**
 * Thuật toán Fisher-Yates shuffle để xáo trộn mảng ngẫu nhiên.
 * @param {Array} array Mảng cần xáo trộn.
 * @returns {Array} Mảng đã được xáo trộn.
 */
function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]]; // Swap
    }
    return array;
}

async function getImagePaths(productData) {
    /**
     * Converts a comma-separated string of image filenames into an array of image paths.
     * Uses __dirname and productData.path to construct the full paths.
     * Logic mới: Nếu productData.image là '*', sẽ lấy tất cả ảnh từ productData.path.
     *
     * @param {object} productData Đối tượng chứa 'image' (tên file ảnh hoặc '*') và 'path' (thư mục ảnh).
     * @returns {string[]} Mảng các đường dẫn ảnh tuyệt đối đã được sắp xếp ngẫu nhiên.
     */
    const imagePath = productData.path; 
    const fullDirPath = path.join(__dirname, imagePath); 
    let imageFilenames = [];
    
    // 1. Xử lý trường hợp "lấy tất cả ảnh" (*)
    if (productData.image === '*') {
        try {
            console.log(`Đang quét tất cả ảnh trong thư mục: ${fullDirPath}`);
            
            // DÙNG fsPromises.readdir ĐỂ CÓ THỂ DÙNG await
            const files = await fsPromises.readdir(fullDirPath);

            // Lọc chỉ lấy các file có đuôi ảnh thông dụng
            imageFilenames = files.filter(file => {
                const lowerCaseFile = file.toLowerCase();
                return lowerCaseFile.endsWith('.jpg') || 
                       lowerCaseFile.endsWith('.jpeg') || 
                       lowerCaseFile.endsWith('.png') ||
                       lowerCaseFile.endsWith('.webp');
            });

            if (imageFilenames.length === 0) {
                console.warn(`CẢNH BÁO: Không tìm thấy file ảnh nào (*.jpg, *.png,...) trong thư mục: ${fullDirPath}`);
            }

        } catch (error) {
            console.error(`LỖI: Không thể đọc thư mục ${fullDirPath} (Kiểm tra đường dẫn và quyền truy cập): ${error.message}`);
            return []; // Trả về mảng rỗng nếu có lỗi
        }

    } 
    // 2. Xử lý trường hợp chuỗi tên file (logic cũ)
    else if (productData.image) {
        // Chia chuỗi tên file (ví dụ: "1.jpg, 2.png")
        imageFilenames = productData.image.split(',').map(filename => filename.trim());
    } 
    // 3. Xử lý trường hợp rỗng
    else {
        return []; 
    }

    // 4. Chuyển đổi danh sách tên file thành đường dẫn tuyệt đối
    let imagePaths = imageFilenames.map(filename => {
        return path.join(fullDirPath, filename);
    });
    
    // 5. SẮP XẾP NGẪU NHIÊN CÁC ĐƯỜNG DẪN 
    imagePaths = shuffleArray(imagePaths);

    console.log(`Đã tạo ${imagePaths.length} đường dẫn ảnh và sắp xếp ngẫu nhiên.`);
    return imagePaths;
}
   
  async function typeSlowly(locator, text, delay = 170) {
    for (let i = 0; i < text.length; i++) {
        await locator.type(text[i], { delay });
    }
}


  
module.exports = {
    getRandomRowFromCSV,
    getRandomLineContent,
    getImagePaths,
    typeSlowly,
    postFacebook,
    postFacebookGroupSale,
    postFacebookGroupCN
};