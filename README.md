# Formix - Airtable Dynamic Form Builder

A full-stack MERN application that connects with Airtable to create dynamic forms with conditional logic.

## Live Demo

- **Frontend**: [https://formix-client.vercel.app](https://formix-client.vercel.app)
- **Backend**: [https://formix-api.onrender.com](https://formix-api.onrender.com)

## About This Project

Formix lets you build custom forms using your Airtable data. You log in with your Airtable account, pick a base and table, then choose which fields to turn into form questions. You can add rules to show or hide questions based on previous answers. When someone fills out your form, their response gets saved to both your Airtable table and our database. The app has a clean dark/light theme and works on all devices.

## Features

- Airtable OAuth authentication
- Dynamic form builder from Airtable table fields
- Conditional logic for showing/hiding questions
- Form responses saved to both Airtable and MongoDB
- Webhook sync to keep database updated with Airtable changes
- Response listing and management

## Tech Stack

- **Frontend**: React, Vite, React Router
- **Backend**: Node.js, Express
- **Database**: MongoDB
- **Integration**: Airtable REST API, OAuth 2.0, Webhooks

## Project Structure

```
formix/
├── client/                 # React frontend (Vercel)
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── pages/          # Page components
│   │   ├── api.js          # Axios configuration
│   │   ├── AuthContext.jsx # Auth state management
│   │   ├── ThemeContext.jsx # Dark/Light theme toggle
│   │   └── formUtils.js    # Conditional logic functions
│   └── ...
├── server/                 # Express backend (Render)
│   ├── src/
│   │   ├── config/         # Database and env config
│   │   ├── middleware/     # Auth middleware
│   │   ├── models/         # MongoDB schemas
│   │   ├── routes/         # API routes
│   │   ├── services/       # Airtable API & form logic
│   │   └── index.js        # Entry point
│   └── ...
└── README.md
```

## Setup Instructions

### Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)
- Airtable account with OAuth app

### Airtable OAuth Setup

1. Go to https://airtable.com/create/oauth
2. Create a new OAuth integration
3. Set the redirect URI to `http://localhost:5000/api/auth/airtable/callback`
4. Required scopes:
   - `data.records:read`
   - `data.records:write`
   - `schema.bases:read`
   - `webhook:manage`
5. Copy the Client ID and Client Secret

### Backend Setup

```bash
cd server
cp .env.example .env
# Edit .env with your values
npm install
npm run dev
```

### Frontend Setup

```bash
cd client
cp .env.example .env
# Edit .env if needed
npm install
npm run dev
```

The app runs at:
- Frontend: http://localhost:5173
- Backend: http://localhost:5000

## Environment Variables

### Server (.env)

| Variable | Description |
|----------|-------------|
| PORT | Server port (default: 5000) |
| MONGO_URI | MongoDB connection string |
| JWT_SECRET | Secret for JWT signing |
| AIRTABLE_CLIENT_ID | Airtable OAuth client ID |
| AIRTABLE_CLIENT_SECRET | Airtable OAuth client secret |
| AIRTABLE_REDIRECT_URI | OAuth callback URL |
| CLIENT_URL | Frontend URL for CORS |
| WEBHOOK_SECRET | Optional webhook verification |

### Client (.env)

| Variable | Description |
|----------|-------------|
| VITE_API_URL | Backend API URL |

## Data Models

### User

Stores Airtable-authenticated users with OAuth tokens.

```javascript
{
  airtableId: String,      // Airtable user ID
  email: String,
  accessToken: String,     // OAuth access token
  refreshToken: String,    // For token refresh
  tokenExpiry: Date,
  scopes: [String],
  loginAt: Date
}
```

### Form

Stores form definitions created by users.

```javascript
{
  owner: ObjectId,              // User reference
  title: String,
  airtableBaseId: String,
  airtableTableId: String,
  airtableTableName: String,
  questions: [{
    questionKey: String,        // Internal identifier
    airtableFieldId: String,
    airtableFieldName: String,
    label: String,              // Display label
    type: String,               // Field type
    options: [String],          // For select fields
    required: Boolean,
    conditionalRules: {
      logic: 'AND' | 'OR',
      conditions: [{
        questionKey: String,
        operator: 'equals' | 'notEquals' | 'contains',
        value: any
      }]
    }
  }],
  webhookId: String,            // Airtable webhook ID
  published: Boolean
}
```

### Response

Stores form submissions.

```javascript
{
  form: ObjectId,               // Form reference
  airtableRecordId: String,     // Created Airtable record
  answers: Object,              // Raw answers JSON
  status: String,               // submitted, synced, updated, deletedInAirtable
  submittedAt: Date,
  syncedAt: Date
}
```

## Conditional Logic

Questions can have visibility rules based on other answers.

### How it works

Each question can define `conditionalRules`:

```javascript
{
  logic: 'AND',  // or 'OR'
  conditions: [
    {
      questionKey: 'role',
      operator: 'equals',
      value: 'Engineer'
    }
  ]
}
```

The `shouldShowQuestion` function evaluates these rules:

```javascript
function shouldShowQuestion(rules, answersSoFar) {
  // Returns true if question should be visible
  // Returns true if no rules defined
  // Evaluates conditions and combines with AND/OR logic
}
```

### Operators

| Operator | Description |
|----------|-------------|
| equals | Exact match (or includes for arrays) |
| notEquals | Not equal (or not includes for arrays) |
| contains | Substring match (case-insensitive) |

## Supported Field Types

Only these Airtable field types are supported:

- `singleLineText` - Short text input
- `multilineText` - Textarea
- `singleSelect` - Dropdown
- `multipleSelects` - Checkboxes
- `multipleAttachments` - URL input for files

Other field types are automatically filtered out.

## Webhook Configuration

For real-time sync from Airtable:

1. Deploy backend with public URL
2. Enable webhook on a form (Responses page > "Enable Sync")
3. Airtable will call your webhook when records change
4. The backend processes payloads to:
   - Update local records when Airtable records change
   - Mark records as `deletedInAirtable` when deleted

For local development, use ngrok or similar to expose your backend.

## API Endpoints

### Auth

- `GET /api/auth/airtable` - Get OAuth URL
- `GET /api/auth/airtable/callback` - OAuth callback
- `GET /api/auth/me` - Get current user

### Airtable

- `GET /api/airtable/bases` - List user's bases
- `GET /api/airtable/bases/:baseId/tables` - List tables
- `GET /api/airtable/bases/:baseId/tables/:tableId/fields` - Get fields

### Forms

- `GET /api/forms` - List user's forms
- `POST /api/forms` - Create form
- `GET /api/forms/:id` - Get form (public)
- `PUT /api/forms/:id` - Update form
- `DELETE /api/forms/:id` - Delete form
- `POST /api/forms/:id/submit` - Submit response
- `GET /api/forms/:id/responses` - List responses
- `POST /api/forms/:id/webhook` - Enable webhook

### Webhooks

- `POST /api/webhooks/airtable` - Airtable webhook endpoint

## Deployment

### Backend Deployment on Render

1. **Create a Render Account**
   - Go to [render.com](https://render.com) and sign up

2. **Create a New Web Service**
   - Click "New" → "Web Service"
   - Connect your GitHub repository
   - Select the repo containing this project

3. **Configure the Service**
   - **Name**: `formix-api`
   - **Root Directory**: `server`
   - **Runtime**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`

4. **Add Environment Variables**
   Click "Environment" and add these variables:
   
   | Key | Value |
   |-----|-------|
   | `NODE_ENV` | `production` |
   | `PORT` | `10000` |
   | `MONGO_URI` | Your MongoDB Atlas connection string |
   | `JWT_SECRET` | A random secure string |
   | `AIRTABLE_CLIENT_ID` | Your Airtable OAuth client ID |
   | `AIRTABLE_CLIENT_SECRET` | Your Airtable OAuth client secret |
   | `AIRTABLE_REDIRECT_URI` | `https://formix-api.onrender.com/api/auth/airtable/callback` |
   | `AIRTABLE_PAT` | Your Airtable Personal Access Token |
   | `CLIENT_URL` | `https://formix-client.vercel.app` |
   | `WEBHOOK_SECRET` | A random secure string |

5. **Deploy**
   - Click "Create Web Service"
   - Wait for deployment (first deploy takes ~5 minutes)
   - Note your service URL (e.g., `https://formix-api.onrender.com`)

### Frontend Deployment on Vercel

1. **Create a Vercel Account**
   - Go to [vercel.com](https://vercel.com) and sign up with GitHub

2. **Import Project**
   - Click "Add New" → "Project"
   - Import your GitHub repository

3. **Configure the Project**
   - **Framework Preset**: Vite
   - **Root Directory**: `client`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`

4. **Add Environment Variables**
   
   | Key | Value |
   |-----|-------|
   | `VITE_API_URL` | `https://formix-api.onrender.com` |

5. **Deploy**
   - Click "Deploy"
   - Note your deployment URL (e.g., `https://formix-client.vercel.app`)

### Update Airtable OAuth Configuration

After deploying, update your Airtable OAuth app:

1. Go to [airtable.com/create/oauth](https://airtable.com/create/oauth)
2. Edit your OAuth integration
3. Add the production redirect URI:
   ```
   https://formix-api.onrender.com/api/auth/airtable/callback
   ```
4. Save changes

### Post-Deployment Checklist

- [x] Backend health check: Visit `https://formix-api.onrender.com/health`
- [x] Frontend loads correctly
- [x] Airtable OAuth login works
- [x] Can create and submit forms
- [x] Responses are saved to Airtable

### Troubleshooting

**Backend not responding?**
- Render free tier spins down after 15 minutes of inactivity
- First request may take 30-60 seconds to wake up

**OAuth not working?**
- Verify redirect URI matches exactly in Airtable OAuth settings
- Check that CLIENT_URL is set correctly

**CORS errors?**
- Ensure CLIENT_URL environment variable matches your Vercel URL exactly

## Running Locally

Development:

```bash
# Terminal 1 - Backend
cd server && npm run dev

# Terminal 2 - Frontend
cd client && npm run dev
```

The app runs at:
- Frontend: http://localhost:5173
- Backend: http://localhost:5001

## License

MIT
