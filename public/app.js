let products = [];
let cart = JSON.parse(localStorage.getItem("shopease-cart")) || [];
let currentUser = null;
let currentCategory = "All";
let isRegisterMode = false;

// HTML element helper
function $(id) {
  return document.getElementById(id);
}

// Escape HTML to safely display text
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, function(char) {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    }[char];
  });
}

// Format price
function formatPrice(price) {
  return Number(price).toLocaleString("en-IN");
}

// API helper
async function api(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
}

// Initialize application
document.addEventListener("DOMContentLoaded", async function() {
  $("search-input").addEventListener("input", renderProducts);
  $("auth-form").addEventListener("submit", handleAuth);

  await loadProducts();
  await checkUser();
  updateCart();
});

// Load products
async function loadProducts() {
  try {
    const data = await api("/api/products");
    products = data.products;
    renderProducts();
  } catch (error) {
    $("product-list").innerHTML =
      `<p class="empty-message">${escapeHTML(error.message)}</p>`;
  }
}

// Display products
function renderProducts() {
  const search = $("search-input").value.trim().toLowerCase();

  const filtered = products.filter(product => {
    const matchesCategory =
      currentCategory === "All" ||
      product.category === currentCategory;

    const matchesSearch =
      product.name.toLowerCase().includes(search) ||
      product.description.toLowerCase().includes(search);

    return matchesCategory && matchesSearch;
  });

  if (filtered.length === 0) {
    $("product-list").innerHTML =
      '<p class="empty-message">No products found.</p>';
    return;
  }

  $("product-list").innerHTML = filtered.map(product => `
    <article class="product-card">
      <img
        src="${escapeHTML(product.image)}"
        alt="${escapeHTML(product.name)}"
        onerror="this.src='https://placehold.co/500x300?text=Product'"
      >

      <div class="product-info">
        <span class="product-category">
          ${escapeHTML(product.category)}
        </span>

        <h3>${escapeHTML(product.name)}</h3>

        <p>${escapeHTML(product.description)}</p>

        <div class="product-bottom">
          <span class="product-price">
            ₹${formatPrice(product.price)}
          </span>

          <div class="product-buttons">
            <button
              class="details-button"
              onclick="showProductDetails(${product.id})"
            >
              Details
            </button>

            <button
              class="add-button"
              onclick="addToCart(${product.id})"
              ${product.stock <= 0 ? "disabled" : ""}
            >
              ${product.stock <= 0 ? "Out of Stock" : "Add"}
            </button>
          </div>
        </div>
      </div>
    </article>
  `).join("");
}

// Category filter
function filterProducts(category) {
  currentCategory = category;

  document.querySelectorAll(".filter-button").forEach(button => {
    button.classList.remove("active");
  });

  const buttons = document.querySelectorAll(".filter-button");

  buttons.forEach(button => {
    if (button.textContent.trim() === category) {
      button.classList.add("active");
    }
  });

  renderProducts();
}

// Scroll to products
function scrollToProducts() {
  $("products").scrollIntoView({ behavior: "smooth" });
}

// Show home page
function showHome() {
  $("orders-section").classList.add("hidden");
  $("home").classList.remove("hidden");
  $("products").classList.remove("hidden");

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

// Product details
async function showProductDetails(id) {
  try {
    const data = await api("/api/products/" + id);
    const product = data.product;

    $("product-detail").innerHTML = `
      <img
        class="detail-image"
        src="${escapeHTML(product.image)}"
        alt="${escapeHTML(product.name)}"
      >

      <span class="product-category">
        ${escapeHTML(product.category)}
      </span>

      <h2>${escapeHTML(product.name)}</h2>

      <p class="detail-description">
        ${escapeHTML(product.description)}
      </p>

      <p class="detail-price">
        ₹${formatPrice(product.price)}
      </p>

      <p>Available Stock: ${product.stock}</p>

      <button
        class="primary-button full-button"
        onclick="addToCart(${product.id}); closeProductDetails();"
        ${product.stock <= 0 ? "disabled" : ""}
      >
        Add to Cart
      </button>
    `;

    $("product-modal").classList.remove("hidden");

  } catch (error) {
    alert(error.message);
  }
}

function closeProductDetails() {
  $("product-modal").classList.add("hidden");
}

// Add to cart
function addToCart(id) {
  const product = products.find(item => item.id === id);

  if (!product || product.stock <= 0) {
    alert("Product is not available.");
    return;
  }

  const existing = cart.find(item => item.id === id);

  if (existing) {
    if (existing.quantity >= product.stock) {
      alert("Maximum available stock reached.");
      return;
    }

    existing.quantity++;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      quantity: 1
    });
  }

  saveCart();
  alert("Product added to cart!");
}

// Save cart
function saveCart() {
  localStorage.setItem("shopease-cart", JSON.stringify(cart));
  updateCart();
}

// Update cart display
function updateCart() {
  const count = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  $("cart-count").textContent = count;
  $("cart-total").textContent = formatPrice(total);

  if (cart.length === 0) {
    $("cart-items").innerHTML =
      '<p class="empty-message">Your cart is empty.</p>';
    return;
  }

  $("cart-items").innerHTML = cart.map(item => `
    <div class="cart-item">
      <img
        src="${escapeHTML(item.image)}"
        alt="${escapeHTML(item.name)}"
      >

      <div class="cart-item-info">
        <h4>${escapeHTML(item.name)}</h4>

        <p>₹${formatPrice(item.price)}</p>

        <div class="quantity-controls">
          <button onclick="changeQuantity(${item.id}, -1)">−</button>

          <span>${item.quantity}</span>

          <button onclick="changeQuantity(${item.id}, 1)">+</button>
        </div>

        <button
          class="remove-button"
          onclick="removeFromCart(${item.id})"
        >
          Remove
        </button>
      </div>
    </div>
  `).join("");
}

