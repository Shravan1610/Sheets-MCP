import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { google } from "googleapis";
import { OAuth2Client } from "google-auth-library";
import * as fs from "fs";
import * as path from "path";

// OAuth2 Configuration
const SCOPES = ["https://www.googleapis.com/auth/spreadsheets"];
const TOKEN_PATH = process.env.TOKEN_PATH || "/app/token.json";
const CREDENTIALS_PATH = process.env.CREDENTIALS_PATH || "/app/credentials.json";

let oAuth2Client: OAuth2Client | null = null;

/**
 * Load OAuth2 credentials from file
 */
function loadCredentials() {
  try {
    const content = fs.readFileSync(CREDENTIALS_PATH, "utf-8");
    const credentials = JSON.parse(content);
    const { client_id, client_secret, redirect_uris } = credentials.installed || credentials.web;
    return new google.auth.OAuth2(client_id, client_secret, redirect_uris[0]);
  } catch (error) {
    console.error("Error loading credentials:", error);
    throw new Error("Failed to load OAuth credentials. Make sure credentials.json exists.");
  }
}

/**
 * Get authenticated OAuth2 client
 */
function getAuthClient(): OAuth2Client {
  if (oAuth2Client) {
    return oAuth2Client;
  }

  oAuth2Client = loadCredentials();

  // Check if we have previously stored token
  if (fs.existsSync(TOKEN_PATH)) {
    const token = fs.readFileSync(TOKEN_PATH, "utf-8");
    oAuth2Client.setCredentials(JSON.parse(token));
  } else {
    throw new Error(
      "No token found. Please run the authentication flow first. " +
      "Set GOOGLE_AUTH_URL environment variable with the auth URL."
    );
  }

  return oAuth2Client;
}

/**
 * Get Google Sheets API client
 */
function getSheetsClient() {
  const auth = getAuthClient();
  return google.sheets({ version: "v4", auth });
}

/**
 * Format cell range (e.g., "Sheet1!A1:B2")
 */
function formatRange(spreadsheetId: string, sheetName: string, range: string): string {
  return `${sheetName}!${range}`;
}

