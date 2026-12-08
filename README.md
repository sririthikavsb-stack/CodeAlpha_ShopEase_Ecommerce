# ShopEase - E-commerce Store

A responsive full-stack E-commerce website developed as part of the CodeAlpha Full Stack Development Internship.

## Project Description

ShopEase is an online shopping platform where users can browse products, create accounts, log in, add products to their shopping cart and place orders.

## Technologies Used

### Frontend
- HTML5
- CSS3
- JavaScript

### Backend
- Node.js
- Express.js

### Database
- SQLite
- SQL.js

### Authentication
- Express Session
- Bcrypt.js Password Hashing

## Features

- Responsive homepage
- Product listing
- Product details
- Product search
- Category filtering
- Shopping cart
- Add and remove cart items
- Increase and decrease product quantity
- User registration
- User login and logout
- Password hashing
- Order placement
- Stock management
- My Orders page
- SQLite database integration

## Project Folder Structure

```text
CodeAlpha_Ecommerce_Store/
│
├── package.json
├── package-lock.json
├── server.js
├── README.md
├── .gitignore
│
├── shop.db
│
├── src/
│   └── database.js
│
└── public/
    ├── index.html
    ├── style.css
    └── app.js
```

## Installation and Setup

### Step 1: Install Node.js

Download and install a supported Node.js LTS version.

https://nodejs.org/

### Step 2: Open Project

Open the project folder in Visual Studio Code.

### Step 3: Install Dependencies

Open the VS Code terminal and run:

```bash
npm install
```

### Step 4: Start the Application

Run:

```bash
npm start
```

### Step 5: Open Website

Open your browser and visit:

http://localhost:3000

## Database

The application automatically creates an SQLite database named `shop.db`.

The database contains:

- Users
- Products
- Orders
- Order Items

Sample products are inserted automatically when the database is first initialized.

## Testing

1. Open the website.
2. Browse the available products.
3. Search for products.
4. Filter products by category.
5. Register a new account.
6. Log in using your account.
7. Add products to the cart.
8. Change product quantities.
9. Enter a delivery address.
10. Place an order.
11. View your order history.

## Security Notes

- User passwords are hashed using bcrypt.
- Authentication is managed using server-side sessions.
- This is an educational internship project.
- No real payment processing is implemented.
- Before public deployment, configure a strong SESSION_SECRET, HTTPS, persistent session storage and production security settings.

## Project Information

**Project Name:** ShopEase - E-commerce Store

**Internship:** CodeAlpha Full Stack Development Internship

**Developer:** Your Name

## License

This project is developed for educational and internship purposes.
```

Save பண்ணு: `Ctrl + S`.

<badge color="success">File 7/8 completed</badge>