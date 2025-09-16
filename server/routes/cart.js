const express = require('express');
const { loadDatabase, saveDatabase } = require('../database/init');
const logger = require('../utils/logger');

const router = express.Router();

// Get user's cart
router.get('/', (req, res) => {
  try {
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({
        error: 'Authentication required'
      });
    }

    const database = loadDatabase();
    const user = database.users.find(user => user.id === userId);
    
    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    // Get or create cart
    let cart = database.carts?.find(cart => cart.userId === userId);
    if (!cart) {
      cart = {
        id: `cart_${userId}`,
        userId: userId,
        items: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      if (!database.carts) database.carts = [];
      database.carts.push(cart);
      saveDatabase(database);
    }

    // Calculate totals
    const subtotal = cart.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const tax = subtotal * 0.08; // 8% tax
    const shipping = subtotal > 50 ? 0 : 9.99; // Free shipping over $50
    const total = subtotal + tax + shipping;

    res.json({
      cart: {
        ...cart,
        pricing: {
          subtotal: parseFloat(subtotal.toFixed(2)),
          tax: parseFloat(tax.toFixed(2)),
          shipping: parseFloat(shipping.toFixed(2)),
          total: parseFloat(total.toFixed(2))
        }
      }
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Add item to cart
router.post('/items', (req, res) => {
  try {
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({
        error: 'Authentication required'
      });
    }

    const { productId, quantity = 1 } = req.body;
    
    if (!productId || quantity < 1) {
      return res.status(400).json({
        error: 'Product ID and valid quantity are required'
      });
    }

    const database = loadDatabase();
    const product = database.products.find(p => p.id === productId);
    
    if (!product) {
      return res.status(404).json({
        error: 'Product not found'
      });
    }

    if (!product.inventory.inStock) {
      return res.status(400).json({
        error: 'Product is out of stock'
      });
    }

    if (product.inventory.quantity < quantity) {
      return res.status(400).json({
        error: 'Insufficient stock available'
      });
    }

    // Get or create cart
    let cart = database.carts?.find(cart => cart.userId === userId);
    if (!cart) {
      cart = {
        id: `cart_${userId}`,
        userId: userId,
        items: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      if (!database.carts) database.carts = [];
      database.carts.push(cart);
    }

    // Check if item already exists in cart
    const existingItem = cart.items.find(item => item.productId === productId);
    
    if (existingItem) {
      existingItem.quantity += quantity;
    } else {
      cart.items.push({
        productId: productId,
        name: product.name,
        price: product.price,
        quantity: quantity,
        thumbnail: product.thumbnail,
        addedAt: new Date().toISOString()
      });
    }

    cart.updatedAt = new Date().toISOString();
    saveDatabase(database);

    // Log cart addition
    logger.logBusinessEvent('item_added_to_cart', {
      userId: userId,
      productId: productId,
      productName: product.name,
      quantity: quantity,
      price: product.price,
      requestId: req.requestId
    });

    res.json({
      message: 'Item added to cart successfully',
      cart: cart
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Update item quantity in cart
router.put('/items/:productId', (req, res) => {
  try {
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({
        error: 'Authentication required'
      });
    }

    const { productId } = req.params;
    const { quantity } = req.body;
    
    if (quantity < 0) {
      return res.status(400).json({
        error: 'Quantity must be non-negative'
      });
    }

    const database = loadDatabase();
    const cart = database.carts?.find(cart => cart.userId === userId);
    
    if (!cart) {
      return res.status(404).json({
        error: 'Cart not found'
      });
    }

    const itemIndex = cart.items.findIndex(item => item.productId === productId);
    
    if (itemIndex === -1) {
      return res.status(404).json({
        error: 'Item not found in cart'
      });
    }

    if (quantity === 0) {
      // Remove item from cart
      cart.items.splice(itemIndex, 1);
    } else {
      // Update quantity
      cart.items[itemIndex].quantity = quantity;
    }

    cart.updatedAt = new Date().toISOString();
    saveDatabase(database);

    // Log cart update
    logger.logBusinessEvent('cart_item_updated', {
      userId: userId,
      productId: productId,
      newQuantity: quantity,
      requestId: req.requestId
    });

    res.json({
      message: 'Cart updated successfully',
      cart: cart
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Remove item from cart
router.delete('/items/:productId', (req, res) => {
  try {
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({
        error: 'Authentication required'
      });
    }

    const { productId } = req.params;
    const database = loadDatabase();
    const cart = database.carts?.find(cart => cart.userId === userId);
    
    if (!cart) {
      return res.status(404).json({
        error: 'Cart not found'
      });
    }

    const itemIndex = cart.items.findIndex(item => item.productId === productId);
    
    if (itemIndex === -1) {
      return res.status(404).json({
        error: 'Item not found in cart'
      });
    }

    const removedItem = cart.items[itemIndex];
    cart.items.splice(itemIndex, 1);
    cart.updatedAt = new Date().toISOString();
    saveDatabase(database);

    // Log cart removal
    logger.logBusinessEvent('item_removed_from_cart', {
      userId: userId,
      productId: productId,
      productName: removedItem.name,
      quantity: removedItem.quantity,
      requestId: req.requestId
    });

    res.json({
      message: 'Item removed from cart successfully',
      cart: cart
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Clear entire cart
router.delete('/', (req, res) => {
  try {
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({
        error: 'Authentication required'
      });
    }

    const database = loadDatabase();
    const cart = database.carts?.find(cart => cart.userId === userId);
    
    if (!cart) {
      return res.status(404).json({
        error: 'Cart not found'
      });
    }

    const itemCount = cart.items.length;
    cart.items = [];
    cart.updatedAt = new Date().toISOString();
    saveDatabase(database);

    // Log cart clear
    logger.logBusinessEvent('cart_cleared', {
      userId: userId,
      itemCount: itemCount,
      requestId: req.requestId
    });

    res.json({
      message: 'Cart cleared successfully',
      cart: cart
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

module.exports = router;
