import { useCallback } from 'react';
import axios from 'axios';

export const useAnalytics = () => {
  const trackEvent = useCallback(async (eventName, eventData = {}) => {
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
      console.error('Analytics tracking error:', error);
    }
  }, []);

  const trackPageView = useCallback(async (page, title) => {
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
  }, []);

  const trackProductView = useCallback((product) => {
    trackEvent('product_viewed', {
      productId: product.id,
      productName: product.name,
      category: product.category,
      price: product.price
    });
  }, [trackEvent]);

  const trackAddToCart = useCallback((product, quantity = 1) => {
    trackEvent('add_to_cart', {
      productId: product.id,
      productName: product.name,
      category: product.category,
      price: product.price,
      quantity
    });
  }, [trackEvent]);

  const trackRemoveFromCart = useCallback((product, quantity = 1) => {
    trackEvent('remove_from_cart', {
      productId: product.id,
      productName: product.name,
      category: product.category,
      price: product.price,
      quantity
    });
  }, [trackEvent]);

  const trackPurchase = useCallback((order) => {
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
  }, [trackEvent]);

  const trackBlogView = useCallback((post) => {
    trackEvent('blog_post_viewed', {
      postId: post.id,
      postTitle: post.title,
      category: post.category
    });
  }, [trackEvent]);

  const trackSearch = useCallback((query, resultsCount) => {
    trackEvent('search_performed', {
      query,
      resultsCount,
      searchType: 'products'
    });
  }, [trackEvent]);

  return {
    trackEvent,
    trackPageView,
    trackProductView,
    trackAddToCart,
    trackRemoveFromCart,
    trackPurchase,
    trackBlogView,
    trackSearch
  };
};
