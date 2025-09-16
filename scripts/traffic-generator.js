const axios = require('axios');
const faker = require('faker');

class TrafficGenerator {
  constructor(baseUrl = 'http://localhost:5000') {
    this.baseUrl = baseUrl;
    this.users = [];
    this.sessions = new Map();
    this.isRunning = false;
    this.stats = {
      requests: 0,
      errors: 0,
      users: 0,
      sessions: 0,
      searches: 0,
      pageViews: 0,
      cartActions: 0,
      userActions: 0,
      analyticsEvents: 0
    };
    this.searchQueries = [
      'wireless headphones', 'smart watch', 'laptop stand', 'phone case',
      'bluetooth speaker', 'gaming mouse', 'mechanical keyboard', 'monitor stand',
      'cable organizer', 'desk lamp', 'wireless charger', 'laptop bag',
      'gaming chair', 'standing desk', 'webcam', 'microphone', 'headset',
      'tablet stand', 'laptop sleeve', 'power bank', 'usb hub', 'hdmi cable',
      'ethernet cable', 'wifi router', 'smart home', 'security camera',
      'fitness tracker', 'smart scale', 'air purifier', 'humidifier',
      'coffee maker', 'blender', 'toaster', 'microwave', 'refrigerator',
      'washing machine', 'dryer', 'vacuum cleaner', 'iron', 'hair dryer',
      'electric toothbrush', 'razor', 'shampoo', 'conditioner', 'soap',
      'towel', 'bed sheet', 'pillow', 'blanket', 'curtain', 'rug',
      'lamp', 'candle', 'vase', 'picture frame', 'clock', 'mirror'
    ];
  }

  // Generate realistic user data
  generateUser() {
    return {
      firstName: faker.name.firstName(),
      lastName: faker.name.lastName(),
      email: faker.internet.email(),
      password: 'demo123',
      userAgent: faker.internet.userAgent(),
      preferences: {
        categories: faker.random.arrayElements([
          'Electronics', 'Clothing', 'Home & Garden', 'Sports', 'Books'
        ], faker.datatype.number({ min: 1, max: 3 }))
      }
    };
  }

  // Simulate user registration
  async registerUser() {
    try {
      const user = this.generateUser();
      const response = await axios.post(`${this.baseUrl}/api/auth/register`, user);
      
      if (response.data.user) {
        this.users.push({
          ...response.data.user,
          preferences: user.preferences,
          userAgent: user.userAgent
        });
        this.stats.users++;
        console.log(`✅ Registered user: ${user.email}`);
      }
      
      this.stats.requests++;
      return response.data;
    } catch (error) {
      this.stats.errors++;
      console.error(`❌ Registration failed: ${error.message}`);
    }
  }

  // Simulate user login
  async loginUser(user) {
    try {
      const response = await axios.post(`${this.baseUrl}/api/auth/login`, {
        email: user.email,
        password: 'demo123'
      }, {
        headers: {
          'User-Agent': user.userAgent
        },
        withCredentials: true
      });

      if (response.data.user) {
        this.sessions.set(user.id, {
          user: response.data.user,
          cookies: response.headers['set-cookie'],
          loginTime: new Date()
        });
        this.stats.sessions++;
        console.log(`🔐 User logged in: ${user.email}`);
      }

      this.stats.requests++;
      return response.data;
    } catch (error) {
      this.stats.errors++;
      console.error(`❌ Login failed for ${user.email}: ${error.message}`);
    }
  }

  // Simulate browsing products
  async browseProducts(user, session) {
    try {
      const categories = user.preferences.categories;
      const category = faker.random.arrayElement(categories);
      
      // Browse products by category
      const response = await axios.get(`${this.baseUrl}/api/products`, {
        params: {
          category: category,
          page: faker.datatype.number({ min: 1, max: 3 }),
          limit: faker.datatype.number({ min: 10, max: 20 }),
          sortBy: faker.random.arrayElement(['price', 'ratings.average', 'createdAt']),
          sortOrder: faker.random.arrayElement(['asc', 'desc'])
        },
        headers: {
          'User-Agent': user.userAgent,
          'Cookie': session.cookies?.join('; ')
        }
      });

      if (response.data.products) {
        console.log(`👀 ${user.email} browsed ${response.data.products.length} products in ${category}`);
        
        // View random product details
        if (response.data.products.length > 0) {
          const randomProduct = faker.random.arrayElement(response.data.products);
          await this.viewProduct(user, session, randomProduct.id);
        }
      }

      this.stats.requests++;
    } catch (error) {
      this.stats.errors++;
      console.error(`❌ Browse products failed: ${error.message}`);
    }
  }

