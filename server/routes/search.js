const express = require('express');
const router = express.Router();
const { loadDatabase } = require('../database/init');
const vercelLogger = require('../utils/vercelLogger');

// Search products
router.get('/', async (req, res) => {
  try {
    const { q, page = 1, limit = 20, category, priceMin, priceMax, rating, sortBy = 'relevance' } = req.query;
    
    if (!q) {
      return res.status(400).json({ error: 'Search query is required' });
    }

    const database = loadDatabase();
    let products = [...database.products];

    // Filter by search query
    const searchQuery = q.toLowerCase();
    products = products.filter(product => 
      product.name.toLowerCase().includes(searchQuery) ||
      product.description.toLowerCase().includes(searchQuery) ||
      product.tags.some(tag => tag.toLowerCase().includes(searchQuery)) ||
      product.category.toLowerCase().includes(searchQuery) ||
      product.brand.toLowerCase().includes(searchQuery)
    );

    // Apply filters
    if (category) {
      products = products.filter(product => product.category === category);
    }

    if (priceMin) {
      products = products.filter(product => product.price >= parseFloat(priceMin));
    }

    if (priceMax) {
      products = products.filter(product => product.price <= parseFloat(priceMax));
    }

    if (rating) {
      products = products.filter(product => product.ratings.average >= parseFloat(rating));
    }

    // Sort results
    switch (sortBy) {
      case 'price_asc':
        products.sort((a, b) => a.price - b.price);
        break;
      case 'price_desc':
        products.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        products.sort((a, b) => b.ratings.average - a.ratings.average);
        break;
      case 'newest':
        products.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        break;
      case 'relevance':
      default:
        // Sort by relevance (exact matches first, then partial matches)
        products.sort((a, b) => {
          const aExact = a.name.toLowerCase() === searchQuery ? 1 : 0;
          const bExact = b.name.toLowerCase() === searchQuery ? 1 : 0;
          if (aExact !== bExact) return bExact - aExact;
          
          const aStartsWith = a.name.toLowerCase().startsWith(searchQuery) ? 1 : 0;
          const bStartsWith = b.name.toLowerCase().startsWith(searchQuery) ? 1 : 0;
          if (aStartsWith !== bStartsWith) return bStartsWith - aStartsWith;
          
          return b.ratings.average - a.ratings.average;
        });
        break;
    }

    // Pagination
    const total = products.length;
    const totalPages = Math.ceil(total / limit);
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + parseInt(limit);
    const paginatedProducts = products.slice(startIndex, endIndex);

    // Log search event
    vercelLogger.logBusinessEvent('search_performed', {
      query: q,
      resultsCount: paginatedProducts.length,
      totalResults: total,
      filters: { category, priceMin, priceMax, rating, sortBy },
      page: parseInt(page),
      limit: parseInt(limit)
    });

    res.json({
      results: paginatedProducts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages
      },
      query: q,
      filters: { category, priceMin, priceMax, rating, sortBy }
    });

  } catch (error) {
    vercelLogger.logError(error, req);
    res.status(500).json({ error: 'Search failed' });
  }
});

// Get search suggestions
router.get('/suggestions', async (req, res) => {
  try {
    const { q = '' } = req.query;
    const database = loadDatabase();
    
    // Generate suggestions based on products, categories, and brands
    const suggestions = new Set();
    
    // Add product names
    database.products.forEach(product => {
      if (product.name.toLowerCase().includes(q.toLowerCase())) {
        suggestions.add(product.name);
      }
    });
    
    // Add categories
    database.categories.forEach(category => {
      if (category.toLowerCase().includes(q.toLowerCase())) {
        suggestions.add(category);
      }
    });
    
    // Add brands
    database.products.forEach(product => {
      if (product.brand.toLowerCase().includes(q.toLowerCase())) {
        suggestions.add(product.brand);
      }
    });
    
    // Add common search terms
    const commonTerms = [
      'wireless', 'bluetooth', 'smart', 'premium', 'professional',
      'gaming', 'office', 'home', 'outdoor', 'indoor', 'portable',
      'rechargeable', 'waterproof', 'durable', 'lightweight', 'compact'
    ];
    
    commonTerms.forEach(term => {
      if (term.toLowerCase().includes(q.toLowerCase())) {
        suggestions.add(term);
      }
    });
    
    const suggestionsArray = Array.from(suggestions).slice(0, 10);
    
    // Log suggestions request
    vercelLogger.logBusinessEvent('search_suggestions_requested', {
      query: q,
      suggestionsCount: suggestionsArray.length
    });
    
    res.json({ suggestions: suggestionsArray });
    
  } catch (error) {
    vercelLogger.logError(error, req);
    res.status(500).json({ error: 'Failed to get suggestions' });
  }
});

