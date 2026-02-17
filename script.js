// ============ API CONFIGURATION ============
const API_BASE_URL = 'https://fakestoreapi.com';

// ============ GLOBAL VARIABLES ============
let allProducts = [];
let cart = [];
let currentModal = null;

// ============ INITIALIZATION ============
document.addEventListener('DOMContentLoaded', () => {
    loadProducts();
    setupEventListeners();
    loadCartFromLocalStorage();
});

// ============ EVENT LISTENERS ============
function setupEventListeners() {
    // Hamburger menu
    const hamburger = document.getElementById('hamburger');
    const navMenu = document.querySelector('.nav-menu');
    
    hamburger.addEventListener('click', () => {
        navMenu.style.display = navMenu.style.display === 'flex' ? 'none' : 'flex';
    });

    // Cart button
    document.getElementById('cartBtn').addEventListener('click', toggleCart);

    // Close modal on outside click
    window.addEventListener('click', (e) => {
        const modal = document.getElementById('productModal');
        if (e.target === modal) {
            closeModal();
        }
    });

    // Close cart on outside click
    const cartOverlay = document.getElementById('cartOverlay');
    cartOverlay.addEventListener('click', toggleCart);

    // Newsletter form
    document.querySelector('.newsletter-form').addEventListener('submit', handleNewsletterSubmit);
}

// ============ CATEGORIES LOADING ============
async function loadCategories() {
    try {
        const response = await fetch(`${API_BASE_URL}/products/categories`);
        const categories = await response.json();
        console.log('Categories:', categories);
        
        const categoriesContainer = document.getElementById('categoriesContainer');
        
        // Add "All Products" button
        const allBtn = document.querySelector('[data-category="all"]');
        
        // Add category buttons
        categories.forEach(category => {
            const btn = document.createElement('button');
            btn.className = 'category-btn';
            btn.textContent = category.charAt(0).toUpperCase() + category.slice(1);
            btn.dataset.category = category;
            
            btn.addEventListener('click', () => {
                // Remove active class from all buttons
                document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
                // Add active class to clicked button
                btn.classList.add('active');
                // Load products by category
                loadProductsByCategory(category);
            });
            
            categoriesContainer.appendChild(btn);
        });

        // Add click event to "All Products" button
        allBtn.addEventListener('click', () => {
            document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
            allBtn.classList.add('active');
            loadProducts();
        });

    } catch (error) {
        console.error('Error loading categories:', error);
    }
}

// ============ PRODUCTS LOADING ============
async function loadProducts() {
    try {
        showLoadingSpinner(true);
        const response = await fetch(`${API_BASE_URL}/products?limit=3`);
        allProducts = await response.json();
        displayProducts(allProducts);
        showLoadingSpinner(false);
    } catch (error) {
        console.error('Error loading products:', error);
        showLoadingSpinner(false);
    }
}

async function loadProductsByCategory(category) {
    try {
        showLoadingSpinner(true);
        const response = await fetch(`${API_BASE_URL}/products/category/${category}`);
        const products = await response.json();
        // Show only the first 3 products
        displayProducts(products.slice(0, 3));
        showLoadingSpinner(false);
    } catch (error) {
        console.error('Error loading products by category:', error);
        showLoadingSpinner(false);
    }
}

function displayProducts(products) {
    const productsGrid = document.getElementById('productsGrid');
    productsGrid.innerHTML = '';

    if (products.length === 0) {
        productsGrid.innerHTML = '<p style="text-align: center; grid-column: 1/-1;">No products found.</p>';
        return;
    }

    products.forEach(product => {
        const productCard = createProductCard(product);
        productsGrid.appendChild(productCard);
    });
}

function createProductCard(product) {
    const card = document.createElement('div');
    card.className = 'product-card';
    
    const stars = getStarRating(product.rating.rate);
    
    card.innerHTML = `
        <img src="${product.image}" alt="${product.title}" class="product-image">
        <div class="product-info">
            <span class="product-category">${product.category}</span>
            <h3 class="product-title">${product.title}</h3>
            <div class="product-rating">
                <span class="stars">${stars}</span>
                <span>(${product.rating.rate})</span>
            </div>
            <div class="product-price">$${product.price.toFixed(2)}</div>
            <div class="product-actions">
                <button class="btn btn-secondary" onclick="openModal(${product.id})">Details</button>
                <button class="btn btn-primary" onclick="addToCart(${product.id})">Add Cart</button>
            </div>
        </div>
    `;

    return card;
}

function getStarRating(rating) {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;
    let stars = '★'.repeat(fullStars);
    if (hasHalfStar) stars += '☆';
    stars += '☆'.repeat(5 - Math.ceil(rating));
    return stars;
}