  // Simulate viewing product details
  async viewProduct(user, session, productId) {
    try {
      const response = await axios.get(`${this.baseUrl}/api/products/${productId}`, {
        headers: {
          'User-Agent': user.userAgent,
          'Cookie': session.cookies?.join('; ')
        }
      });

      if (response.data.product) {
        console.log(`📱 ${user.email} viewed product: ${response.data.product.name}`);
        
        // 30% chance to add to cart
        if (Math.random() < 0.3) {
          await this.addToCart(user, session, productId);
        }
      }

      this.stats.requests++;
    } catch (error) {
      this.stats.errors++;
      console.error(`❌ View product failed: ${error.message}`);
    }
  }

  // Simulate adding to cart
  async addToCart(user, session, productId) {
    try {
      const response = await axios.post(`${this.baseUrl}/api/cart/items`, {
        productId: productId,
        quantity: faker.datatype.number({ min: 1, max: 3 })
      }, {
        headers: {
          'User-Agent': user.userAgent,
          'Cookie': session.cookies?.join('; ')
        }
      });

      if (response.data.cart) {
        console.log(`🛒 ${user.email} added item to cart`);
        
        // 20% chance to proceed to checkout
        if (Math.random() < 0.2) {
          await this.simulateCheckout(user, session);
        }
      }

      this.stats.requests++;
    } catch (error) {
      this.stats.errors++;
      console.error(`❌ Add to cart failed: ${error.message}`);
    }
  }

  // Simulate checkout process
  async simulateCheckout(user, session) {
    try {
      // Get cart first
      const cartResponse = await axios.get(`${this.baseUrl}/api/cart`, {
        headers: {
          'User-Agent': user.userAgent,
          'Cookie': session.cookies?.join('; ')
        }
      });

      if (cartResponse.data.cart && cartResponse.data.cart.items.length > 0) {
        // Simulate order creation
        const orderData = {
          shippingAddress: {
            firstName: user.firstName,
            lastName: user.lastName,
            address: faker.address.streetAddress(),
            city: faker.address.city(),
            state: faker.address.stateAbbr(),
            zipCode: faker.address.zipCode(),
            country: 'US'
          },
          billingAddress: {
            firstName: user.firstName,
            lastName: user.lastName,
            address: faker.address.streetAddress(),
            city: faker.address.city(),
            state: faker.address.stateAbbr(),
            zipCode: faker.address.zipCode(),
            country: 'US'
          },
          paymentMethod: 'credit_card',
          notes: faker.datatype.boolean() ? faker.lorem.sentence() : ''
        };

        const orderResponse = await axios.post(`${this.baseUrl}/api/orders`, orderData, {
          headers: {
            'User-Agent': user.userAgent,
            'Cookie': session.cookies?.join('; ')
          }
        });

        if (orderResponse.data.order) {
          console.log(`💳 ${user.email} completed order: $${orderResponse.data.order.pricing.total}`);
        }
      }

      this.stats.requests += 2; // Cart + Order requests
    } catch (error) {
      this.stats.errors++;
      console.error(`❌ Checkout failed: ${error.message}`);
    }
  }

  // Simulate reading blog posts
  async readBlog(user, session) {
    try {
      // Get blog posts
      const response = await axios.get(`${this.baseUrl}/api/blog`, {
        params: {
          page: faker.datatype.number({ min: 1, max: 3 }),
          limit: faker.datatype.number({ min: 5, max: 10 })
        },
        headers: {
          'User-Agent': user.userAgent,
          'Cookie': session.cookies?.join('; ')
        }
      });

      if (response.data.posts && response.data.posts.length > 0) {
        const randomPost = faker.random.arrayElement(response.data.posts);
        
        // View post details
        const postResponse = await axios.get(`${this.baseUrl}/api/blog/${randomPost.slug}`, {
          headers: {
            'User-Agent': user.userAgent,
            'Cookie': session.cookies?.join('; ')
          }
        });

        if (postResponse.data.post) {
          console.log(`📖 ${user.email} read blog post: ${postResponse.data.post.title}`);
          
          // 15% chance to leave a comment
          if (Math.random() < 0.15) {
            await this.leaveComment(user, session, randomPost.id);
          }
        }
      }

      this.stats.requests += 2; // List + View requests
    } catch (error) {
      this.stats.errors++;
      console.error(`❌ Read blog failed: ${error.message}`);
    }
  }

