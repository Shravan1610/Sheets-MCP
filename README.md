# Sheets-MCP

## Connect Google Sheets to Claude Desktop

This guide will help you set up a connection between Claude Desktop and Google Sheets. Once set up, you can ask Claude to create spreadsheets, read data, write data, format cells, and more - all through conversation.

---

## What You'll Need

Before starting, make sure you have:

- A Google account
- Claude Desktop installed on your computer
- Docker Desktop installed and running ([Download here](https://www.docker.com/products/docker-desktop))
- 30 minutes of time

---

## Step 1: Download This Project

First, get the project files on your computer.

**Option A: Download ZIP**
1. Click "Download ZIP"
2. Unzip the file to a location you'll remember (like your Desktop or Documents folder)

**Option B: Using Terminal (Mac) or Command Prompt (Windows)**
```bash
git clone https://github.com/Shravan1610/Sheets-MCP.git
cd Sheets-MCP
```

---

## Step 2: Get Google Credentials

You need to tell Google that your app is allowed to access your spreadsheets.

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project (or use an existing one)
   - Click "Select a project" at the top
   - Click "New Project"
   - Give it any name like "My Sheets Access"
3. Enable the Google Sheets API:
   - Click the menu (☰) → "APIs & Services" → "Library"
   - Search for "Google Sheets API"
   - Click on it and click "Enable"
4. Create OAuth credentials:
   - Go to "APIs & Services" → "Credentials"
   - Click "Create Credentials" → "OAuth client ID"
   - If asked, configure the consent screen:
     - User Type: External (it's fine)
     - App name: Whatever you want
     - Your email for user support
     - Save and continue through the screens
   - Back to creating OAuth client ID:
     - Choose "Web application"
     - Name it anything
     - Add authorized redirect URI: `https://developers.google.com/oauthplayground/`
     - Click "Create"
5. Download the credentials:
   - You'll see a popup with Client ID and Secret
   - Click "Download JSON"
   - **Important:** Rename this file to `credentials.json`
   - Move it into your project folder (the folder you downloaded/cloned in Step 1)

---

## Step 3: Install Project Dependencies

Now we'll install the required software packages.

**Open Terminal (Mac) or Command Prompt (Windows):**

**Mac:** Press `Command + Space`, type "Terminal", and press Enter

**Windows:** Press `Windows Key`, type "cmd", and press Enter

**Navigate to the project folder:**

Replace `path/to` with the actual location where you saved the project. For example:
- If on Desktop: `cd ~/Desktop/Sheets-MCP`
- If in Documents: `cd ~/Documents/Sheets-MCP`

```bash
cd path/to/Sheets-MCP
```

**Install the packages:**

```bash
npm install
```

You'll see text scrolling by - this is normal. Wait until it finishes (you'll see the command prompt return).

---

## Step 4: Authenticate with Google

This step connects your Google account to the MCP server.

Run this command:

```bash
node auth.js
```

You'll see:
1. A long URL - copy and paste it into your browser
2. Sign in to Google
3. Click "Advanced" → "Go to [your app name] (unsafe)" (this is normal for personal projects)
4. Click "Allow" to give access to spreadsheets
5. You'll be redirected to a page - copy the code from the URL (after `code=`)
6. Paste it back in the terminal where it says "Enter the authorization code"

If successful, you'll see "Token saved to token.json" ✅

**What just happened?** You created a `token.json` file that lets the app access your Google Sheets securely.

---

## Step 5: Package Everything with Docker

Now we'll package everything into a container that Claude Desktop can use.

**Make sure Docker Desktop is running!** 
- Mac: Look for the Docker whale icon in your menu bar at the top
- Windows: Look for the Docker whale icon in your system tray at the bottom

If Docker isn't running, open Docker Desktop and wait for it to start.

**In your terminal, run this command:**

```bash
docker build -t google-sheets-mcp .
```

**Important:** Don't forget the period (`.`) at the end!

This will take 2-3 minutes the first time. You'll see lots of text - that's normal. Just wait for it to finish.

When complete, you'll see something like:
```
Successfully built abc123
Successfully tagged google-sheets-mcp:latest
```

---

## Step 6: Configure Claude Desktop

Now we'll tell Claude Desktop about your new Google Sheets connection.

### Edit Claude's Configuration File

**Mac:**

In Terminal, run:
```bash
nano ~/Library/Application\ Support/Claude/claude_desktop_config.json
```

This opens a text editor in your terminal.

**Windows:**

In Command Prompt, run:
```bash
notepad %APPDATA%\Claude\claude_desktop_config.json
```

This opens Notepad with the configuration file.

---

### Add the Configuration

**If the file is empty or doesn't exist**, paste this entire content:

```json
{
  "mcpServers": {
    "google-sheets": {
      "command": "docker",
      "args": [
        "run",
        "--rm",
        "-i",
        "google-sheets-mcp:latest"
      ]
    }
  }
}
```

**If the file already has content**, you'll see something like other MCP servers listed. In that case:
1. Find the `"mcpServers": {` line
2. Add a comma after the last server's closing `}`
3. Add the google-sheets section before the final `}`

Example of adding to existing config:
```json
{
  "mcpServers": {
    "some-other-server": {
      "command": "..."
    },
    "google-sheets": {
      "command": "docker",
      "args": [
        "run",
        "--rm",
        "-i",
        "google-sheets-mcp:latest"
      ]
    }
  }
}
```

**Save the file:**
- **Mac (nano):** Press `Control + O`, then `Enter` to save, then `Control + X` to exit
- **Windows (Notepad):** Click File → Save, then close Notepad

---

## Step 7: Restart Claude Desktop

**This is important:** You must completely quit Claude Desktop, not just close the window.

**Mac:**
1. Click on Claude Desktop to make it active
2. Press `Command + Q` on your keyboard
   - OR right-click the Claude icon in your Dock and click "Quit"

**Windows:**
1. Look for the Claude icon in your system tray (bottom-right corner)
2. Right-click it and select "Exit"

**Wait 5 seconds, then open Claude Desktop again.**

---

## Step 8: Test Your Setup!

Open a new conversation in Claude and ask:

```
"What Google Sheets tools do you have?"
```

You should see Claude respond with a list of 8 tools:
- `read_sheet` - Read data from cells
- `write_sheet` - Write data to cells
- `append_sheet` - Add rows to the bottom
- `create_sheet` - Create a new tab
- `create_spreadsheet` - Create a whole new spreadsheet
- `get_spreadsheet_info` - Get info about a spreadsheet
- `clear_range` - Clear cells
- `format_cells` - Make cells bold, colored, etc.

If you see these tools, **congratulations! It's working!** 🎉

---

## How to Use It

### Quick Start: Create Your First Spreadsheet

Try this command in Claude:

```
"Create a new spreadsheet called 'My First Sheet' with a tab called 'Data' that has columns: Name, Email, Phone"
```

Claude will create the spreadsheet and give you a link to it!

### Finding Your Spreadsheet ID

Open any Google Sheet in your browser. The URL looks like:
```
https://docs.google.com/spreadsheets/d/1ABC123xyz456/edit
```

The part between `/d/` and `/edit` is your spreadsheet ID: `1ABC123xyz456`

You'll need this ID for most commands.

### Example Commands

**Create a new spreadsheet:**
```
"Create a new spreadsheet called 'My Budget 2025' with sheets named 'Income', 'Expenses', and 'Summary'"
```

**Read data:**
```
"Read cells A1:D10 from the 'Sales' sheet in spreadsheet 1ABC123xyz"
```

**Write data:**
```
"In spreadsheet 1ABC123xyz, write this to the 'Expenses' sheet starting at A1:
Row 1: Date, Category, Amount, Notes
Row 2: 2025-01-15, Food, 45.50, Groceries"
```

**Append data:**
```
"Add this row to the bottom of the 'Log' sheet in spreadsheet 1ABC123xyz:
2025-01-15, Task completed, John"
```

**Format cells:**
```
"Make cells A1:E1 in spreadsheet 1ABC123xyz bold with a blue background"
```

**Get spreadsheet info:**
```
"Show me all the sheets in spreadsheet 1ABC123xyz"
```

---

## Real-World Examples

### Budget Tracker

```
"Create a budget tracker spreadsheet called 'Personal Budget 2025' with:
1. 'Income' sheet with columns: Date, Source, Amount
2. 'Expenses' sheet with columns: Date, Category, Amount, Notes
3. 'Summary' sheet for totals
Format all header rows with bold text and gray background"
```

### Task Management

```
"Create a task tracker called 'Project Tasks' with columns:
Task, Priority, Status, Assigned To, Due Date

Add these tasks:
1. Setup database, High, In Progress, Alice, 2025-01-20
2. Design UI, Medium, Not Started, Bob, 2025-01-25
3. Write tests, Low, Not Started, Charlie, 2025-01-30

Format the header row with blue background and white text"
```

### Sales Dashboard

```
"Create a sales dashboard called 'Q1 Sales 2025' with:

Sheet 1 - 'Daily Sales':
Columns: Date, Sales Rep, Amount, Product

Sheet 2 - 'Summary':
Columns: Sales Rep, Total Sales, Number of Deals

Format headers with bold text"
```

---

## Troubleshooting

### Problem: Tools Don't Appear in Claude

**Solution:**
1. Check that Docker Desktop is running (look for the whale icon)
2. Completely quit Claude Desktop:
   - Mac: Press `Command + Q`
   - Windows: Right-click system tray icon → Exit
3. Wait 5 seconds
4. Open Claude Desktop again
5. Check your config file doesn't have typos

### Problem: "No token found" Error

**Solution:**

Go back to your terminal in the project folder and run:
```bash
node auth.js
```

Follow the authentication steps again, then rebuild:
```bash
docker build -t google-sheets-mcp .
```

Restart Claude Desktop completely.

### Problem: "Requested entity was not found"

This error means:
- The spreadsheet ID is incorrect (check you copied it correctly from the URL)
- You don't have permission to access that spreadsheet
- The spreadsheet was deleted

### Problem: Docker Build Fails

Before building with Docker, make sure you have these files in your project folder:
- `credentials.json` (from Step 2)
- `token.json` (created in Step 4)

Check they exist by running:
```bash
ls credentials.json token.json
```

If either is missing, go back to the relevant step.

---

## Tips for Best Results

### Be Specific with Commands
Good: "Read cells A1:D10 from Sheet1 in spreadsheet 1ABC123"
Less good: "Read some data from my spreadsheet"

### Always Use the Spreadsheet ID
Good: "In spreadsheet 1ABC123xyz..."
Less good: "In that spreadsheet we worked on before..."

### Break Down Complex Tasks
For big projects, ask Claude to:
1. First create the spreadsheet
2. Then add the data
3. Then format the headers
4. Finally apply colors

### Keep Track of Your Spreadsheet IDs
When Claude creates a new spreadsheet, it will give you the ID. Save it somewhere (like a note) so you can easily use it later.

---

## Important Security Information

**Keep these files private and never share them:**
- `credentials.json` - Contains your Google OAuth credentials
- `token.json` - Contains your access token

These files are already set to be ignored by git (in `.gitignore`), so they won't be uploaded if you share this project.

**If you accidentally share these files:**
1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Go to "APIs & Services" → "Credentials"
3. Find your OAuth 2.0 Client ID and delete it
4. Create new credentials (repeat Step 2 of this guide)
5. Re-authenticate (repeat Step 4 of this guide)

---

## What This Can and Cannot Do

**What you CAN do:**
- Create new spreadsheets
- Read data from cells
- Write data to cells
- Add rows to the bottom of sheets
- Format cells (colors, bold, etc.)
- Create new tabs/sheets
- Clear cell ranges
- Get information about spreadsheets

**What you CANNOT do:**
- List all your spreadsheets automatically
- Delete spreadsheets
- Share spreadsheets with others
- Change spreadsheet permissions
- Create charts or graphs
- Run complex formulas (though you can write formula text into cells)

---

## If Something Goes Wrong

**Checklist - go through these in order:**

1. ✓ Is Docker Desktop running? (check for whale icon)
2. ✓ Do you have `credentials.json` in the project folder?
3. ✓ Do you have `token.json` in the project folder?
4. ✓ Did you run `npm install` successfully?
5. ✓ Did you run `docker build -t google-sheets-mcp .` successfully?
6. ✓ Is your Claude config file formatted correctly (valid JSON)?
7. ✓ Did you completely quit and restart Claude Desktop?

**Start completely fresh:**

If nothing works, you can start over. In your terminal:

```bash
# Remove old Docker containers and images
docker stop $(docker ps -aq)
docker rmi google-sheets-mcp

# Clean up and reinstall
rm -rf node_modules package-lock.json
npm install

# Re-authenticate
node auth.js

# Rebuild Docker image
docker build -t google-sheets-mcp .
```

Then completely quit and restart Claude Desktop.

---

## You're All Set!

You now have Claude Desktop connected to Google Sheets! 

**Ideas for what to try:**
- "Create a budget tracker for 2025"
- "Make a todo list spreadsheet with columns for task, priority, and status"
- "Create a workout tracker"
- "Build a contact list with name, email, and phone columns"
- "Make a meal planning spreadsheet for the week"

Have fun! If you need help with specific tasks, just ask Claude in a normal conversation - it will know how to use the tools.

---

## Need Help?

If you run into issues or have questions, you can:
- Check the Troubleshooting section above
- Ask Claude directly (it can help troubleshoot)
- Review each step to make sure you didn't miss anything

Remember: The most common issue is forgetting to completely quit and restart Claude Desktop after changing the config file!
