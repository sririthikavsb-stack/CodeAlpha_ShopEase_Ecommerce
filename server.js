const express = require("express");
const session = require("express-session");
const path = require("path");
const db = require("./src/database");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: process.env.SESSION_SECRET || "replace-this-secret-before-deployment",
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 24 * 60 * 60 * 1000
  }
}));

// Frontend files
app.use(express.static(path.join(__dirname, "public")));

// Check login
function requireLogin(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({
      success: false,
      message: "Please log in first."
    });
  }
  next();
}

// Get all products
app.get("/api/products", (req, res) => {
  const products = db.getAll(
    "SELECT id, name, description, price, image, category, stock FROM products ORDER BY id DESC"
  );

  res.json({ success: true, products });
});

// Get single product
app.get("/api/products/:id", (req, res) => {
  const product = db.getOne(
    "SELECT id, name, description, price, image, category, stock FROM products WHERE id = ?",
    [Number(req.params.id)]
  );

  if (!product) {
    return res.status(404).json({
      success: false,
      message: "Product not found."
    });
  }

  res.json({ success: true, product });
});

// User Registration
app.post("/api/auth/register", async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (!name || !email || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Enter your name, a valid email and a password with at least 6 characters."
      });
    }

    const existing = db.getOne(
      "SELECT id FROM users WHERE email = ?",
      [email]
    );

    if (existing) {
      return res.status(409).json({
        success: false,
        message: "This email is already registered."
      });
    }

    const bcrypt = require("bcryptjs");
    const passwordHash = await bcrypt.hash(password, 10);

    db.run(
      "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
      [name, email, passwordHash]
    );

    const user = db.getOne(
      "SELECT id, name, email FROM users WHERE email = ?",
      [email]
    );

    req.session.user = user;

    res.status(201).json({
      success: true,
      message: "Account created successfully.",
      user
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Could not create account."
    });
  }
});

// User Login
app.post("/api/auth/login", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    const userRecord = db.getOne(
      "SELECT * FROM users WHERE email = ?",
      [email]
    );

    if (!userRecord) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const bcrypt = require("bcryptjs");
    const valid = await bcrypt.compare(
      password,
      userRecord.password_hash
    );

    if (!valid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const user = {
      id: userRecord.id,
      name: userRecord.name,
      email: userRecord.email
    };

    req.session.user = user;

    res.json({
      success: true,
      message: "Logged in successfully.",
      user
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Could not log in."
    });
  }
});

// User Logout
app.post("/api/auth/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("connect.sid");
    res.json({
      success: true,
      message: "Logged out."
    });
  });
});

// Check current user
app.get("/api/auth/me", (req, res) => {
  res.json({
    success: true,
    user: req.session.user || null
  });
});

// Place Order
app.post("/api/orders", requireLogin, (req, res) => {
  const items = req.body.items;
  const address = String(req.body.address || "").trim();

  if (!Array.isArray(items) || items.length === 0 || !address) {
    return res.status(400).json({
      success: false,
      message: "Your cart and delivery address are required."
    });
  }

  try {
    let total = 0;
    const orderItems = [];

    for (const item of items) {
      const productId = Number(item.productId);
      const quantity = Number(item.quantity);

      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
        return res.status(400).json({
          success: false,
          message: "Invalid product quantity."
        });
      }

      const product = db.getOne(
        "SELECT id, name, price, stock FROM products WHERE id = ?",
        [productId]
      );

      if (!product) {
        return res.status(400).json({
          success: false,
          message: "A product in your cart no longer exists."
        });
      }

      if (product.stock < quantity) {
        return res.status(400).json({
          success: false,
          message: product.name + " does not have enough stock."
        });
      }

      total += product.price * quantity;

      orderItems.push({
        product: product,
        quantity: quantity
      });
    }

    db.run(
      "INSERT INTO orders (user_id, total, address, status) VALUES (?, ?, ?, ?)",
      [req.session.user.id, total, address, "Placed"]
    );

    const orderId = db.getOne(
      "SELECT last_insert_rowid() AS id"
    ).id;

    orderItems.forEach(function(entry) {
      db.run(
        "INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)",
        [orderId, entry.product.id, entry.quantity, entry.product.price]
      );

      db.run(
        "UPDATE products SET stock = stock - ? WHERE id = ?",
        [entry.quantity, entry.product.id]
      );
    });

    res.status(201).json({
      success: true,
      message: "Order placed successfully!",
      orderId: orderId,
      total: total
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Could not place the order."
    });
  }
});

// View My Orders
app.get("/api/orders", requireLogin, (req, res) => {
  const orders = db.getAll(
    "SELECT id, total, address, status, created_at FROM orders WHERE user_id = ? ORDER BY id DESC",
    [req.session.user.id]
  );

  res.json({
    success: true,
    orders
  });
});

// Open frontend
app.get("*", (req, res) => {
  res.sendFile(
    path.join(__dirname, "public", "index.html")
  );
});

// Start server after database initialization
db.initialize()
  .then(() => {
    app.listen(PORT, () => {
      console.log(
        "CodeAlpha E-commerce Store running at http://localhost:" + PORT
      );
    });
  })
  .catch(error => {
    console.error("Database initialization failed:", error);
    process.exit(1);
  });