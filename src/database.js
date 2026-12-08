const initSqlJs = require("sql.js");
const fs = require("fs");
const path = require("path");

const DB_PATH = path.join(__dirname, "..", "shop.db");

let database;

async function initialize() {
  const SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    database = new SQL.Database(fileBuffer);
  } else {
    database = new SQL.Database();
  }

  database.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      image TEXT,
      category TEXT,
      stock INTEGER DEFAULT 10
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      total REAL NOT NULL,
      address TEXT NOT NULL,
      status TEXT DEFAULT 'Placed',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price REAL NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    );
  `);

  const count = database.exec("SELECT COUNT(*) AS count FROM products");

  if (count[0].values[0][0] === 0) {
    const products = [
      [
        "Wireless Headphones",
        "High quality wireless headphones with clear sound.",
        1499,
        "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500",
        "Electronics",
        15
      ],
      [
        "Smart Watch",
        "Stylish smart watch with fitness tracking features.",
        1999,
        "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500",
        "Electronics",
        12
      ],
      [
        "Running Shoes",
        "Comfortable shoes for everyday running and walking.",
        1299,
        "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500",
        "Fashion",
        20
      ],
      [
        "Backpack",
        "Spacious backpack suitable for college and travel.",
        899,
        "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500",
        "Accessories",
        18
      ],
      [
        "Sunglasses",
        "Modern sunglasses with a stylish design.",
        699,
        "https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=500",
        "Fashion",
        25
      ],
      [
        "Laptop",
        "Powerful laptop for work, study and entertainment.",
        45999,
        "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=500",
        "Electronics",
        8
      ]
    ];

    const statement = database.prepare(`
      INSERT INTO products
      (name, description, price, image, category, stock)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    products.forEach(product => {
      statement.run(product);
    });

    statement.free();
  }

  save();
  console.log("Database initialized successfully.");
}

function save() {
  if (database) {
    const data = database.export();
    fs.writeFileSync(DB_PATH, Buffer.from(data));
  }
}

function run(sql, params = []) {
  database.run(sql, params);
  save();
}

function getAll(sql, params = []) {
  const statement = database.prepare(sql);
  statement.bind(params);

  const results = [];

  while (statement.step()) {
    results.push(statement.getAsObject());
  }

  statement.free();
  return results;
}

function getOne(sql, params = []) {
  const results = getAll(sql, params);
  return results.length > 0 ? results[0] : null;
}

module.exports = {
  initialize,
  run,
  getAll,
  getOne
};
