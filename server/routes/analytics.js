const express = require('express');
const { loadDatabase } = require('../database/init');
const logger = require('../utils/logger');

const router = express.Router();

// Track page view
router.post('/track', (req, res) => {
  try {
    const {
      page,
      title,
      referrer,
      userAgent,
      screenResolution,
      viewportSize,
      timestamp
    } = req.body;

    // Log page view
    logger.logBusinessEvent('page_viewed', {
      page: page,
      title: title,
      referrer: referrer,
      userAgent: userAgent,
      screenResolution: screenResolution,
      viewportSize: viewportSize,
      timestamp: timestamp || new Date().toISOString(),
      userId: req.session.userId,
      requestId: req.requestId,
      ip: req.ip
    });

    res.json({
      message: 'Page view tracked successfully'
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Track custom event
router.post('/events', (req, res) => {
  try {
    const {
      eventName,
      eventData,
      timestamp
    } = req.body;

    if (!eventName) {
      return res.status(400).json({
        error: 'Event name is required'
      });
    }

    // Log custom event
    logger.logBusinessEvent('custom_event', {
      eventName: eventName,
      eventData: eventData || {},
      timestamp: timestamp || new Date().toISOString(),
      userId: req.session.userId,
      requestId: req.requestId,
      ip: req.ip
    });

    res.json({
      message: 'Event tracked successfully'
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Get analytics dashboard data
router.get('/dashboard', (req, res) => {
  try {
    const database = loadDatabase();
    
    // Calculate basic analytics
    const totalUsers = database.users.length;
    const activeUsers = database.users.filter(user => user.isActive).length;
    const totalProducts = database.products.length;
    const totalOrders = database.orders.length;
    const totalRevenue = database.orders.reduce((sum, order) => sum + order.pricing.total, 0);
    const totalBlogPosts = database.blogPosts.length;
    const publishedPosts = database.blogPosts.filter(post => post.status === 'published').length;

    // Recent orders
    const recentOrders = database.orders
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 10);

    // Top products by orders
    const productOrderCounts = {};
    database.orders.forEach(order => {
      order.products.forEach(product => {
        productOrderCounts[product.productId] = (productOrderCounts[product.productId] || 0) + product.quantity;
      });
    });

    const topProducts = Object.entries(productOrderCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([productId, count]) => {
        const product = database.products.find(p => p.id === productId);
        return {
          productId,
          name: product?.name || 'Unknown Product',
          orderCount: count
        };
      });

    // Order status distribution
    const orderStatusCounts = database.orders.reduce((acc, order) => {
      acc[order.status] = (acc[order.status] || 0) + 1;
      return acc;
    }, {});

    // Blog post categories
    const blogCategoryCounts = database.blogPosts.reduce((acc, post) => {
      acc[post.category] = (acc[post.category] || 0) + 1;
      return acc;
    }, {});

    res.json({
      overview: {
        totalUsers,
        activeUsers,
        totalProducts,
        totalOrders,
        totalRevenue: parseFloat(totalRevenue.toFixed(2)),
        totalBlogPosts,
        publishedPosts
      },
      recentOrders: recentOrders,
      topProducts: topProducts,
      orderStatusDistribution: orderStatusCounts,
      blogCategoryDistribution: blogCategoryCounts
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Get sales analytics
router.get('/sales', (req, res) => {
  try {
    const { period = '30d' } = req.query;
    const database = loadDatabase();
    
    let startDate;
    const now = new Date();
    
    switch (period) {
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    // Filter orders by period
    const periodOrders = database.orders.filter(order => 
      new Date(order.createdAt) >= startDate
    );

    // Calculate sales metrics
    const totalSales = periodOrders.reduce((sum, order) => sum + order.pricing.total, 0);
    const averageOrderValue = periodOrders.length > 0 ? totalSales / periodOrders.length : 0;
    const totalOrders = periodOrders.length;

    // Daily sales data
    const dailySales = {};
    periodOrders.forEach(order => {
      const date = order.createdAt.split('T')[0];
      dailySales[date] = (dailySales[date] || 0) + order.pricing.total;
    });

    // Convert to array and sort by date
    const dailySalesArray = Object.entries(dailySales)
      .map(([date, sales]) => ({ date, sales }))
      .sort((a, b) => new Date(a.date) - new Date(b.date));

    res.json({
      period: period,
      totalSales: parseFloat(totalSales.toFixed(2)),
      averageOrderValue: parseFloat(averageOrderValue.toFixed(2)),
      totalOrders: totalOrders,
      dailySales: dailySalesArray
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

module.exports = router;