  // Simulate leaving blog comment
  async leaveComment(user, session, postId) {
    try {
      const commentData = {
        authorName: `${user.firstName} ${user.lastName}`,
        authorEmail: user.email,
        content: faker.lorem.paragraphs(faker.datatype.number({ min: 1, max: 3 }))
      };

      const response = await axios.post(`${this.baseUrl}/api/blog/${postId}/comments`, commentData, {
        headers: {
          'User-Agent': user.userAgent,
          'Cookie': session.cookies?.join('; ')
        }
      });

      if (response.data.comment) {
        console.log(`💬 ${user.email} left a comment on blog post`);
      }

      this.stats.requests++;
    } catch (error) {
      this.stats.errors++;
      console.error(`❌ Leave comment failed: ${error.message}`);
    }
  }

  // Simulate search functionality
  async performSearch(user, session) {
    try {
      const query = faker.random.arrayElement(this.searchQueries);
      const response = await axios.get(`${this.baseUrl}/api/search`, {
        params: {
          q: query,
          page: faker.datatype.number({ min: 1, max: 5 }),
          limit: faker.datatype.number({ min: 10, max: 20 }),
          category: faker.random.arrayElement(['Electronics', 'Clothing', 'Home & Garden', 'Sports', 'Books']),
          sortBy: faker.random.arrayElement(['relevance', 'price_asc', 'price_desc', 'rating', 'newest'])
        },
        headers: {
          'User-Agent': user.userAgent,
          'Cookie': session.cookies?.join('; ')
        }
      });

      if (response.data.results) {
        console.log(`🔍 ${user.email} searched for: "${query}" (${response.data.results.length} results)`);
        this.stats.searches++;
        
        // Track search analytics
        await this.trackAnalytics(user, session, 'search_performed', {
          query,
          resultsCount: response.data.results.length,
          filters: response.data.filters
        });
      }

      this.stats.requests++;
    } catch (error) {
      this.stats.errors++;
      console.error(`❌ Search failed: ${error.message}`);
    }
  }

  // Simulate analytics tracking
  async trackAnalytics(user, session, eventName, eventData = {}) {
    try {
      const analyticsData = {
        eventName,
        eventData: {
          ...eventData,
          userId: user.id,
          userEmail: user.email,
          timestamp: new Date().toISOString(),
          page: window.location?.pathname || '/unknown',
          referrer: faker.internet.url(),
          userAgent: user.userAgent
        }
      };

      await axios.post(`${this.baseUrl}/api/analytics/events`, analyticsData, {
        headers: {
          'User-Agent': user.userAgent,
          'Cookie': session.cookies?.join('; ')
        }
      });

      this.stats.analyticsEvents++;
    } catch (error) {
      // Analytics failures shouldn't stop the flow
      console.error(`❌ Analytics tracking failed: ${error.message}`);
    }
  }

  // Simulate page views
  async simulatePageView(user, session, page) {
    try {
      await this.trackAnalytics(user, session, 'page_view', {
        page,
        title: faker.lorem.words(3),
        referrer: faker.internet.url()
      });

      this.stats.pageViews++;
    } catch (error) {
      console.error(`❌ Page view tracking failed: ${error.message}`);
    }
  }

  // Simulate user actions
  async simulateUserAction(user, session) {
    try {
      const actions = [
        'profile_update',
        'password_change',
        'newsletter_signup',
        'wishlist_add',
        'wishlist_remove',
        'product_review',
        'rating_submitted',
        'feedback_submitted',
        'support_ticket_created',
        'preferences_updated'
      ];

      const action = faker.random.arrayElement(actions);
      await this.trackAnalytics(user, session, action, {
        action,
        timestamp: new Date().toISOString()
      });

      this.stats.userActions++;
    } catch (error) {
      console.error(`❌ User action tracking failed: ${error.message}`);
    }
  }

  // Simulate high-frequency API calls
  async simulateHighFrequencyCalls(user, session) {
    try {
      // Health check calls
      await axios.get(`${this.baseUrl}/health`, {
        headers: {
          'User-Agent': user.userAgent,
          'Cookie': session.cookies?.join('; ')
        }
      });

      // Analytics dashboard calls
      await axios.get(`${this.baseUrl}/api/analytics/dashboard`, {
        params: { range: faker.random.arrayElement(['1d', '7d', '30d']) },
        headers: {
          'User-Agent': user.userAgent,
          'Cookie': session.cookies?.join('; ')
        }
      });

      // Search suggestions
      await axios.get(`${this.baseUrl}/api/search/suggestions`, {
        params: { q: faker.random.arrayElement(this.searchQueries).substring(0, 3) },
        headers: {
          'User-Agent': user.userAgent,
          'Cookie': session.cookies?.join('; ')
        }
      });

      // Trending searches
      await axios.get(`${this.baseUrl}/api/search/trending`, {
        headers: {
          'User-Agent': user.userAgent,
          'Cookie': session.cookies?.join('; ')
        }
      });

      this.stats.requests += 4;
    } catch (error) {
      this.stats.errors++;
      console.error(`❌ High frequency calls failed: ${error.message}`);
    }
  }

