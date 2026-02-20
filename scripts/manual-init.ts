import fs from 'fs';
import path from 'path';
import { sheetsClient } from '../lib/sheets/client';

async function main() {
    // Load .env.local
    const envPath = path.resolve(__dirname, '../.env.local');
    if (fs.existsSync(envPath)) {
        const envConfig = fs.readFileSync(envPath, 'utf8');
        envConfig.split('\n').forEach((line) => {
            const [key, value] = line.split('=');
            if (key && value) {
                process.env[key.trim()] = value.trim();
            }
        });
    } else {
        console.warn('.env.local not found at', envPath);
    }

    console.log('Initializing sheets...');
    try {
        await sheetsClient.initializeSheets();
        console.log('Sheets initialized successfully!');
    } catch (error) {
        console.error('Failed to initialize sheets:', error);
        process.exit(1);
    }
}

main();
