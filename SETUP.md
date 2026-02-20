# Detroit Axle Break Queue System - Setup Guide

## Quick Start (5 Minutes)

### 1. Google Sheets Setup

**Create Service Account:**
1. Go to https://console.cloud.google.com
2. Create project: "Detroit Axle Break System"
3. Enable API: Search "Google Sheets API" → Enable
4. Create Credentials:
   - Click "Create Credentials" → "Service Account"
   - Name: "break-system-service"
   - Click "Create and Continue"
   - Skip optional steps → Done
5. Get JSON Key:
   - Click on service account email
   - Go to "Keys" tab
   - "Add Key" → "Create New Key" → JSON
   - Save the file

**Create Google Sheet:**
1. Create new spreadsheet: https://sheets.google.com
2. Name it: "Detroit Axle Break System"
3. Copy Spreadsheet ID from URL:
   ```
   https://docs.google.com/spreadsheets/d/[THIS-IS-THE-ID]/edit
   ```
4. Share with service account:
   - Click "Share" button
   - Paste service account email from JSON file (`client_email`)
   - Give "Editor" permission
   - Send

### 2. Environment Configuration

Open the JSON file you downloaded and create `.env.local`:

```env
GOOGLE_SHEETS_CLIENT_EMAIL=your-service-account@project.iam.gserviceaccount.com
GOOGLE_SHEETS_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYour key here...\n-----END PRIVATE KEY-----\n"
GOOGLE_SPREADSHEET_ID=your-spreadsheet-id-from-url
SESSION_SECRET=random-string-change-in-production
```

**Important:** Keep the quotes and `\n` characters in the private key!

### 3. Create Admin Account

After starting the app, it will create sheets automatically. Then:

1. Open your Google Sheet
2. Go to "Users" sheet
3. Add admin row:

| Username | Full Name  | Role  | Password Hash | Created At |
|----------|-----------|-------|---------------|------------|
| admin    | Admin User | admin | [hash-below]  | 2026-01-24 |

**Generate Password Hash:**
- Visit: https://emn178.github.io/online-tools/sha256.html
- Enter your password (e.g., "admin123")
- Copy the hash
- Paste in Password Hash column

Example hash for "admin123":
```
240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9
```

### 4. Run the Application

```bash
# Install dependencies (if not done)
npm install

# Start development server
npm run dev
```

Open http://localhost:3000

## First Login

1. Username: `admin`
2. Password: (whatever you hashed in step 3)
3. Click "Sign In"

You'll be taken to the admin dashboard where you can:
- Add employees
- View employee status
- Manage break time

## Adding Your First Employee

1. Click "+ Add Employee"
2. Enter full name: "John Doe"
3. Enter password: "password123"
4. Click "Add Employee"

The system will auto-generate a username (e.g., "jdoe" or "jdoe1")

## Employee Login

Employees can now login with:
- Username: (shown in admin dashboard, e.g., "jdoe")
- Password: (what admin set)

## Troubleshooting

### "Failed to initialize sheets"
- Check if service account has Editor permission on the sheet
- Verify `GOOGLE_SPREADSHEET_ID` is correct
- Ensure private key has `\n` characters preserved

### "Invalid username or password"
- For first admin login, make sure you created the user in Google Sheets
- Verify password hash is correct (use SHA-256 tool)
- Check no extra spaces in Google Sheets cells

### "Employee added but doesn't show up"
- Click browser refresh
- Check Google Sheets "Employees" tab to verify data is there
- Try fetching employees again

## Next Steps

Once the basic system is working:
1. Add all your employees
2. Test break requests from employee dashboard
3. Test customizing backgrounds (use Imgur for image URLs)
4. Monitor Google Sheets to see data updates

## Production Deployment

When ready for Vercel:
1. Push to GitHub
2. Import to Vercel
3. Add all environment variables
4. Deploy

The same Google Sheet will work for production!

---

Need help? Check the full README.md for more details.
