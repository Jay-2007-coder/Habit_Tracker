# HabitFlow MERN — MongoDB Atlas Setup

## Step 1: Create Free Atlas Account
1. Go to https://cloud.mongodb.com
2. Sign up for free
3. Create a new project → "HabitFlow"

## Step 2: Create a Cluster
1. Click "Build a Database" → Choose **M0 Free Tier**
2. Select a cloud provider (any) and region closest to you
3. Name your cluster (e.g., `Cluster0`)
4. Click **Create**

## Step 3: Set up Database Access
1. Go to **Database Access** (left sidebar)
2. Click **Add New Database User**
3. Username: `habitflow`
4. Password: (generate a secure password — save it!)
5. Role: **Read and write to any database**
6. Click **Add User**

## Step 4: Set up Network Access
1. Go to **Network Access** (left sidebar)
2. Click **Add IP Address**
3. Click **Allow Access From Anywhere** (0.0.0.0/0) for development
4. Click **Confirm**

## Step 5: Get Connection String
1. Go to **Database** → Click **Connect**
2. Choose **Connect your application**
3. Driver: Node.js | Version: 5.x or later
4. Copy the connection string, looks like:
   `mongodb+srv://habitflow:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`
5. Replace `<password>` with your actual password
6. Add `/habitflow` before the `?`:
   `mongodb+srv://habitflow:<password>@cluster0.xxxxx.mongodb.net/habitflow?retryWrites=true`

## Step 6: Update .env
Open `server/.env` and replace MONGO_URI:
```
MONGO_URI=mongodb+srv://habitflow:YOURPASSWORD@cluster0.xxxxx.mongodb.net/habitflow?retryWrites=true&w=majority
```

## Step 7: Run the App
Open TWO terminal windows:

**Terminal 1 (Backend):**
```bash
cd server
npm run dev
```
Expected: `✅ MongoDB Connected` + `🚀 Server running on http://localhost:5000`

**Terminal 2 (Frontend):**
```bash
cd client
npm run dev
```
Expected: `Local: http://localhost:5173`

Open http://localhost:5173 in your browser!
