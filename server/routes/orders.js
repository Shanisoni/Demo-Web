const express = require('express');
const { loadDatabase, saveDatabase } = require('../database/init');
const logger = require('../utils/logger');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// Get user's orders
router.get('/', (req, res) => {
  try {
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({
        error: 'Authentication required'
      });
    }

    const { page = 1, limit = 10, status } = req.query;
    const database = loadDatabase();
    
    let orders = database.orders.filter(order => order.customerId === userId);
    
    // Filter by status if provided
    if (status) {
      orders = orders.filter(order => order.status === status);
    }

    // Sort by creation date (newest first)
    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // Pagination
    const startIndex = (parseInt(page) - 1) * parseInt(limit);
    const endIndex = startIndex + parseInt(limit);
    const paginatedOrders = orders.slice(startIndex, endIndex);

    res.json({
      orders: paginatedOrders,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(orders.length / parseInt(limit)),
        totalOrders: orders.length
      }
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Get single order by ID
router.get('/:id', (req, res) => {
  try {
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({
        error: 'Authentication required'
      });
    }

    const { id } = req.params;
    const database = loadDatabase();
    
    const order = database.orders.find(order => order.id === id && order.customerId === userId);
    
    if (!order) {
      return res.status(404).json({
        error: 'Order not found'
      });
    }

    res.json({
      order
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Create new order from cart
router.post('/', (req, res) => {
  try {
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({
        error: 'Authentication required'
      });
    }

    const { shippingAddress, billingAddress, paymentMethod, notes } = req.body;
    
    if (!shippingAddress || !billingAddress || !paymentMethod) {
      return res.status(400).json({
        error: 'Shipping address, billing address, and payment method are required'
      });
    }

    const database = loadDatabase();
    const user = database.users.find(user => user.id === userId);
    const cart = database.carts?.find(cart => cart.userId === userId);
    
    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({
        error: 'Cart is empty'
      });
    }

    // Calculate totals
    const subtotal = cart.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const tax = subtotal * 0.08;
    const shipping = subtotal > 50 ? 0 : 9.99;
    const total = subtotal + tax + shipping;

    // Create order
    const order = {
      id: `order_${uuidv4()}`,
      customerId: userId,
      customer: {
        id: user.id,
        name: `${user.firstName} ${user.lastName}`,
        email: user.email
      },
      products: cart.items.map(item => ({
        productId: item.productId,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        thumbnail: item.thumbnail
      })),
      pricing: {
        subtotal: parseFloat(subtotal.toFixed(2)),
        tax: parseFloat(tax.toFixed(2)),
        shipping: parseFloat(shipping.toFixed(2)),
        total: parseFloat(total.toFixed(2))
      },
      status: 'pending',
      paymentStatus: 'pending',
      paymentMethod: paymentMethod,
      shippingAddress: shippingAddress,
      billingAddress: billingAddress,
      trackingNumber: null,
      notes: notes || null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      shippedAt: null,
      deliveredAt: null
    };

    // Add order to database
    database.orders.push(order);
    
    // Clear cart
    cart.items = [];
    cart.updatedAt = new Date().toISOString();
    
    saveDatabase(database);

    // Log order creation
    logger.logBusinessEvent('order_created', {
      orderId: order.id,
      userId: userId,
      productCount: order.products.length,
      total: order.pricing.total,
      paymentMethod: paymentMethod,
      requestId: req.requestId
    });

    res.status(201).json({
      message: 'Order created successfully',
      order: order
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Update order status (admin function)
router.patch('/:id/status', (req, res) => {
  try {
    const { id } = req.params;
    const { status, trackingNumber } = req.body;
    
    if (!status) {
      return res.status(400).json({
        error: 'Status is required'
      });
    }

    const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        error: 'Invalid status'
      });
    }

    const database = loadDatabase();
    const order = database.orders.find(order => order.id === id);
    
    if (!order) {
      return res.status(404).json({
        error: 'Order not found'
      });
    }

    const oldStatus = order.status;
    order.status = status;
    order.updatedAt = new Date().toISOString();

    // Set tracking number if provided
    if (trackingNumber) {
      order.trackingNumber = trackingNumber;
    }

    // Set timestamps based on status
    if (status === 'shipped' && !order.shippedAt) {
      order.shippedAt = new Date().toISOString();
    } else if (status === 'delivered' && !order.deliveredAt) {
      order.deliveredAt = new Date().toISOString();
    }

    saveDatabase(database);

    // Log status update
    logger.logBusinessEvent('order_status_updated', {
      orderId: id,
      oldStatus: oldStatus,
      newStatus: status,
      trackingNumber: trackingNumber,
      requestId: req.requestId,
      userId: req.session.userId
    });

    res.json({
      message: 'Order status updated successfully',
      order: order
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Cancel order
router.patch('/:id/cancel', (req, res) => {
  try {
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({
        error: 'Authentication required'
      });
    }

    const { id } = req.params;
    const { reason } = req.body;
    
    const database = loadDatabase();
    const order = database.orders.find(order => order.id === id && order.customerId === userId);
    
    if (!order) {
      return res.status(404).json({
        error: 'Order not found'
      });
    }

    if (order.status === 'cancelled') {
      return res.status(400).json({
        error: 'Order is already cancelled'
      });
    }

    if (order.status === 'delivered') {
      return res.status(400).json({
        error: 'Cannot cancel delivered order'
      });
    }

    order.status = 'cancelled';
    order.updatedAt = new Date().toISOString();
    order.cancellationReason = reason || 'Customer requested cancellation';
    order.cancelledAt = new Date().toISOString();

    saveDatabase(database);

    // Log order cancellation
    logger.logBusinessEvent('order_cancelled', {
      orderId: id,
      userId: userId,
      reason: reason,
      requestId: req.requestId
    });

    res.json({
      message: 'Order cancelled successfully',
      order: order
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

module.exports = router;
