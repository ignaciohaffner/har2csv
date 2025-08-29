#!/usr/bin/env node

import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';
import { exec } from 'child_process';
import { promisify } from 'util';
import { convertHarToCsv } from '../lib/convert.js';

const execAsync = promisify(exec);

async function main() {
  try {
    const currentDir = process.cwd();
    const harPath = path.join(currentDir, 'captura.har');
    const csvPath = path.join(currentDir, 'graphql_requests_with_responses.csv');

    console.log(`🔍 Looking for HAR file at: ${harPath}`);

    // Check if HAR file exists
    try {
      await fs.access(harPath);
    } catch (error) {
      console.error(`❌ HAR file not found at: ${harPath}`);
      console.error('Please make sure the file exists and try again.');
      process.exit(1);
    }

    console.log('📖 Reading HAR file...');
    
    // Convert HAR to CSV
    await convertHarToCsv(harPath, csvPath);
    
    console.log(`✅ CSV file created successfully at: ${csvPath}`);
    console.log('🚀 Opening CSV file...');

    // Open the CSV file with default application
    const platform = os.platform();
    let command;
    
    if (platform === 'win32') {
      // Use cmd /c start to properly handle file associations in Windows
      command = `cmd /c start "" "${csvPath}"`;
    } else if (platform === 'darwin') {
      command = `open "${csvPath}"`;
    } else {
      command = `xdg-open "${csvPath}"`;
    }

    try {
      await execAsync(command);
      console.log('📊 CSV file opened successfully!');
    } catch (error) {
      console.log('⚠️  CSV file created but could not be opened automatically.');
      console.log(`Please open it manually: ${csvPath}`);
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

main();