#!/usr/bin/env node

/**
 * OAuth Authentication Helper for Google Sheets MCP
 * 
 * This script helps you authenticate with Google OAuth2 and save the token.
 * Run this BEFORE building the Docker container.
 * 
 * Usage:
 *   1. Place your OAuth credentials.json file in this directory
 *   2. Run: node auth.js
 *   3. Follow the authorization URL in your browser
 *   4. Copy the authorization code and paste it back
 *   5. A token.json file will be created
 */

import * as fs from 'fs';
import * as readline from 'readline';
import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';

const SCOPES = ['https://www.googleapis.com/auth/spreadsheets'];
const TOKEN_PATH = './token.json';
const CREDENTIALS_PATH = './credentials.json';

/**
 * Load OAuth2 credentials
 */
function loadCredentials() {
  try {
    const content = fs.readFileSync(CREDENTIALS_PATH, 'utf-8');
    const credentials = JSON.parse(content);
    const { client_id, client_secret, redirect_uris } = credentials.installed || credentials.web;
    return new google.auth.OAuth2(client_id, client_secret, redirect_uris[0]);
  } catch (error) {
    console.error('Error loading credentials.json');
    console.error('Make sure you have downloaded OAuth credentials from Google Cloud Console');
    console.error('Place the credentials.json file in this directory');
    process.exit(1);
  }
}

/**
 * Get new token after prompting for authorization code
 */
async function getNewToken(oAuth2Client) {
  const authUrl = oAuth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
  });

  console.log('\n========================================');
  console.log('GOOGLE SHEETS MCP AUTHORIZATION');
  console.log('========================================\n');
  console.log('1. Open this URL in your browser:\n');
  console.log(authUrl);
  console.log('\n2. Authorize the application');
  console.log('3. Copy the authorization code from the browser\n');

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve, reject) => {
    rl.question('Enter the authorization code: ', async (code) => {
      rl.close();
      try {
        const { tokens } = await oAuth2Client.getToken(code);
        oAuth2Client.setCredentials(tokens);
        
        // Save token to file
        fs.writeFileSync(TOKEN_PATH, JSON.stringify(tokens));
        console.log('\n✅ Success! Token saved to', TOKEN_PATH);
        console.log('You can now build and run the Docker container.\n');
        resolve();
      } catch (error) {
        console.error('\n❌ Error retrieving access token:', error);
        reject(error);
      }
    });
  });
}

/**
 * Main function
 */
async function main() {
  // Check if credentials file exists
  if (!fs.existsSync(CREDENTIALS_PATH)) {
    console.error('❌ credentials.json not found!');
    console.error('\nTo get OAuth credentials:');
    console.error('1. Go to https://console.cloud.google.com');
    console.error('2. Create a new project or select existing one');
    console.error('3. Enable Google Sheets API');
    console.error('4. Go to "Credentials" → "Create Credentials" → "OAuth client ID"');
    console.error('5. Choose "Desktop app" as application type');
    console.error('6. Download the credentials and save as credentials.json\n');
    process.exit(1);
  }

  // Check if token already exists
  if (fs.existsSync(TOKEN_PATH)) {
    console.log('⚠️  Token file already exists:', TOKEN_PATH);
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    rl.question('Do you want to re-authenticate? (y/N): ', async (answer) => {
      rl.close();
      if (answer.toLowerCase() === 'y') {
        const oAuth2Client = loadCredentials();
        await getNewToken(oAuth2Client);
      } else {
        console.log('Keeping existing token.');
      }
    });
  } else {
    const oAuth2Client = loadCredentials();
    await getNewToken(oAuth2Client);
  }
}

main().catch(console.error);
