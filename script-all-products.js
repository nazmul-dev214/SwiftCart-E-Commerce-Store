// ============ API CONFIGURATION ============
const API_BASE_URL = 'https://fakestoreapi.com';

// ============ GLOBAL VARIABLES ============
let allProducts = [];
let filteredProducts = [];
let cart = [];
let currentModal = null;
let selectedCategories = ['all'];
let selectedRatings = [];
let maxPrice = 1000;

// ============ INITIALIZATION ============
document.addEventListener('DOMContentLoaded', () => {
    loadCategories();
    loadAllProducts();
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
            closeProductModal();
        }
    });

    // Close cart on outside click
    const cartOverlay = document.getElementById('cartOverlay');
    cartOverlay.addEventListener('click', toggleCart);

    // Newsletter form
    document.querySelector('.newsletter-form').addEventListener('submit', handleNewsletterSubmit);
}

// ============ LOAD CATEGORIES ============
async function loadCategories() {
    try {
        const response = await fetch(`${API_BASE_URL}/products/categories`);
        const categories = await response.json();
        
        const categoriesContainer = document.getElementById('categoriesContainer');
        const allBtn = categoriesContainer.querySelector('[data-category="all"]');
        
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
                selectedCategories = [category];
                applyFilters();
            });
            
            categoriesContainer.appendChild(btn);
        });

        // Add click event to "All Products" button
        allBtn.addEventListener('click', () => {
            document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
            allBtn.classList.add('active');
            selectedCategories = ['all'];
            applyFilters();
        });

    } catch (error) {
        console.error('Error loading categories:', error);
    }
}

// ============ LOAD ALL PRODUCTS ============
async function loadAllProducts() {
    try {
        showLoadingSpinner(true);
        const response = await fetch(`${API_BASE_URL}/products`);
        allProducts = await response.json();
        filteredProducts = [...allProducts];
        displayProducts(filteredProducts);
        showLoadingSpinner(false);
    } catch (error) {
        console.error('Error loading products:', error);
        showLoadingSpinner(false);
    }
}

// ============ APPLY FILTERS ============
function applyFilters() {
    filteredProducts = allProducts.filter(product => {
        // Category filter
        const categoryMatch = selectedCategories.includes('all') || 
                             selectedCategories.includes(product.category);
        
        return categoryMatch;
    });

    displayProducts(filteredProducts);
}

// ============ DISPLAY PRODUCTS ============
function displayProducts(products) {
    const productsGrid = document.getElementById('allProductsGrid');
    const noProducts = document.getElementById('noProducts');
    const productCount = document.getElementById('productCount');
    
    productCount.textContent = products.length;

    if (products.length === 0) {
        productsGrid.innerHTML = '';
        noProducts.style.display = 'block';
        return;
    }

    noProducts.style.display = 'none';
    productsGrid.innerHTML = '';

    products.forEach(product => {
        const productCard = createProductCard(product);
        productsGrid.appendChild(productCard);
    });
}

// ============ CREATE PRODUCT CARD ============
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
                <button class="btn btn-secondary" onclick="openProductModal(${product.id})">Details</button>
                <button class="btn btn-primary" onclick="addToCart(${product.id})">Add Cart</button>
            </div>
        </div>
    `;

    return card;
}

// ============ GET STAR RATING ============
function getStarRating(rating) {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;
    let stars = '★'.repeat(fullStars);
    if (hasHalfStar) stars += '☆';
    stars += '☆'.repeat(5 - Math.ceil(rating));
    return stars;
}

// ============ HANDLE SORT ============
function handleSort() {
    const sortValue = document.getElementById('sortSelect').value;
    
    switch(sortValue) {
        case 'price-low':
            filteredProducts.sort((a, b) => a.price - b.price);
            break;
        case 'price-high':
            filteredProducts.sort((a, b) => b.price - a.price);
            break;
        case 'rating':
            filteredProducts.sort((a, b) => b.rating.rate - a.rating.rate);
            break;
        case 'newest':
            filteredProducts.sort((a, b) => b.id - a.id);
            break;
        default:
            filteredProducts.sort((a, b) => a.id - b.id);
    }
    
    displayProducts(filteredProducts);
}

// ============ CLEAR ALL FILTERS ============
function clearAllFilters() {
    // Reset categories
    document.querySelectorAll('input[name="category"]').forEach(checkbox => {
        checkbox.checked = checkbox.value === 'all';
    });
    selectedCategories = ['all'];

    // Reset price
    document.getElementById('priceRange').value = 1000;
    document.getElementById('priceValue').textContent = '$1000';
    maxPrice = 1000;

    // Reset ratings
    document.querySelectorAll('input[name="rating"]').forEach(checkbox => {
        checkbox.checked = false;
    });
    selectedRatings = [];

    // Reset sort
    document.getElementById('sortSelect').value = 'default';

    // Apply filters
    applyFilters();
}

// ============ MODAL FUNCTIONS ============
async function openProductModal(productId) {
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

function closeProductModal() {
    document.getElementById('productModal').style.display = 'none';
    currentModal = null;
}

function addToCartFromModal() {
    if (currentModal) {
        addToCart(currentModal.id);
        closeProductModal();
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