// Create MCP server
const server = new Server(
  {
    name: "google-sheets-mcp",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "read_sheet",
        description: "Read data from a Google Sheet. Returns cell values from the specified range.",
        inputSchema: {
          type: "object",
          properties: {
            spreadsheet_id: {
              type: "string",
              description: "The ID of the spreadsheet (from the URL)",
            },
            sheet_name: {
              type: "string",
              description: "The name of the sheet/tab",
            },
            range: {
              type: "string",
              description: "The cell range to read (e.g., 'A1:B10')",
            },
          },
          required: ["spreadsheet_id", "sheet_name", "range"],
        },
      },
      {
        name: "write_sheet",
        description: "Write data to a Google Sheet. Overwrites existing data in the specified range.",
        inputSchema: {
          type: "object",
          properties: {
            spreadsheet_id: {
              type: "string",
              description: "The ID of the spreadsheet (from the URL)",
            },
            sheet_name: {
              type: "string",
              description: "The name of the sheet/tab",
            },
            range: {
              type: "string",
              description: "The starting cell range (e.g., 'A1')",
            },
            values: {
              type: "array",
              description: "2D array of values to write (array of rows, each row is an array of cells)",
            },
          },
          required: ["spreadsheet_id", "sheet_name", "range", "values"],
        },
      },
      {
        name: "append_sheet",
        description: "Append data to the end of a Google Sheet.",
        inputSchema: {
          type: "object",
          properties: {
            spreadsheet_id: {
              type: "string",
              description: "The ID of the spreadsheet (from the URL)",
            },
            sheet_name: {
              type: "string",
              description: "The name of the sheet/tab",
            },
            values: {
              type: "array",
              description: "2D array of values to append (array of rows, each row is an array of cells)",
            },
          },
          required: ["spreadsheet_id", "sheet_name", "values"],
        },
      },
      {
        name: "create_sheet",
        description: "Create a new sheet/tab in an existing spreadsheet.",
        inputSchema: {
          type: "object",
          properties: {
            spreadsheet_id: {
              type: "string",
              description: "The ID of the spreadsheet (from the URL)",
            },
            sheet_name: {
              type: "string",
              description: "The name for the new sheet/tab",
            },
          },
          required: ["spreadsheet_id", "sheet_name"],
        },
      },
      {
        name: "create_spreadsheet",
        description: "Create a new Google Spreadsheet.",
        inputSchema: {
          type: "object",
          properties: {
            title: {
              type: "string",
              description: "The title of the new spreadsheet",
            },
            sheet_names: {
              type: "array",
              description: "Optional array of sheet names to create (default: single 'Sheet1')",
            },
          },
          required: ["title"],
        },
      },
      {
        name: "get_spreadsheet_info",
        description: "Get information about a spreadsheet including all sheet names and properties.",
        inputSchema: {
          type: "object",
          properties: {
            spreadsheet_id: {
              type: "string",
              description: "The ID of the spreadsheet (from the URL)",
            },
          },
          required: ["spreadsheet_id"],
        },
      },
      {
        name: "clear_range",
        description: "Clear data from a specified range in a Google Sheet.",
        inputSchema: {
          type: "object",
          properties: {
            spreadsheet_id: {
              type: "string",
              description: "The ID of the spreadsheet (from the URL)",
            },
            sheet_name: {
              type: "string",
              description: "The name of the sheet/tab",
            },
            range: {
              type: "string",
              description: "The cell range to clear (e.g., 'A1:B10')",
            },
          },
          required: ["spreadsheet_id", "sheet_name", "range"],
        },
      },
      {
        name: "format_cells",
        description: "Apply formatting to cells (bold, italic, background color, text color, etc.).",
        inputSchema: {
          type: "object",
          properties: {
            spreadsheet_id: {
              type: "string",
              description: "The ID of the spreadsheet (from the URL)",
            },
            sheet_name: {
              type: "string",
              description: "The name of the sheet/tab",
            },
            range: {
              type: "string",
              description: "The cell range to format (e.g., 'A1:B10')",
            },
            bold: {
              type: "boolean",
              description: "Make text bold",
            },
            italic: {
              type: "boolean",
              description: "Make text italic",
            },
            background_color: {
              type: "string",
              description: "Background color in hex format (e.g., '#FF0000')",
            },
            text_color: {
              type: "string",
              description: "Text color in hex format (e.g., '#000000')",
            },
          },
          required: ["spreadsheet_id", "sheet_name", "range"],
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    const sheets = getSheetsClient();

    switch (name) {
      case "read_sheet": {
        const { spreadsheet_id, sheet_name, range } = args as {
          spreadsheet_id: string;
          sheet_name: string;
          range: string;
        };

        const fullRange = formatRange(spreadsheet_id, sheet_name, range);
        const response = await sheets.spreadsheets.values.get({
          spreadsheetId: spreadsheet_id,
          range: fullRange,
        });

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  range: response.data.range,
                  values: response.data.values || [],
                  rowCount: response.data.values?.length || 0,
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "write_sheet": {
        const { spreadsheet_id, sheet_name, range, values } = args as {
          spreadsheet_id: string;
          sheet_name: string;
          range: string;
          values: any[][];
        };

        const fullRange = formatRange(spreadsheet_id, sheet_name, range);
        const response = await sheets.spreadsheets.values.update({
          spreadsheetId: spreadsheet_id,
          range: fullRange,
          valueInputOption: "USER_ENTERED",
          requestBody: {
            values: values,
          },
        });

        return {
          content: [
            {
              type: "text",
              text: `Successfully wrote ${response.data.updatedCells} cells to ${response.data.updatedRange}`,
            },
          ],
        };
      }

      case "append_sheet": {
        const { spreadsheet_id, sheet_name, values } = args as {
          spreadsheet_id: string;
          sheet_name: string;
          values: any[][];
        };

        const response = await sheets.spreadsheets.values.append({
          spreadsheetId: spreadsheet_id,
          range: sheet_name,
          valueInputOption: "USER_ENTERED",
          requestBody: {
            values: values,
          },
        });

        return {
          content: [
            {
              type: "text",
              text: `Successfully appended ${response.data.updates?.updatedCells} cells to ${response.data.updates?.updatedRange}`,
            },
          ],
        };
      }

      case "create_sheet": {
        const { spreadsheet_id, sheet_name } = args as {
          spreadsheet_id: string;
          sheet_name: string;
        };

        const response = await sheets.spreadsheets.batchUpdate({
          spreadsheetId: spreadsheet_id,
          requestBody: {
            requests: [
              {
                addSheet: {
                  properties: {
                    title: sheet_name,
                  },
                },
              },
            ],
          },
        });

        const newSheet = response.data.replies?.[0]?.addSheet?.properties;
        return {
          content: [
            {
              type: "text",
              text: `Successfully created sheet "${newSheet?.title}" with ID ${newSheet?.sheetId}`,
            },
          ],
        };
      }

      case "create_spreadsheet": {
        const { title, sheet_names } = args as {
          title: string;
          sheet_names?: string[];
        };

        const sheets_to_create = sheet_names || ["Sheet1"];
        const response = await sheets.spreadsheets.create({
          requestBody: {
            properties: {
              title: title,
            },
            sheets: sheets_to_create.map((name) => ({
              properties: {
                title: name,
              },
            })),
          },
        });

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  spreadsheet_id: response.data.spreadsheetId,
                  url: response.data.spreadsheetUrl,
                  title: response.data.properties?.title,
                  sheets: response.data.sheets?.map((s) => s.properties?.title),
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "get_spreadsheet_info": {
        const { spreadsheet_id } = args as { spreadsheet_id: string };

        const response = await sheets.spreadsheets.get({
          spreadsheetId: spreadsheet_id,
        });

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  spreadsheet_id: response.data.spreadsheetId,
                  title: response.data.properties?.title,
                  url: response.data.spreadsheetUrl,
                  sheets: response.data.sheets?.map((sheet) => ({
                    name: sheet.properties?.title,
                    id: sheet.properties?.sheetId,
                    index: sheet.properties?.index,
                    rowCount: sheet.properties?.gridProperties?.rowCount,
                    columnCount: sheet.properties?.gridProperties?.columnCount,
                  })),
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "clear_range": {
        const { spreadsheet_id, sheet_name, range } = args as {
          spreadsheet_id: string;
          sheet_name: string;
          range: string;
        };

        const fullRange = formatRange(spreadsheet_id, sheet_name, range);
        const response = await sheets.spreadsheets.values.clear({
          spreadsheetId: spreadsheet_id,
          range: fullRange,
        });

        return {
          content: [
            {
              type: "text",
              text: `Successfully cleared range ${response.data.clearedRange}`,
            },
          ],
        };
      }

      case "format_cells": {
        const {
          spreadsheet_id,
          sheet_name,
          range,
          bold,
          italic,
          background_color,
          text_color,
        } = args as {
          spreadsheet_id: string;
          sheet_name: string;
          range: string;
          bold?: boolean;
          italic?: boolean;
          background_color?: string;
          text_color?: string;
        };

        // First, get sheet ID
        const spreadsheet = await sheets.spreadsheets.get({
          spreadsheetId: spreadsheet_id,
        });

        const sheet = spreadsheet.data.sheets?.find(
          (s) => s.properties?.title === sheet_name
        );

        if (!sheet || !sheet.properties?.sheetId) {
          throw new Error(`Sheet "${sheet_name}" not found`);
        }

        // Parse range (e.g., "A1:B2")
        const rangeMatch = range.match(/([A-Z]+)(\d+):([A-Z]+)(\d+)/);
        if (!rangeMatch) {
          throw new Error("Invalid range format. Use format like 'A1:B2'");
        }

        const startCol = rangeMatch[1].charCodeAt(0) - 65;
        const startRow = parseInt(rangeMatch[2]) - 1;
        const endCol = rangeMatch[3].charCodeAt(0) - 64;
        const endRow = parseInt(rangeMatch[4]);

        const format: any = {};
        if (bold !== undefined || italic !== undefined) {
          format.textFormat = {};
          if (bold !== undefined) format.textFormat.bold = bold;
          if (italic !== undefined) format.textFormat.italic = italic;
        }

        if (background_color) {
          const color = background_color.replace("#", "");
          format.backgroundColor = {
            red: parseInt(color.substring(0, 2), 16) / 255,
            green: parseInt(color.substring(2, 4), 16) / 255,
            blue: parseInt(color.substring(4, 6), 16) / 255,
          };
        }

        if (text_color) {
          const color = text_color.replace("#", "");
          if (!format.textFormat) format.textFormat = {};
          format.textFormat.foregroundColor = {
            red: parseInt(color.substring(0, 2), 16) / 255,
            green: parseInt(color.substring(2, 4), 16) / 255,
            blue: parseInt(color.substring(4, 6), 16) / 255,
          };
        }

        await sheets.spreadsheets.batchUpdate({
          spreadsheetId: spreadsheet_id,
          requestBody: {
            requests: [
              {
                repeatCell: {
                  range: {
                    sheetId: sheet.properties.sheetId,
                    startRowIndex: startRow,
                    endRowIndex: endRow,
                    startColumnIndex: startCol,
                    endColumnIndex: endCol,
                  },
                  cell: {
                    userEnteredFormat: format,
                  },
                  fields: Object.keys(format)
                    .map((key) => `userEnteredFormat.${key}`)
                    .join(","),
                },
              },
            ],
          },
        });

        return {
          content: [
            {
              type: "text",
              text: `Successfully formatted range ${sheet_name}!${range}`,
            },
          ],
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error: any) {
    return {
      content: [
        {
          type: "text",
          text: `Error: ${error.message}`,
        },
      ],
      isError: true,
    };
  }
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Google Sheets MCP Server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error in main():", error);
  process.exit(1);
});