  // Simulate user session
  async simulateUserSession(user) {
    const session = this.sessions.get(user.id);
    if (!session) return;

    const actions = [
      () => this.browseProducts(user, session),
      () => this.readBlog(user, session),
      () => this.performSearch(user, session),
      () => this.simulatePageView(user, session, faker.random.arrayElement(['/products', '/blog', '/search', '/analytics'])),
      () => this.simulateUserAction(user, session),
      () => this.simulateHighFrequencyCalls(user, session),
      () => this.browseProducts(user, session), // More likely to browse products
      () => this.viewProduct(user, session, faker.random.arrayElement(['product_1', 'product_2', 'product_3']))
    ];

    // Perform 5-15 actions per session for more log generation
    const actionCount = faker.datatype.number({ min: 5, max: 15 });
    
    for (let i = 0; i < actionCount; i++) {
      const action = faker.random.arrayElement(actions);
      await action();
      
      // Wait between actions (0.5-3 seconds for faster generation)
      await new Promise(resolve => setTimeout(resolve, faker.datatype.number({ min: 500, max: 3000 })));
      
      if (!this.isRunning) break;
    }
  }

  // Generate initial users
  async generateInitialUsers(count = 10) {
    console.log(`🚀 Generating ${count} initial users...`);
    
    for (let i = 0; i < count; i++) {
      await this.registerUser();
      await new Promise(resolve => setTimeout(resolve, 100)); // Small delay
    }
    
    console.log(`✅ Generated ${this.users.length} users`);
  }

  // Start traffic simulation
  async start(options = {}) {
    const {
      userCount = 50, // Increased default users
      sessionDuration = 300000, // 5 minutes
      newUserRate = 0.2, // 20% chance of new user per cycle
      activeUserRate = 0.6 // 60% of users active at any time
    } = options;

    console.log('🎯 Starting traffic generation...');
    this.isRunning = true;

    // Generate initial users
    await this.generateInitialUsers(userCount);

    // Main simulation loop
    while (this.isRunning) {
      try {
        // Maybe register a new user
        if (Math.random() < newUserRate) {
          await this.registerUser();
        }

        // Activate random users
        const activeUserCount = Math.floor(this.users.length * activeUserRate);
        const activeUsers = faker.random.arrayElements(this.users, activeUserCount);

        // Login users and start sessions
        const sessionPromises = activeUsers.map(async (user) => {
          if (!this.sessions.has(user.id)) {
            await this.loginUser(user);
          }
          
          if (this.sessions.has(user.id)) {
            return this.simulateUserSession(user);
          }
        });

        await Promise.all(sessionPromises.filter(Boolean));

        // Print stats
        this.printStats();

        // Wait before next cycle (reduced for more frequent generation)
        await new Promise(resolve => setTimeout(resolve, 5000)); // 5 seconds

      } catch (error) {
        console.error('❌ Traffic generation error:', error.message);
        await new Promise(resolve => setTimeout(resolve, 5000));
      }
    }
  }

  // Stop traffic simulation
  stop() {
    console.log('🛑 Stopping traffic generation...');
    this.isRunning = false;
  }

  // Print statistics
  printStats() {
    console.log('\n📊 Traffic Statistics:');
    console.log(`Users: ${this.stats.users}`);
    console.log(`Active Sessions: ${this.sessions.size}`);
    console.log(`Total Requests: ${this.stats.requests}`);
    console.log(`Searches: ${this.stats.searches}`);
    console.log(`Page Views: ${this.stats.pageViews}`);
    console.log(`Cart Actions: ${this.stats.cartActions}`);
    console.log(`User Actions: ${this.stats.userActions}`);
    console.log(`Analytics Events: ${this.stats.analyticsEvents}`);
    console.log(`Errors: ${this.stats.errors}`);
    console.log(`Error Rate: ${((this.stats.errors / this.stats.requests) * 100).toFixed(2)}%`);
    console.log(`Log Generation Rate: ${(this.stats.requests + this.stats.analyticsEvents) / 60} logs/min`);
    console.log('─'.repeat(50));
  }
}

// CLI usage
if (require.main === module) {
  const generator = new TrafficGenerator();
  
  // Handle graceful shutdown
  process.on('SIGINT', () => {
    generator.stop();
    process.exit(0);
  });

  // Start with options from command line args
  const options = {
    userCount: parseInt(process.argv[2]) || 10,
    newUserRate: parseFloat(process.argv[3]) || 0.1,
    activeUserRate: parseFloat(process.argv[4]) || 0.3
  };

  generator.start(options);
}

module.exports = TrafficGenerator;
