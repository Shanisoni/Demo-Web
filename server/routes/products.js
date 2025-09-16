const express = require('express');
const { loadDatabase } = require('../database/init');
const logger = require('../utils/logger');

const router = express.Router();

// Get all products with filtering and pagination
router.get('/', (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      category,
      search,
      minPrice,
      maxPrice,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      inStock,
      featured
    } = req.query;

    const database = loadDatabase();
    let products = [...database.products];

    // Filter by category
    if (category) {
      products = products.filter(product => 
        product.category.toLowerCase() === category.toLowerCase()
      );
    }

    // Filter by search term
    if (search) {
      const searchTerm = search.toLowerCase();
      products = products.filter(product =>
        product.name.toLowerCase().includes(searchTerm) ||
        product.description.toLowerCase().includes(searchTerm) ||
        product.tags.some(tag => tag.toLowerCase().includes(searchTerm))
      );
    }

    // Filter by price range
    if (minPrice) {
      products = products.filter(product => product.price >= parseFloat(minPrice));
    }
    if (maxPrice) {
      products = products.filter(product => product.price <= parseFloat(maxPrice));
    }

    // Filter by stock status
    if (inStock !== undefined) {
      const inStockFilter = inStock === 'true';
      products = products.filter(product => product.inventory.inStock === inStockFilter);
    }

    // Filter by featured status
    if (featured !== undefined) {
      const featuredFilter = featured === 'true';
      products = products.filter(product => product.isFeatured === featuredFilter);
    }

    // Sort products
    products.sort((a, b) => {
      let aValue = a[sortBy];
      let bValue = b[sortBy];

      if (sortBy === 'price') {
        aValue = parseFloat(aValue);
        bValue = parseFloat(bValue);
      } else if (sortBy === 'ratings.average') {
        aValue = a.ratings.average;
        bValue = b.ratings.average;
      }

      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    // Pagination
    const startIndex = (parseInt(page) - 1) * parseInt(limit);
    const endIndex = startIndex + parseInt(limit);
    const paginatedProducts = products.slice(startIndex, endIndex);

    // Calculate pagination info
    const totalProducts = products.length;
    const totalPages = Math.ceil(totalProducts / parseInt(limit));
    const hasNextPage = parseInt(page) < totalPages;
    const hasPrevPage = parseInt(page) > 1;

    // Log product search
    logger.logBusinessEvent('products_searched', {
      searchTerm: search,
      category: category,
      filters: {
        minPrice,
        maxPrice,
        inStock,
        featured
      },
      resultsCount: paginatedProducts.length,
      totalResults: totalProducts,
      page: parseInt(page),
      requestId: req.requestId
    });

    res.json({
      products: paginatedProducts,
      pagination: {
        currentPage: parseInt(page),
        totalPages,
        totalProducts,
        hasNextPage,
        hasPrevPage,
        limit: parseInt(limit)
      },
      filters: {
        category,
        search,
        minPrice,
        maxPrice,
        inStock,
        featured,
        sortBy,
        sortOrder
      }
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Get single product by ID
router.get('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const database = loadDatabase();
    
    const product = database.products.find(product => product.id === id);
    if (!product) {
      return res.status(404).json({
        error: 'Product not found'
      });
    }

    // Log product view
    logger.logBusinessEvent('product_viewed', {
      productId: id,
      productName: product.name,
      category: product.category,
      price: product.price,
      requestId: req.requestId,
      userId: req.session.userId
    });

    res.json({
      product
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Get product categories
router.get('/categories/list', (req, res) => {
  try {
    const database = loadDatabase();
    const categories = [...new Set(database.products.map(product => product.category))];
    
    res.json({
      categories: categories.sort()
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Get featured products
router.get('/featured/list', (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const database = loadDatabase();
    
    const featuredProducts = database.products
      .filter(product => product.isFeatured && product.isActive)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, parseInt(limit));

    res.json({
      products: featuredProducts
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Get related products
router.get('/:id/related', (req, res) => {
  try {
    const { id } = req.params;
    const { limit = 5 } = req.query;
    const database = loadDatabase();
    
    const product = database.products.find(product => product.id === id);
    if (!product) {
      return res.status(404).json({
        error: 'Product not found'
      });
    }

    // Find related products by category
    const relatedProducts = database.products
      .filter(p => 
        p.id !== id && 
        p.category === product.category && 
        p.isActive
      )
      .sort((a, b) => b.ratings.average - a.ratings.average)
      .slice(0, parseInt(limit));

    res.json({
      products: relatedProducts
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Search products with suggestions
router.get('/search/suggestions', (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.length < 2) {
      return res.json({
        suggestions: []
      });
    }

    const database = loadDatabase();
    const searchTerm = q.toLowerCase();
    
    const suggestions = database.products
      .filter(product => 
        product.name.toLowerCase().includes(searchTerm) ||
        product.tags.some(tag => tag.toLowerCase().includes(searchTerm))
      )
      .slice(0, 10)
      .map(product => ({
        id: product.id,
        name: product.name,
        category: product.category,
        price: product.price,
        thumbnail: product.thumbnail
      }));

    // Log search suggestions
    logger.logBusinessEvent('search_suggestions_requested', {
      query: q,
      suggestionsCount: suggestions.length,
      requestId: req.requestId
    });

    res.json({
      suggestions
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Update product inventory (admin function)
router.patch('/:id/inventory', (req, res) => {
  try {
    const { id } = req.params;
    const { quantity, inStock } = req.body;
    
    const database = loadDatabase();
    const product = database.products.find(product => product.id === id);
    
    if (!product) {
      return res.status(404).json({
        error: 'Product not found'
      });
    }

    // Update inventory
    if (quantity !== undefined) {
      product.inventory.quantity = parseInt(quantity);
      product.inventory.inStock = parseInt(quantity) > 0;
    }
    
    if (inStock !== undefined) {
      product.inventory.inStock = Boolean(inStock);
    }

    product.updatedAt = new Date().toISOString();
    saveDatabase(database);

    // Log inventory update
    logger.logBusinessEvent('product_inventory_updated', {
      productId: id,
      productName: product.name,
      newQuantity: product.inventory.quantity,
      newInStock: product.inventory.inStock,
      requestId: req.requestId,
      userId: req.session.userId
    });

    res.json({
      message: 'Inventory updated successfully',
      product: {
        id: product.id,
        name: product.name,
        inventory: product.inventory
      }
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

module.exports = router;
