const express = require('express');
const { loadDatabase, saveDatabase } = require('../database/init');
const logger = require('../utils/logger');

const router = express.Router();

// Get all blog posts with filtering and pagination
router.get('/', (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      category,
      search,
      status = 'published',
      sortBy = 'publishedAt',
      sortOrder = 'desc',
      featured
    } = req.query;

    const database = loadDatabase();
    let posts = [...database.blogPosts];

    // Filter by status
    posts = posts.filter(post => post.status === status);

    // Filter by category
    if (category) {
      posts = posts.filter(post => 
        post.category.toLowerCase() === category.toLowerCase()
      );
    }

    // Filter by search term
    if (search) {
      const searchTerm = search.toLowerCase();
      posts = posts.filter(post =>
        post.title.toLowerCase().includes(searchTerm) ||
        post.excerpt.toLowerCase().includes(searchTerm) ||
        post.tags.some(tag => tag.toLowerCase().includes(searchTerm))
      );
    }

    // Filter by featured status
    if (featured !== undefined) {
      const featuredFilter = featured === 'true';
      posts = posts.filter(post => post.isFeatured === featuredFilter);
    }

    // Sort posts
    posts.sort((a, b) => {
      let aValue = a[sortBy];
      let bValue = b[sortBy];

      if (sortBy === 'views' || sortBy === 'likes' || sortBy === 'comments') {
        aValue = parseInt(aValue);
        bValue = parseInt(bValue);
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
    const paginatedPosts = posts.slice(startIndex, endIndex);

    // Calculate pagination info
    const totalPosts = posts.length;
    const totalPages = Math.ceil(totalPosts / parseInt(limit));
    const hasNextPage = parseInt(page) < totalPages;
    const hasPrevPage = parseInt(page) > 1;

    res.json({
      posts: paginatedPosts,
      pagination: {
        currentPage: parseInt(page),
        totalPages,
        totalPosts,
        hasNextPage,
        hasPrevPage,
        limit: parseInt(limit)
      }
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Get single blog post by ID or slug
router.get('/:identifier', (req, res) => {
  try {
    const { identifier } = req.params;
    const database = loadDatabase();
    
    const post = database.blogPosts.find(post => 
      post.id === identifier || post.slug === identifier
    );
    
    if (!post) {
      return res.status(404).json({
        error: 'Blog post not found'
      });
    }

    // Increment view count
    post.views += 1;
    saveDatabase(database);

    // Log post view
    logger.logBusinessEvent('blog_post_viewed', {
      postId: post.id,
      postTitle: post.title,
      category: post.category,
      views: post.views,
      requestId: req.requestId,
      userId: req.session.userId
    });

    res.json({
      post
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Get blog categories
router.get('/categories/list', (req, res) => {
  try {
    const database = loadDatabase();
    const categories = [...new Set(database.blogPosts.map(post => post.category))];
    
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

// Get featured posts
router.get('/featured/list', (req, res) => {
  try {
    const { limit = 5 } = req.query;
    const database = loadDatabase();
    
    const featuredPosts = database.blogPosts
      .filter(post => post.isFeatured && post.status === 'published')
      .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))
      .slice(0, parseInt(limit));

    res.json({
      posts: featuredPosts
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Get comments for a blog post
router.get('/:id/comments', (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 20 } = req.query;
    
    const database = loadDatabase();
    const post = database.blogPosts.find(post => post.id === id);
    
    if (!post) {
      return res.status(404).json({
        error: 'Blog post not found'
      });
    }

    const comments = database.comments
      .filter(comment => comment.postId === id && comment.isApproved)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // Pagination
    const startIndex = (parseInt(page) - 1) * parseInt(limit);
    const endIndex = startIndex + parseInt(limit);
    const paginatedComments = comments.slice(startIndex, endIndex);

    res.json({
      comments: paginatedComments,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(comments.length / parseInt(limit)),
        totalComments: comments.length
      }
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Add comment to blog post
router.post('/:id/comments', (req, res) => {
  try {
    const { id } = req.params;
    const { content, authorName, authorEmail } = req.body;
    
    if (!content || !authorName || !authorEmail) {
      return res.status(400).json({
        error: 'Content, author name, and email are required'
      });
    }

    const database = loadDatabase();
    const post = database.blogPosts.find(post => post.id === id);
    
    if (!post) {
      return res.status(404).json({
        error: 'Blog post not found'
      });
    }

    const newComment = {
      id: `comment_${id}_${Date.now()}`,
      postId: id,
      author: {
        name: authorName,
        email: authorEmail,
        avatar: `https://ui-avatars.com/api/?name=${authorName}&background=random`
      },
      content: content.trim(),
      createdAt: new Date().toISOString(),
      isApproved: false, // Comments need approval
      likes: 0
    };

    database.comments.push(newComment);
    saveDatabase(database);

    // Log comment creation
    logger.logBusinessEvent('blog_comment_created', {
      postId: id,
      commentId: newComment.id,
      authorName: authorName,
      requestId: req.requestId
    });

    res.status(201).json({
      message: 'Comment submitted for approval',
      comment: newComment
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

module.exports = router;
