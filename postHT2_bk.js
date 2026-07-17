const { chromium } = require('playwright');
const csv = require('csv-parser');
const fs = require('fs');
const path = require('path');
const CONFIG = require('./config');
const { getRandomRowFromCSV, getRandomLineContent, getImagePaths, typeSlowly, postFacebook, postFacebookGroupSale, postFacebookGroupCN } = require('./post_utils');

async function processCSVAndPost() {
    try {
        const csvPath = CONFIG.getCSVFilePath();
        const randomRow = await getRandomRowFromCSV(csvPath,  'selected_rows.txt');
        if (randomRow) {
        

            const chromeBetaPath = 'D:\\chromeHT\\chrome\\win64-116.0.5793.0\\chrome-win64\\chrome.exe'; // Your Chrome path
            const userDataDir = 'D:\\profile\\HT_profile'; // Your user data directory
            if (!fs.existsSync(userDataDir)) {
                    fs.mkdirSync(userDataDir, { recursive: true }); // Create if doesn't exist
            }

            const context = await chromium.launchPersistentContext(userDataDir, {
                                         executablePath: chromeBetaPath,
                                         headless: false // Set to true for headless mode
            });
            const success = await postFacebook('https://www.facebook.com', randomRow, context, "Thao", "en");
            const context2 = await chromium.launchPersistentContext(userDataDir, {
                executablePath: chromeBetaPath,
                headless: false // Set to true for headless mode
            });
            const successSale = await postFacebookGroupSale('https://www.facebook.com/groups/346957033846248', randomRow, context2, "en");
            const context3 = await chromium.launchPersistentContext(userDataDir, {
                executablePath: chromeBetaPath,
                headless: false // Set to true for headless mode
            });
            const successGhien = await postFacebookGroupSale('https://www.facebook.com/groups/ghienpierrecardin', randomRow, context3, "en");
            
            const context4 = await chromium.launchPersistentContext(userDataDir, {
                executablePath: chromeBetaPath,
                headless: false // Set to true for headless mode
            });
            const successCN = await postFacebookGroupCN('https://www.facebook.com/groups/283232770796004', randomRow, context4, "en");
            
        }
        else {
            console.log("No random row found.");
        }
    } catch (error) {
        console.error("Error processing CSV:", error);

    }
}

processCSVAndPost();