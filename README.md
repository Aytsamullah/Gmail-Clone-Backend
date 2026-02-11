# Gmail Clone - Backend

Real Gmail email client backend using Node.js, Express, and Gmail API.

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables

Edit the `.env` file and replace the following:

```env
GOOGLE_CLIENT_ID=your-actual-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-actual-client-secret
```

**Where to get these:**
- Go to [Google Cloud Console](https://console.cloud.google.com/)
- Navigate to "APIs & Services" → "Credentials"
- Find your OAuth 2.0 Client ID
- Copy the Client ID and Client Secret

### 3. Start MongoDB

Make sure MongoDB is running on your system:

```bash
# Ubuntu/Debian
sudo systemctl start mongod

# Or using Docker
docker run -d -p 27017:27017 --name mongodb mongo
```

### 4. Run the Server

**Development mode (with auto-reload):**
```bash
npm run dev
```

**Production mode:**
```bash
npm start
```

The server will start on **http://localhost:5000**

### 5. Test the API

```bash
curl http://localhost:5000/health
```

Expected response:
```json
{"status":"OK","message":"Gmail Clone API is running"}
```

## 📁 Project Structure

```
backend/
├── config/
│   ├── config.js       # Environment configuration
│   └── database.js     # MongoDB connection
├── models/
│   └── User.js         # User schema with OAuth tokens
├── routes/             # API routes (coming next)
├── controllers/        # Route handlers (coming next)
├── middleware/         # Auth middleware (coming next)
├── utils/              # Helper functions (coming next)
├── server.js           # Main Express app
├── package.json
└── .env                # Environment variables
```

## 🔧 Dependencies

- **express** - Web framework
- **googleapis** - Gmail API client
- **mongoose** - MongoDB ODM
- **jsonwebtoken** - JWT authentication
- **cors** - Cross-origin resource sharing
- **dotenv** - Environment variables
- **cookie-parser** - Parse cookies
- **nodemailer** - Email sending (with Gmail OAuth)

## 📝 Next Steps

1. ✅ Backend project initialized
2. ⏳ Implement OAuth authentication routes
3. ⏳ Add Gmail API integration
4. ⏳ Create email fetch/send endpoints
5. ⏳ Build React frontend

## 🔐 Security Notes

- Never commit `.env` file to version control
- Use strong JWT secrets in production
- OAuth tokens are stored in MongoDB (encrypt in production)
- CORS is configured for frontend origin only
# Gmail-Clone-Backend
