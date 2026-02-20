# Detroit Axle Break Queue System

A production-ready, enterprise-grade employee break queue management system with real-time updates, Google Sheets backend, and professional UI/UX.

## Features

### Admin Dashboard
- ✅ Employee management (add, delete, view)
- ✅ Auto-generate usernames
- ✅ Real-time employee status tracking
- 🚧 Break queue management (coming soon)
- 🚧 Drag & drop queue reordering (coming soon)
- 🚧 Daily reset functionality (coming soon)

### Employee Dashboard
- ✅ Request regular breaks (15 min)
- ✅ Request quick breaks (2, 5, 10 min)
- ✅ View remaining break time
- ✅ Custom dashboard background (URL-based)
- ✅ Real-time status updates
- 🚧 Queue position display (coming soon)
- 🚧 Sound notifications (coming soon)

## Setup Instructions

### Prerequisites
- Node.js 18+ installed
- Google Cloud account
- Google Sheets API credentials

### Step 1: Google Sheets Setup

1. **Create a new Google Sheet**
   - Go to [Google Sheets](https://sheets.google.com)
   - Create a new blank spreadsheet
   - Copy the Spreadsheet ID from the URL (the long string between `/d/` and `/edit`)

2. **Enable Google Sheets API**
   - Go to [Google Cloud Console](https://console.cloud.google.com)
   - Create a new project or select existing
   - Enable the "Google Sheets API"
   - Go to "Credentials" → "Create Credentials" → "Service Account"
   - Fill in the details and create
   - Click on the service account → "Keys" → "Add Key" → "Create new key" → JSON
   - Download the JSON file

3. **Share your Google Sheet**
   - Open your Google Sheet
   - Click "Share"
   - Add the service account email (from the JSON file: `client_email`)
   - Give it "Editor" permission

### Step 2: Environment Setup

1. **Copy environment variables**
   ```bash
   copy .env.example .env.local
   ```

2. **Fill in `.env.local`** with your credentials:
   - `GOOGLE_SHEETS_CLIENT_EMAIL`: From your JSON file
   - `GOOGLE_SHEETS_PRIVATE_KEY`: From your JSON file (keep the quotes and line breaks)
   - `GOOGLE_SPREADSHEET_ID`: Your spreadsheet ID from Step 1
   - `SESSION_SECRET`: Any random string (for production security)

### Step 3: Install & Run

1. **Install dependencies** (already done if you have node_modules)
   ```bash
   npm install
   ```

2. **Initialize Google Sheets structure**
   - The app will automatically create the necessary sheets when you first use it

3. **Run the development server**
   ```bash
   npm run dev
   ```

4. **Open the app**
   - Navigate to [http://localhost:3000](http://localhost:3000)

### Step 4: Create Admin Account

You need to manually create the first admin account in Google Sheets:

1. Open your Google Sheet
2. The app will create a "Users" sheet automatically when you first try to log in
3. Add a row with these values:
   - Username: `admin`
   - Full Name: `Admin User`
   - Role: `admin`
   - Password Hash: Use this tool to generate: https://emn178.github.io/online-tools/sha256.html
     - Enter your desired password
     - Copy the hash
   - Created At: Current date (e.g., `2026-01-24T01:00:00.000Z`)

Example row:
```
admin | Admin User | admin | [your-password-hash] | 2026-01-24T01:00:00.000Z
```

## Usage

### Admin Workflow
1. Login with admin credentials
2. Add employees from the dashboard
3. View employee status and break time
4. (Coming soon) Manage break queue, approve/reject requests

### Employee Workflow
1. Login with credentials provided by admin
2. View remaining break time
3. Request regular or quick breaks
4. Customize dashboard background
5. (Coming soon) See queue position, receive notifications

## Tech Stack

- **Frontend**: Next.js 15, React 18, TypeScript
- **Styling**: Tailwind CSS (custom professional design system)
- **State Management**: Zustand
- **Database**: Google Sheets
- **Authentication**: Session-based with SHA-256 password hashing
- **Deployment**: Vercel-ready

## Project Structure

```
├── app/
│   ├── admin/dashboard/     # Admin dashboard
│   ├── employee/dashboard/  # Employee dashboard
│   ├── login/               # Login page
│   └── api/                 # API routes
│       ├── auth/            # Authentication
│       ├── employees/       # Employee management
│       └── breaks/          # Break request handling
├── lib/
│   ├── sheets/              # Google Sheets client
│   └── auth/                # Auth utilities
├── store/                   # Zustand stores
└── public/sounds/           # Notification sounds (planned)
```

## Deployment to Vercel

1. Push code to GitHub
2. Connect repository to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy

## Roadmap

### Phase 2 (Next Sprint)
- [ ] Break queue management for admin
- [ ] Approve/reject break requests
- [ ] Drag & drop queue reordering
- [ ] 30-minute cooldown logic
- [ ] Queue position display for employees

### Phase 3
- [ ] Chat system (admin ↔ employees)
- [ ] Sound notifications
- [ ] Daily reset with password confirmation
- [ ] Reporting system (daily, weekly, monthly, yearly)
- [ ] Export reports to Google Sheets

### Phase 4
- [ ] Timeout employees functionality
- [ ] Quick breaks separate queue
- [ ] Advanced analytics
- [ ] Mobile responsiveness improvements

## License

Proprietary - Detroit Axle Internal Use Only

---

**Built with ❤️ for Detroit Axle**
