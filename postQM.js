const { chromium } = require('playwright'); // Correct import for Chrome/Chromium
const path = require('path');
const fs = require('fs');
const csv = require('csv-parser');
const { getRandomRowFromCSV, getRandomLineContent, getImagePaths, typeSlowly, postFacebook, postFacebookGroupSale, postFacebookGroupCN } = require('./post_utils');
const CONFIG = require('./config');
async function processCSVAndPost() {
    try {
        const csvPath = CONFIG.getCSVFilePath();
        const randomRow = await getRandomRowFromCSV(csvPath,  'selected_rows.txt');
        if (randomRow) {
        const chromePath = 'C:\\Users\\admin\\chrome\\win64-133.0.6943.98\\chrome-win64\\chrome.exe'; // Your Chrome path
        const userDataDir = path.join(__dirname, 'my_chrome_profile'); // Your user data directory

        if (!fs.existsSync(userDataDir)) {
          fs.mkdirSync(userDataDir, { recursive: true }); // Create if doesn't exist
        }

        const context = await chromium.launchPersistentContext(userDataDir, { // Use chromium
            executablePath: chromePath,
            headless: false // Set to true for headless mode
        });

        const success = await postFacebook('https://www.facebook.com', randomRow, context, "Quynh", "vn");
        const context2 = await chromium.launchPersistentContext(userDataDir, { // Use chromium
                executablePath: chromePath,
                headless: false // Set to true for headless mode
        });
        const successSale = await postFacebookGroupSale('https://www.facebook.com/groups/346957033846248', randomRow, context2, "vn");
        const context3 = await chromium.launchPersistentContext(userDataDir, { // Use chromium
                executablePath: chromePath,
                headless: false // Set to true for headless mode
        });
        const successGhien = await postFacebookGroupSale('https://www.facebook.com/groups/ghienpierrecardin', randomRow, context3, "vn");
        
        const context4 = await chromium.launchPersistentContext(userDataDir, {
            executablePath: chromePath,
            headless: false // Set to true for headless mode
        });
        const successCN = await postFacebookGroupCN('https://www.facebook.com/groups/283232770796004', randomRow, context4, "vn");


        } else {
            console.log("No random row found.");
        }
    } catch (error) {
        console.error("Error processing CSV:", error);

    }
}

processCSVAndPost();