// Change quantity
function changeQuantity(id, change) {
  const item = cart.find(product => product.id === id);
  const product = products.find(product => product.id === id);

  if (!item || !product) return;

  const newQuantity = item.quantity + change;

  if (newQuantity <= 0) {
    removeFromCart(id);
    return;
  }

  if (newQuantity > product.stock) {
    alert("Maximum available stock reached.");
    return;
  }

  item.quantity = newQuantity;
  saveCart();
}

// Remove cart item
function removeFromCart(id) {
  cart = cart.filter(item => item.id !== id);
  saveCart();
}

// Show or hide cart
function toggleCart() {
  $("cart-panel").classList.toggle("hidden");
}

// Authentication
function openAuth() {
  if (currentUser) {
    alert("You are already logged in.");
    return;
  }

  $("auth-modal").classList.remove("hidden");
  $("auth-message").textContent = "";
}

function closeAuth() {
  $("auth-modal").classList.add("hidden");
}

function switchAuthMode() {
  isRegisterMode = !isRegisterMode;

  $("auth-title").textContent =
    isRegisterMode ? "Create Account" : "Welcome Back!";

  $("auth-description").textContent =
    isRegisterMode
      ? "Register to start shopping."
      : "Login to continue shopping.";

  $("name-field").classList.toggle("hidden", !isRegisterMode);

  $("auth-name").required = isRegisterMode;

  $("auth-submit").textContent =
    isRegisterMode ? "Register" : "Login";

  $("auth-switch-text").textContent =
    isRegisterMode ? "Already have an account?" : "Don't have an account?";

  $("auth-switch-button").textContent =
    isRegisterMode ? "Login" : "Register";

  $("auth-message").textContent = "";
}

// Handle login/register form
async function handleAuth(event) {
  event.preventDefault();

  const name = $("auth-name").value.trim();
  const email = $("auth-email").value.trim();
  const password = $("auth-password").value;

  const endpoint = isRegisterMode
    ? "/api/auth/register"
    : "/api/auth/login";

  const payload = {
    email,
    password
  };

  if (isRegisterMode) {
    payload.name = name;
  }

  try {
    const data = await api(endpoint, {
      method: "POST",
      body: JSON.stringify(payload)
    });

    currentUser = data.user;

    updateUserDisplay();
    closeAuth();

    $("auth-form").reset();

    isRegisterMode = false;
    $("name-field").classList.add("hidden");
    $("auth-name").required = false;

    alert(data.message);

  } catch (error) {
    $("auth-message").textContent = error.message;
    $("auth-message").style.color = "#e74c3c";
  }
}

// Check logged-in user
async function checkUser() {
  try {
    const data = await api("/api/auth/me");
    currentUser = data.user;
    updateUserDisplay();
  } catch (error) {
    currentUser = null;
    updateUserDisplay();
  }
}

// Update user information
function updateUserDisplay() {
  if (currentUser) {
    $("auth-button").textContent = "Logout";
    $("auth-button").onclick = logout;
    $("user-name").textContent = "Hi, " + currentUser.name;
  } else {
    $("auth-button").textContent = "Login";
    $("auth-button").onclick = openAuth;
    $("user-name").textContent = "";
  }
}

// Logout
async function logout() {
  try {
    await api("/api/auth/logout", {
      method: "POST"
    });

    currentUser = null;
    updateUserDisplay();

    alert("Logged out successfully.");

  } catch (error) {
    alert(error.message);
  }
}

// Checkout
async function checkout() {
  if (cart.length === 0) {
    alert("Your cart is empty.");
    return;
  }

  if (!currentUser) {
    alert("Please login before placing an order.");
    openAuth();
    return;
  }

  const address = prompt("Enter your delivery address:");

  if (!address || !address.trim()) {
    alert("Delivery address is required.");
    return;
  }

  const items = cart.map(item => ({
    productId: item.id,
    quantity: item.quantity
  }));

  try {
    const data = await api("/api/orders", {
      method: "POST",
      body: JSON.stringify({
        items,
        address: address.trim()
      })
    });

    cart = [];
    saveCart();

    $("cart-panel").classList.add("hidden");

    await loadProducts();

    alert(
      data.message +
      "\nOrder ID: " + data.orderId +
      "\nTotal: ₹" + formatPrice(data.total)
    );

    showOrders();

  } catch (error) {
    alert(error.message);
    await loadProducts();
  }
}

// View my orders
async function showOrders() {
  if (!currentUser) {
    alert("Please login to view your orders.");
    openAuth();
    return;
  }

  $("home").classList.add("hidden");
  $("products").classList.add("hidden");
  $("orders-section").classList.remove("hidden");

  $("orders-list").innerHTML =
    '<p class="loading-message">Loading your orders...</p>';

  try {
    const data = await api("/api/orders");

    if (data.orders.length === 0) {
      $("orders-list").innerHTML =
        '<p class="empty-message">You have not placed any orders yet.</p>';
    } else {
      $("orders-list").innerHTML = data.orders.map(order => `
        <div class="order-card">
          <h3>Order #${order.id}</h3>

          <p>Total Amount: ₹${formatPrice(order.total)}</p>

          <p>Delivery Address: ${escapeHTML(order.address)}</p>

          <p>Order Date: ${escapeHTML(order.created_at)}</p>

          <span class="order-status">
            ${escapeHTML(order.status)}
          </span>
        </div>
      `).join("");
    }

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });

  } catch (error) {
    $("orders-list").innerHTML =
      `<p class="empty-message">${escapeHTML(error.message)}</p>`;
  }
}
