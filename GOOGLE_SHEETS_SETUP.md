# Quick Google Sheets Connection Guide

## Step 1: Create Google Cloud Service Account (5 minutes)

### A. Create/Select Project
1. Go to: https://console.cloud.google.com
2. Click the project dropdown (top left)
3. Click "New Project"
4. Name: "Detroit Axle Break System"
5. Click "Create"

### B. Enable Google Sheets API
1. In the search bar, type "Google Sheets API"
2. Click on "Google Sheets API"
3. Click "Enable"

### C. Create Service Account
1. Go to: https://console.cloud.google.com/iam-admin/serviceaccounts
2. Click "Create Service Account"
3. Name: `break-system-service`
4. Description: "Service account for break queue system"
5. Click "Create and Continue"
6. Skip "Grant this service account access" (click Continue)
7. Skip "Grant users access" (click Done)

### D. Generate JSON Key
1. Click on the service account email you just created
2. Go to "Keys" tab
3. Click "Add Key" → "Create New Key"
4. Select "JSON"
5. Click "Create"
6. **Save the downloaded JSON file** - you'll need it soon!

---

## Step 2: Prepare Your Google Spreadsheet

1. Go to: https://sheets.google.com
2. Create a new spreadsheet
3. Name it: "Detroit Axle Break System"
4. Copy the Spreadsheet ID from the URL:
   ```
   https://docs.google.com/spreadsheets/d/[COPY-THIS-LONG-STRING]/edit
   ```
5. Click "Share" (top right)
6. Paste the service account email (from the JSON file, it looks like: `xxxxx@xxxxx.iam.gserviceaccount.com`)
7. Change permission to "Editor"
8. **Uncheck** "Notify people"
9. Click "Share"

---

## Step 3: Create `.env.local` File

1. Open the JSON file you downloaded
2. Find these values:
   - `client_email` 
   - `private_key`

3. In your project folder, create a file named `.env.local` with this content:

```env
GOOGLE_SHEETS_CLIENT_EMAIL=paste-client-email-here
GOOGLE_SHEETS_PRIVATE_KEY="paste-private-key-here-with-quotes"
GOOGLE_SPREADSHEET_ID=paste-spreadsheet-id-here
SESSION_SECRET=change-this-to-random-string
```

### Example:
```env
GOOGLE_SHEETS_CLIENT_EMAIL=break-system@detroit-axle-12345.iam.gserviceaccount.com
GOOGLE_SHEETS_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBg...(long key)...xyz\n-----END PRIVATE KEY-----\n"
GOOGLE_SPREADSHEET_ID=1aBcDeFgHiJkLmNoPqRsTuVwXyZ0123456789
SESSION_SECRET=my-super-secret-key-12345
```

**IMPORTANT:** 
- Keep the quotes around the private key
- Keep the `\n` characters - **DO NOT** replace them with actual line breaks
- The private key is ONE line even though it contains `\n`

---

## Step 4: Restart the Server

1. Stop the dev server (Ctrl+C in terminal)
2. Run: `npm run dev`
3. Open: http://localhost:3000

---

## Step 5: Create Admin Account

The app will auto-create the sheets. You just need to add the first admin user:

1. Open your Google Spreadsheet
2. Find the "Users" sheet (auto-created by the app)
3. In Row 2, add:

| Username | Full Name  | Role  | Password Hash                                                      | Created At            |
|----------|-----------|-------|--------------------------------------------------------------------|-----------------------|
| admin    | Admin User | admin | 240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9 | 2026-01-24T18:37:00Z |

**That hash is for password: `admin123`**

For a different password:
1. Go to: https://emn178.github.io/online-tools/sha256.html
2. Enter your password
3. Copy the hash
4. Paste in "Password Hash" column

---

## Step 6: Login!

1. Go to http://localhost:3000
2. Username: `admin`
3. Password: `admin123` (or your custom password)
4. Click "Sign In"

✅ **You're connected!**

---

## Troubleshooting

**"Failed to initialize sheets"**
- Check service account has Editor access to the spreadsheet
- Verify spreadsheet ID in `.env.local` is correct
- Make sure private key has `\n` characters (not actual newlines)

**"Invalid username or password"**
- Make sure you added the admin user to Google Sheets
- Verify password hash matches (regenerate if needed)

**Server won't start**
- Check `.env.local` exists in project root
- Verify no syntax errors in `.env.local`
- Make sure private key is quoted
