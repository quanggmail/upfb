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
        const operaPath = path.join('C:', 'Users', 'admin', 'AppData', 'Local', 'Programs', 'Opera', 'opera.exe');

        const userDataDir = path.join(__dirname, 'my_opera_profile'); // Your user data directory

        if (!fs.existsSync(userDataDir)) {
          fs.mkdirSync(userDataDir, { recursive: true }); // Create if doesn't exist
        }

        const context = await chromium.launchPersistentContext(userDataDir, { // Use chromium
            executablePath: operaPath,
            headless: false, // Set to true for headless mode,
            
        });

        const success = await postFacebook('https://www.facebook.com', randomRow, context, "Candy", "vn");
        
        const context2 = await chromium.launchPersistentContext(userDataDir, { // Use chromium
                executablePath: operaPath,
                headless: false,
                
        });
        const successSale = await postFacebookGroupSale('https://www.facebook.com/groups/346957033846248', randomRow, context2, "vn");
        const context3 = await chromium.launchPersistentContext(userDataDir, { // Use chromium
                executablePath: operaPath,
                headless: false,
        
        });
        const successGhien = await postFacebookGroupSale('https://www.facebook.com/groups/ghienpierrecardin', randomRow, context3, "vn");
        
        const context4 = await chromium.launchPersistentContext(userDataDir, {
            executablePath: operaPath,
            headless: false,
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