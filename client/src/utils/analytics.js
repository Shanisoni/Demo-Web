import axios from 'axios';

// Track page view
export const trackPageView = async (page, title) => {
  try {
    await axios.post('/api/analytics/track', {
      page,
      title,
      referrer: document.referrer,
      userAgent: navigator.userAgent,
      screenResolution: `${window.screen.width}x${window.screen.height}`,
      viewportSize: `${window.innerWidth}x${window.innerHeight}`,
      timestamp: new Date().toISOString()
    }, {
      withCredentials: true
    });
  } catch (error) {
    console.error('Page view tracking error:', error);
  }
};

// Track custom event
export const trackEvent = async (eventName, eventData = {}) => {
  try {
    await axios.post('/api/analytics/events', {
      eventName,
      eventData: {
        ...eventData,
        timestamp: new Date().toISOString(),
        url: window.location.href,
        pathname: window.location.pathname,
        userAgent: navigator.userAgent,
        screenResolution: `${window.screen.width}x${window.screen.height}`,
        viewportSize: `${window.innerWidth}x${window.innerHeight}`
      }
    }, {
      withCredentials: true
    });
  } catch (error) {
    console.error('Event tracking error:', error);
  }
};

// Track product interactions
export const trackProductView = (product) => {
  trackEvent('product_viewed', {
    productId: product.id,
    productName: product.name,
    category: product.category,
    price: product.price
  });
};

export const trackAddToCart = (product, quantity = 1) => {
  trackEvent('add_to_cart', {
    productId: product.id,
    productName: product.name,
    category: product.category,
    price: product.price,
    quantity
  });
};

export const trackRemoveFromCart = (product, quantity = 1) => {
  trackEvent('remove_from_cart', {
    productId: product.id,
    productName: product.name,
    category: product.category,
    price: product.price,
    quantity
  });
};

// Track e-commerce events
export const trackPurchase = (order) => {
  trackEvent('purchase', {
    orderId: order.id,
    total: order.pricing.total,
    productCount: order.products.length,
    products: order.products.map(p => ({
      productId: p.productId,
      name: p.name,
      price: p.price,
      quantity: p.quantity
    }))
  });
};

export const trackCheckoutStarted = (cart) => {
  trackEvent('checkout_started', {
    cartValue: cart.pricing?.total || 0,
    itemCount: cart.items?.length || 0
  });
};

// Track blog interactions
export const trackBlogView = (post) => {
  trackEvent('blog_post_viewed', {
    postId: post.id,
    postTitle: post.title,
    category: post.category
  });
};

// Track search
export const trackSearch = (query, resultsCount, searchType = 'products') => {
  trackEvent('search_performed', {
    query,
    resultsCount,
    searchType
  });
};

// Track user interactions
export const trackButtonClick = (buttonName, location) => {
  trackEvent('button_clicked', {
    buttonName,
    location,
    page: window.location.pathname
  });
};

export const trackFormSubmission = (formName, success = true) => {
  trackEvent('form_submitted', {
    formName,
    success,
    page: window.location.pathname
  });
};

// Track errors
export const trackError = (error, context = {}) => {
  trackEvent('error_occurred', {
    errorMessage: error.message,
    errorStack: error.stack,
    context,
    page: window.location.pathname
  });
};

// Track performance
export const trackPerformance = (metricName, value, unit = 'ms') => {
  trackEvent('performance_metric', {
    metricName,
    value,
    unit,
    page: window.location.pathname
  });
};
