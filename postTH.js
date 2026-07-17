const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const csv = require('csv-parser');
const CONFIG = require('./config');
const { getRandomRowFromCSV, getRandomLineContent, getImagePaths, typeSlowly, postFacebook, postFacebookGroupSale, postFacebookGroupCN } = require('./post_utils');

async function openEdgeAndGoToFacebook() {
    try {
        const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'; // Path to your msedge.exe

        const userDataDir = path.join(__dirname, 'my_edge_profile'); // Choose a directory for Edge's user data

        if (!fs.existsSync(userDataDir)) {
          fs.mkdirSync(userDataDir, { recursive: true }); // Create if it doesn't exist
        }

        const context = await chromium.launchPersistentContext(userDataDir, {
            executablePath: edgePath,
            headless: false // Set to true for headless mode if needed
        });

        return context; // Return the context if you need it later

    } catch (error) {
        console.error("Error opening Microsoft Edge:", error);
        return null;
    }
}

async function processCSVAndPost() {
    try {
        console.log('Start find random index...');
        const csvPath = CONFIG.getCSVFilePath();
        const randomRow = await getRandomRowFromCSV(csvPath,  'selected_rows.txt');
                
        if (randomRow) {
            const context = await openEdgeAndGoToFacebook();
            const success = await postFacebook('https://www.facebook.com', randomRow, context, "Thao", "vn");
            
            const context1 = await openEdgeAndGoToFacebook();
            const successSale = await postFacebookGroupSale('https://www.facebook.com/groups/346957033846248', randomRow, context1, "vn");

            const context2 = await openEdgeAndGoToFacebook();
            const successGhien = await postFacebookGroupSale('https://www.facebook.com/groups/ghienpierrecardin', randomRow, context2, "vn");
        
            const context4 = await openEdgeAndGoToFacebook();
            const successCN = await postFacebookGroupCN('https://www.facebook.com/groups/283232770796004', randomRow, context4, "vn");

        } else {
            console.log("No random row found.");
        }
    } catch (error) {
        console.error("Error processing CSV:", error);

    }
}

processCSVAndPost();