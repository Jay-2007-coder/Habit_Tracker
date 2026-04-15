# HabitFlow — Full-Stack Deployment Guide

Since this is a MERN stack (MongoDB, Express, React, Node), the easiest and most recommended way to deploy it for free is by splitting the hosting:
1. **Database:** MongoDB Atlas
2. **Backend API:** Render (or Railway)
3. **Frontend UI:** Vercel (or Netlify)

I have already updated your codebase so that it can dynamically handle the cloud URLs once deployed! Follow the steps below carefully.

---

## Step 1: Deploy Database (MongoDB Atlas)
Your local database (`mongodb://127.0.0.1:27017`) cannot be reached by the internet. You MUST use MongoDB Atlas.

1. Go to [MongoDB Atlas](https://cloud.mongodb.com/) and create a free account.
2. Build a new cluster clicking **"M0 Free Tier"**.
3. Under **Database Access** (left sidebar), create a new user and password. **Save the password!**
4. Under **Network Access** (left sidebar), click "Add IP Address" and select **Allow Access From Anywhere (0.0.0.0/0)** so your backend can connect to it.
5. Go back to your Cluster and click **Connect -> Connect your application**.
6. Copy the connection string. It will look like this:
   `mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`
7. Change `<password>` to your actual password and add `habitflow` before the `?`.
   > **Result:** `mongodb+srv://siddhesh:MySecret123@cluster0.xxxxx.mongodb.net/habitflow?retryWrites=true&w=majority`

---

## Step 2: Push Your Code to GitHub
Both Render and Vercel deploy automatically from GitHub.

1. Open a terminal in your `Habit Tracker` project folder.
2. If you haven't initialized git yet, run:
   ```bash
   git init
   git add .
   git commit -m "Ready for production"
   ```
3. Go to [GitHub](https://github.com/) and create a new repository called `habitflow`.
4. Run the commands GitHub provides to push your code:
   ```bash
   git remote add origin https://github.com/<your-username>/habitflow.git
   git branch -M main
   git push -u origin main
   ```

---

## Step 3: Deploy Backend (Render)

1. Go to [Render](https://render.com/) and sign in with GitHub.
2. Click **New +** and select **Web Service**.
3. Connect your `habitflow` GitHub repository.
4. **Important Configuration:**
   - **Name:** `habitflow-backend`
   - **Root Directory:** `server` *(Very important! It MUST be set to server)*
   - **Environment:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
5. Scroll down to **Environment Variables** and add:
   - `PORT` = `5000`
   - `MONGO_URI` = `(Your MongoDB Atlas connection string from Step 1)`
   - `JWT_SECRET` = `habitflow_super_secret_jwt_key_2026`
   - `CLIENT_URL` = `https://habitflow-frontend.vercel.app` *(You will update this later once Vercel gives you your real URL)*
   - `NODE_ENV` = `production`
6. Click **Create Web Service**. Wait 2-3 minutes for the build to finish.
7. Once deployed, copy the Render URL (e.g., `https://habitflow-backend.onrender.com`).

---

## Step 4: Deploy Frontend (Vercel)

1. Go to [Vercel](https://vercel.com/) and log in with GitHub.
2. Click **Add New -> Project**.
3. Import your `habitflow` GitHub repository.
4. **Important Configuration:**
   - **Framework Preset:** Vite
   - **Root Directory:** `client` *(You must click Edit and type `client`)*
5. Open the **Environment Variables** section and add:
   - Name: `VITE_API_URL`
   - Value: `(Your Render URL from Step 3)` + `/api` *(e.g., `https://habitflow-backend.onrender.com/api`)*
6. Click **Deploy**.

---

## Step 5: Final Linkup
After Vercel finishes deploying, take the final URL it gives you (e.g., `https://habitflow-sigma.vercel.app`) and go back to your **Render dashboard**.
Update the `CLIENT_URL` environment variable over there so that your backend explicitly allows traffic from your brand new frontend!

## You're Done! 🎉
Your Habit Tracker is fully live on the internet!