// Get trending searches
router.get('/trending', async (req, res) => {
  try {
    // Generate trending searches based on popular products and categories
    const trending = [
      'wireless headphones',
      'smart watch',
      'laptop stand',
      'phone case',
      'bluetooth speaker',
      'gaming mouse',
      'mechanical keyboard',
      'monitor stand',
      'cable organizer',
      'desk lamp'
    ];
    
    // Log trending request
    vercelLogger.logBusinessEvent('trending_searches_requested', {
      trendingCount: trending.length
    });
    
    res.json({ trending });
    
  } catch (error) {
    vercelLogger.logError(error, req);
    res.status(500).json({ error: 'Failed to get trending searches' });
  }
});

// Get search analytics
router.get('/analytics', async (req, res) => {
  try {
    const { range = '7d' } = req.query;
    
    // Generate search analytics data
    const analytics = {
      totalSearches: Math.floor(Math.random() * 10000) + 5000,
      uniqueQueries: Math.floor(Math.random() * 2000) + 1000,
      avgResultsPerSearch: Math.floor(Math.random() * 50) + 20,
      topQueries: [
        { query: 'wireless headphones', count: 245, conversionRate: 12.5 },
        { query: 'smart watch', count: 189, conversionRate: 15.2 },
        { query: 'laptop stand', count: 156, conversionRate: 8.7 },
        { query: 'phone case', count: 134, conversionRate: 22.1 },
        { query: 'bluetooth speaker', count: 98, conversionRate: 18.3 }
      ],
      searchTrends: {
        daily: Array.from({ length: 7 }, (_, i) => ({
          date: new Date(Date.now() - (6 - i) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          searches: Math.floor(Math.random() * 500) + 200
        })),
        hourly: Array.from({ length: 24 }, (_, i) => ({
          hour: i,
          searches: Math.floor(Math.random() * 50) + 10
        }))
      },
      conversionMetrics: {
        searchToView: 45.2,
        viewToCart: 12.8,
        cartToPurchase: 8.5,
        searchToPurchase: 4.9
      }
    };
    
    // Log analytics request
    vercelLogger.logBusinessEvent('search_analytics_requested', {
      range,
      dataPoints: Object.keys(analytics).length
    });
    
    res.json(analytics);
    
  } catch (error) {
    vercelLogger.logError(error, req);
    res.status(500).json({ error: 'Failed to get search analytics' });
  }
});

// Track search click
router.post('/click', async (req, res) => {
  try {
    const { query, productId, position, resultType = 'product' } = req.body;
    
    // Log search click
    vercelLogger.logBusinessEvent('search_result_clicked', {
      query,
      productId,
      position,
      resultType,
      timestamp: new Date().toISOString()
    });
    
    res.json({ success: true });
    
  } catch (error) {
    vercelLogger.logError(error, req);
    res.status(500).json({ error: 'Failed to track search click' });
  }
});

// Track search impression
router.post('/impression', async (req, res) => {
  try {
    const { query, results, position, resultType = 'product' } = req.body;
    
    // Log search impression
    vercelLogger.logBusinessEvent('search_result_impression', {
      query,
      resultsCount: results.length,
      position,
      resultType,
      timestamp: new Date().toISOString()
    });
    
    res.json({ success: true });
    
  } catch (error) {
    vercelLogger.logError(error, req);
    res.status(500).json({ error: 'Failed to track search impression' });
  }
});

module.exports = router;