// ============ MODAL FUNCTIONS ============
async function openModal(productId) {
    try {
        const response = await fetch(`${API_BASE_URL}/products/${productId}`);
        const product = await response.json();
        currentModal = product;

        document.getElementById('modalImage').src = product.image;
        document.getElementById('modalTitle').textContent = product.title;
        document.getElementById('modalDescription').textContent = product.description;
        document.getElementById('modalPrice').textContent = product.price.toFixed(2);
        document.getElementById('modalCategory').textContent = `Category: ${product.category}`;
        document.getElementById('modalRating').textContent = `Rating: ${product.rating.rate}`;
        document.getElementById('modalStars').textContent = getStarRating(product.rating.rate);

        document.getElementById('productModal').style.display = 'block';
    } catch (error) {
        console.error('Error opening modal:', error);
    }
}

function closeModal() {
    document.getElementById('productModal').style.display = 'none';
    currentModal = null;
}

function addToCartFromModal() {
    if (currentModal) {
        addToCart(currentModal.id);
        closeModal();
    }
}

// ============ CART FUNCTIONS ============
function addToCart(productId) {
    const product = allProducts.find(p => p.id === productId);
    
    if (!product) {
        console.error('Product not found');
        return;
    }

    const existingItem = cart.find(item => item.id === productId);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            id: product.id,
            title: product.title,
            price: product.price,
            image: product.image,
            quantity: 1
        });
    }

    updateCartUI();
    saveCartToLocalStorage();
    
    // Show notification
    showNotification('Product added to cart!');
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    updateCartUI();
    saveCartToLocalStorage();
}

function updateCartUI() {
    // Update cart count
    const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    document.getElementById('cartCount').textContent = totalCount;

    // Update cart items display
    const cartItems = document.getElementById('cartItems');
    const cartTotal = document.getElementById('cartTotal');

    if (cart.length === 0) {
        cartItems.innerHTML = '<p class="empty-cart">Your cart is empty</p>';
        cartTotal.textContent = '0.00';
        return;
    }

    cartItems.innerHTML = cart.map(item => `
        <div class="cart-item">
            <img src="${item.image}" alt="${item.title}" class="cart-item-image">
            <div class="cart-item-info">
                <div class="cart-item-title">${item.title}</div>
                <div class="cart-item-price">$${(item.price * item.quantity).toFixed(2)}</div>
                <button class="cart-item-remove" onclick="removeFromCart(${item.id})">Remove</button>
            </div>
        </div>
    `).join('');

    // Calculate total
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    cartTotal.textContent = total.toFixed(2);
}

function toggleCart() {
    const cartSidebar = document.getElementById('cartSidebar');
    const cartOverlay = document.getElementById('cartOverlay');
    
    cartSidebar.classList.toggle('active');
    cartOverlay.classList.toggle('active');
}

function saveCartToLocalStorage() {
    localStorage.setItem('swiftcart-cart', JSON.stringify(cart));
}

function loadCartFromLocalStorage() {
    const savedCart = localStorage.getItem('swiftcart-cart');
    if (savedCart) {
        cart = JSON.parse(savedCart);
        updateCartUI();
    }
}

// ============ NEWSLETTER ============
function handleNewsletterSubmit(event) {
    event.preventDefault();
    const email = event.target.querySelector('input[type="email"]').value;
    
    if (email) {
        showNotification('Thank you for subscribing!');
        event.target.reset();
    }
}

// ============ UTILITY FUNCTIONS ============
function showLoadingSpinner(show) {
    const spinner = document.getElementById('loadingSpinner');
    spinner.style.display = show ? 'flex' : 'none';
}

function showNotification(message) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 80px;
        right: 20px;
        background-color: #4ECDC4;
        color: white;
        padding: 15px 25px;
        border-radius: 5px;
        z-index: 3000;
        animation: slideInRight 0.3s ease;
        box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
    `;
    notification.textContent = message;
    document.body.appendChild(notification);

    // Add animation
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideInRight {
            from {
                transform: translateX(400px);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
    `;
    document.head.appendChild(style);

    // Remove notification after 3 seconds
    setTimeout(() => {
        notification.remove();
    }, 3000);
}

// ============ NAVIGATION ACTIVE LINK ============
const navLinks = document.querySelectorAll('.nav-link');
const sections = document.querySelectorAll('section');

window.addEventListener('scroll', () => {
    let current = '';
    
    sections.forEach(section => {
        const sectionTop = section.offsetTop;
        const sectionHeight = section.clientHeight;
        
        if (pageYOffset >= sectionTop - 200) {
            current = section.getAttribute('id');
        }
    });

    navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href').slice(1) === current) {
            link.classList.add('active');
        }
    });
});

// ============ SMOOTH SCROLLING FOR NAV LINKS ============
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        const href = this.getAttribute('href');
        if (href !== '#' && document.querySelector(href)) {
            e.preventDefault();
            document.querySelector(href).scrollIntoView({ behavior: 'smooth' });
        }
    });
});
