import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DATA_DIR = path.join(__dirname, '../../data');
const DB_PATH = process.env.DATABASE_PATH || path.join(DATA_DIR, 'ecommerce.db');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initialize database
const db = new Database(DB_PATH);

console.log('Initializing database...');

// Drop tables to allow re-runs during learning
db.exec(`
DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS customers;
`);

// Core dimension tables
db.exec(`
CREATE TABLE customers (
  customer_id     INTEGER PRIMARY KEY,
  name            TEXT NOT NULL,
  email           TEXT NOT NULL UNIQUE,
  city            TEXT,
  state           TEXT,
  created_at      TEXT NOT NULL
);

CREATE TABLE categories (
  category_id     INTEGER PRIMARY KEY,
  category_name   TEXT NOT NULL UNIQUE
);

CREATE TABLE products (
  product_id      INTEGER PRIMARY KEY,
  product_name    TEXT NOT NULL,
  category_id     INTEGER NOT NULL,
  price_cents     INTEGER NOT NULL,
  active          INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (category_id) REFERENCES categories(category_id)
);

CREATE TABLE orders (
  order_id        INTEGER PRIMARY KEY,
  customer_id     INTEGER NOT NULL,
  order_date      TEXT NOT NULL,
  status          TEXT NOT NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
);

CREATE TABLE order_items (
  order_item_id   INTEGER PRIMARY KEY,
  order_id        INTEGER NOT NULL,
  product_id      INTEGER NOT NULL,
  quantity        INTEGER NOT NULL,
  unit_price_cents INTEGER NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(order_id),
  FOREIGN KEY (product_id) REFERENCES products(product_id)
);

CREATE TABLE reviews (
  review_id       INTEGER PRIMARY KEY,
  product_id      INTEGER NOT NULL,
  customer_id     INTEGER NOT NULL,
  rating          INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text     TEXT,
  created_at      TEXT NOT NULL,
  FOREIGN KEY (product_id) REFERENCES products(product_id),
  FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
);
`);

console.log('Tables created successfully');

// Seed data
console.log('Inserting seed data...');

// Customers
const insertCustomers = db.prepare(`
  INSERT INTO customers (customer_id, name, email, city, state, created_at) 
  VALUES (?, ?, ?, ?, ?, ?)
`);

const customers = [
  [1, 'Alice Johnson', 'alice@example.com', 'Austin', 'TX', '2024-01-12T10:00:00Z'],
  [2, 'Bob Smith', 'bob@example.com', 'Seattle', 'WA', '2024-02-03T12:30:00Z'],
  [3, 'Carol Lee', 'carol@example.com', 'New York', 'NY', '2024-02-18T09:15:00Z']
];

for (const customer of customers) {
  insertCustomers.run(...customer);
}

// Categories
const insertCategories = db.prepare(`
  INSERT INTO categories (category_id, category_name) 
  VALUES (?, ?)
`);

const categories = [
  [1, 'Electronics'],
  [2, 'Books'],
  [3, 'Home']
];

for (const category of categories) {
  insertCategories.run(...category);
}

// Products
const insertProducts = db.prepare(`
  INSERT INTO products (product_id, product_name, category_id, price_cents, active) 
  VALUES (?, ?, ?, ?, ?)
`);

const products = [
  [1, 'Wireless Mouse', 1, 2499, 1],
  [2, 'Mechanical Keyboard', 1, 8999, 1],
  [3, 'Novel: The Great Tale', 2, 1599, 1],
  [4, 'Ceramic Mug', 3, 1299, 1]
];

for (const product of products) {
  insertProducts.run(...product);
}

// Orders
const insertOrders = db.prepare(`
  INSERT INTO orders (order_id, customer_id, order_date, status) 
  VALUES (?, ?, ?, ?)
`);

const orders = [
  [101, 1, '2024-03-01', 'shipped'],
  [102, 1, '2024-03-10', 'delivered'],
  [103, 2, '2024-03-11', 'delivered'],
  [104, 3, '2024-03-15', 'processing']
];

for (const order of orders) {
  insertOrders.run(...order);
}

// Order Items
const insertOrderItems = db.prepare(`
  INSERT INTO order_items (order_item_id, order_id, product_id, quantity, unit_price_cents) 
  VALUES (?, ?, ?, ?, ?)
`);

const orderItems = [
  [1001, 101, 1, 1, 2499],
  [1002, 101, 3, 2, 1599],
  [1003, 102, 2, 1, 8999],
  [1004, 103, 4, 3, 1299],
  [1005, 104, 1, 2, 2499]
];

for (const item of orderItems) {
  insertOrderItems.run(...item);
}

// Reviews
const insertReviews = db.prepare(`
  INSERT INTO reviews (review_id, product_id, customer_id, rating, review_text, created_at) 
  VALUES (?, ?, ?, ?, ?, ?)
`);

const reviews = [
  [5001, 1, 1, 5, 'Great mouse, very responsive.', '2024-03-05T08:00:00Z'],
  [5002, 3, 1, 3, 'Story was okay, a bit slow.', '2024-03-12T14:20:00Z'],
  [5003, 4, 2, 4, 'Solid mug, keeps heat.', '2024-03-13T10:45:00Z']
];

for (const review of reviews) {
  insertReviews.run(...review);
}

console.log('Seed data inserted successfully');

// Verify data
const counts = {
  customers: db.prepare('SELECT COUNT(*) as count FROM customers').get() as { count: number },
  categories: db.prepare('SELECT COUNT(*) as count FROM categories').get() as { count: number },
  products: db.prepare('SELECT COUNT(*) as count FROM products').get() as { count: number },
  orders: db.prepare('SELECT COUNT(*) as count FROM orders').get() as { count: number },
  order_items: db.prepare('SELECT COUNT(*) as count FROM order_items').get() as { count: number },
  reviews: db.prepare('SELECT COUNT(*) as count FROM reviews').get() as { count: number }
};

console.log('\nDatabase initialized successfully!');
console.log('Table counts:');
console.log(`  Customers: ${counts.customers.count}`);
console.log(`  Categories: ${counts.categories.count}`);
console.log(`  Products: ${counts.products.count}`);
console.log(`  Orders: ${counts.orders.count}`);
console.log(`  Order Items: ${counts.order_items.count}`);
console.log(`  Reviews: ${counts.reviews.count}`);

db.close();

