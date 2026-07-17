const { chromium } = require('playwright');
const csv = require('csv-parser');
const fs = require('fs');
const path = require('path');
const { getRandomRowFromCSV, getRandomLineContent, getImagePaths,typeSlowly, postFacebook, postFacebookGroupSale, postFacebookGroupCN } = require('./post_utils');
const CONFIG = require('./config');
let chromeBetaPath;
let userDataDir;

function initializeChromePath() {
    if (!chromeBetaPath) {
        chromeBetaPath = {
            win32: 'C:\\Program Files\\CocCoc\\Browser\\Application\\browser.exe',
            darwin: '/Applications/Google Chrome Beta.app/Contents/MacOS/Google Chrome Beta',
            linux: '/usr/bin/google-chrome-beta'
        }[process.platform];

        if (!chromeBetaPath) {
            throw new Error("Unsupported platform for Chrome path.");
        }
    }
}

function initializeUserDataDir() {
    userDataDir = {
        win32: 'C:\\Users\\admin\\AppData\\Local\\CocCoc\\Browser\\User Data',
        darwin: '/Users/<YourUsername>/Library/Application Support/Google/Chrome Beta/',
        linux: '/home/<YourUsername>/.config/google-chrome-beta/'
    }[process.platform];

    if (!userDataDir) {
        console.error('Chrome Beta user data directory not found for your OS.');
        return;
    }
}


async function processCSVAndPost() {
    try {
        const csvPath = CONFIG.getCSVFilePath();
        const randomRow = await getRandomRowFromCSV(csvPath,  'selected_rows.txt');
        
        if (randomRow) {
            initializeChromePath();
            initializeUserDataDir();
            const context = await chromium.launchPersistentContext(userDataDir, {
                executablePath: chromeBetaPath,
                headless: false // Set to true for headless mode
            });
       
            const success = await postFacebook('https://www.facebook.com', randomRow, context, "Pie", "vn");
            const context2 = await chromium.launchPersistentContext(userDataDir, {
                executablePath: chromeBetaPath,
                headless: false // Set to true for headless mode
            });
            const successSale = await postFacebookGroupSale('https://www.facebook.com/groups/346957033846248', randomRow, context2, "vn");
            const context3 = await chromium.launchPersistentContext(userDataDir, {
                executablePath: chromeBetaPath,
                headless: false // Set to true for headless mode
            });
            const successGhien = await postFacebookGroupSale('https://www.facebook.com/groups/ghienpierrecardin', randomRow, context3, "vn");
            
            const context4 = await chromium.launchPersistentContext(userDataDir, {
                            executablePath: chromeBetaPath,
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