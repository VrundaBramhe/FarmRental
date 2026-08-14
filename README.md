# FarmRentals 🚜

A full-stack web application that connects farmers with local machinery owners to streamline agricultural equipment rentals.

🔗 **Live Demo:** [View Live Demo]([https://farmrental.onrender.com/](https://farmrental.onrender.com))

---

## 🛠 Tech Stack

**Frontend:** HTML5, CSS3, JavaScript (Vanilla ES6+)  
**Backend:** Node.js, Express.js  
**Database:** MongoDB Atlas (via Mongoose)  
**Cloud & DevOps:** Render (Deployment), Cloudinary (Asset Storage)  
**Security:** JWT (JSON Web Tokens), Bcrypt (Password Hashing), Helmet, Rate Limiting

---

## 🌟 Key Engineering Highlights

- **Full-Stack Deployment:** Managed complete lifecycle from local development to production on Render  
- **Cloud-Native Architecture:** Integrated external database hosting and CDN-based image handling  
- **Secure Authentication:** Implemented strong user identity verification and session management  
- **NoSQL Data Modeling:** Designed Mongoose schemas for users, equipment inventory, and rental workflows  

---

## 💻 Local Installation

### Prerequisites
- Node.js v18+
- A MongoDB Atlas cluster (free tier works)
- Cloudinary account (free tier works)

### Clone the repository
```bash
git clone https://github.com/VrundaBramhe/FarmRental.git
cd FarmRentals
```

### Install dependencies
```bash
npm install
```

### Configure environment variables
```bash
cp .env.example .env
```

Edit `.env` and fill in your values:
- `MONGODB_URI` — your MongoDB Atlas connection string
- `JWT_SECRET` — any strong random string (e.g., `openssl rand -hex 32`)
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — from your Cloudinary dashboard

### Start the server
```bash
npm start
```

Visit `http://localhost:3000` in your browser.

---

## 📁 Project Structure

```
FarmRentals/
├── config/
│   └── db.js              # MongoDB connection
├── middleware/
│   └── auth.js            # JWT authentication middleware
├── models/
│   ├── User.js            # User schema
│   ├── Equipment.js       # Equipment schema
│   └── Rental.js          # Rental schema
├── public/
│   ├── css/               # Stylesheets
│   ├── js/                # Frontend JavaScript
│   └── *.html             # HTML pages
├── server.js              # Express server & API routes
├── package.json
├── .env.example
└── .gitignore
```

---

## 🔑 Environment Variables

| Variable | Description |
|---|---|
| `PORT` | Server port (default: 3000) |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Secret key for JWT signing |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |

---

## 🚀 Deployment (Render)

1. Push your code to GitHub
2. Create a new **Web Service** on Render
3. Set **Build Command**: `npm install`
4. Set **Start Command**: `npm start`
5. Add all environment variables from `.env.example` in the Render dashboard
6. Deploy!
