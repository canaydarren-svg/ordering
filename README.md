# 🔥 Mang Inasar – Online Food Ordering System
### NO PHP VERSION — Runs directly in your browser!

---

## ✅ No Installation Needed!

This version uses **localStorage** (browser storage) instead of PHP and MySQL.
You don't need XAMPP, a web server, or any installation at all.

---

## 🚀 How to Run (3 Steps)

### Step 1 – Unzip
Unzip the `mang-inasar-nophp.zip` file anywhere on your computer.
Example: `Desktop/mang-inasar/`

### Step 2 – Open the website
Double-click `index.html`
→ It will open in your browser automatically ✅

### Step 3 – Open the Admin Panel
Double-click `admin/index.html`
→ Login with: **admin** / **admin123** ✅

**That's it! No setup required.**

---

## 📁 Project Structure

```
mang-inasar/
├── index.html          ← Customer ordering website (open this!)
├── README.md           ← This file
│
├── admin/
│   └── index.html      ← Admin panel (open this for management!)
│
├── css/
│   ├── style.css       ← Customer site styles
│   └── admin.css       ← Admin panel styles
│
├── js/
│   ├── db.js           ← Browser database engine (localStorage)
│   ├── app.js          ← Customer site JavaScript
│   └── admin.js        ← Admin panel JavaScript
│
└── images/
    ├── logo/           ← 📌 Put your logo here: logo.png
    └── food/           ← Food images (optional, managed via Admin)
        └── placeholder.svg
```

---

## 🖼️ Adding Your Logo

1. Put your logo file in `images/logo/`
2. Name it exactly `logo.png`
3. Refresh the page — your logo appears automatically!

**Recommended**: PNG with transparent background, at least 200×200px.

---

## 🍽️ Adding Food Photos (2 Ways)

### Way 1 — Via Admin Panel (Recommended)
1. Open `admin/index.html`
2. Go to **Menu Items**
3. Click **Edit** on any item
4. Upload a photo using the file picker
5. Click **Save Item**

The image is stored directly in the browser — no folder needed!

### Way 2 — Direct folder
Put JPG/PNG files in `images/food/` and reference the filename when adding items.

---

## 👨‍💼 Admin Panel Features

| Feature | What you can do |
|---------|----------------|
| **Dashboard** | See today's orders, revenue, pending count |
| **Orders** | View all orders, update status (Pending → Confirmed → Preparing → Out for Delivery → Delivered) |
| **Menu Items** | Add, edit, delete, hide, or feature menu items with photos |
| **Customers** | View all customers and their order totals |

---

## 🛒 Customer Features

| Feature | Description |
|---------|-------------|
| **Browse Menu** | Filter by category with smooth animations |
| **Featured Items** | Popular highlighted dishes |
| **Cart** | Slide-out cart with quantity controls |
| **Checkout** | Name, phone, address, notes, payment method |
| **Order Tracking** | Track status using your order number |

---

## 💾 About Browser Storage

All data (menu items, orders, customers) is stored in your browser's **localStorage**.

- ✅ Data persists even if you close the browser
- ✅ No internet connection required
- ⚠️ Data is per-browser (Chrome data won't show in Firefox)
- ⚠️ Clearing browser data/cache will reset everything
- ⚠️ Not shared between computers

**To share data between computers**, consider upgrading to the PHP+MySQL version.

---

## 🔑 Default Admin Login

| Field | Value |
|-------|-------|
| Username | `admin` |
| Password | `admin123` |

To change the password: Open browser DevTools → Console → type:
```javascript
const users = JSON.parse(localStorage.getItem('mi_users'));
users[0].password = 'yournewpassword';
localStorage.setItem('mi_users', JSON.stringify(users));
```

---

## 🎨 Customization

| What | Where |
|------|-------|
| Colors & fonts | `css/style.css` — edit `:root` CSS variables |
| Restaurant name | Edit the text in `index.html` and `admin/index.html` |
| Delivery fee | Edit `db.js` line: `const delivery = 50;` |
| Default menu items | Edit the `seed()` function in `db.js` |
| Contact info | Edit the footer section in `index.html` |

---

## ❓ Common Questions

**Q: Data disappeared!**
A: You may have cleared browser data. The data lives in localStorage.

**Q: Can multiple people use it at the same time?**
A: Not with this version. Each browser has its own data. Use the PHP version for multi-user/multi-device.

**Q: Can I put this on a website?**
A: Yes! Upload all files to any web hosting (GitHub Pages, Netlify, etc.) — it works without PHP!

**Q: Images aren't showing in Admin after I add them**
A: The image is stored as base64 in localStorage. It will display correctly on the customer page.

---

## 🌐 Free Hosting Options (No PHP needed!)

Since this is pure HTML/CSS/JS, you can host it FREE on:
- **GitHub Pages** — github.com → Settings → Pages
- **Netlify** — netlify.com (drag & drop your folder!)
- **Vercel** — vercel.com
- **Cloudflare Pages** — pages.cloudflare.com

---

*Built with ❤️ for Filipino food lovers | Mang Inasar Online Food Ordering System*
