const fs = require('fs');
const path = require('path');
const faker = require('faker');
const logger = require('../utils/logger');

// Create data directory if it doesn't exist
const dataDir = path.join(__dirname, '../../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Generate mock data
function generateMockData() {
  const products = [];
  const blogPosts = [];
  const users = [];
  const categories = [
    'Electronics', 'Clothing', 'Home & Garden', 'Sports', 'Books', 
    'Beauty', 'Toys', 'Automotive', 'Health', 'Food & Beverage'
  ];
  
  const blogCategories = [
    'Technology', 'Lifestyle', 'Business', 'Health', 'Travel', 
    'Food', 'Fashion', 'Entertainment', 'Education', 'News'
  ];

  // Generate 200+ users for more realistic data
  for (let i = 0; i < 200; i++) {
    users.push({
      id: `user_${i + 1}`,
      email: faker.internet.email(),
      firstName: faker.name.firstName(),
      lastName: faker.name.lastName(),
      avatar: faker.image.avatar(),
      phone: faker.phone.phoneNumber(),
      address: {
        street: faker.address.streetAddress(),
        city: faker.address.city(),
        state: faker.address.state(),
        zipCode: faker.address.zipCode(),
        country: faker.address.country()
      },
      preferences: {
        newsletter: faker.datatype.boolean(),
        notifications: faker.datatype.boolean(),
        theme: faker.random.arrayElement(['light', 'dark'])
      },
      createdAt: faker.date.past(2),
      lastLoginAt: faker.date.recent(30),
      isActive: faker.datatype.boolean(0.9)
    });
  }

  // Realistic tech product data
  const techProducts = [
    // Smartphones
    { name: "iPhone 15 Pro Max", category: "Electronics", subcategory: "Smartphones", brand: "Apple", price: 1199, description: "The most advanced iPhone with titanium design, A17 Pro chip, and Pro camera system." },
    { name: "Samsung Galaxy S24 Ultra", category: "Electronics", subcategory: "Smartphones", brand: "Samsung", price: 1299, description: "Premium Android smartphone with S Pen, 200MP camera, and AI-powered features." },
    { name: "Google Pixel 8 Pro", category: "Electronics", subcategory: "Smartphones", brand: "Google", price: 999, description: "Pure Android experience with advanced AI capabilities and exceptional camera performance." },
    
    // Laptops
    { name: "MacBook Pro 16-inch M3 Max", category: "Electronics", subcategory: "Laptops", brand: "Apple", price: 3499, description: "Professional laptop with M3 Max chip, Liquid Retina XDR display, and all-day battery life." },
    { name: "Dell XPS 15", category: "Electronics", subcategory: "Laptops", brand: "Dell", price: 1999, description: "Premium Windows laptop with 4K OLED display and powerful Intel Core i7 processor." },
    { name: "ASUS ROG Strix G15", category: "Electronics", subcategory: "Laptops", brand: "ASUS", price: 1299, description: "Gaming laptop with RTX 4060 graphics, AMD Ryzen 7 processor, and 144Hz display." },
    
    // Headphones
    { name: "Sony WH-1000XM5", category: "Electronics", subcategory: "Audio", brand: "Sony", price: 399, description: "Industry-leading noise canceling headphones with 30-hour battery life and crystal clear sound." },
    { name: "AirPods Pro 2nd Gen", category: "Electronics", subcategory: "Audio", brand: "Apple", price: 249, description: "Wireless earbuds with active noise cancellation and spatial audio." },
    { name: "Bose QuietComfort 45", category: "Electronics", subcategory: "Audio", brand: "Bose", price: 329, description: "Premium noise-canceling headphones with world-class comfort and sound quality." },
    
    // Smart Watches
    { name: "Apple Watch Series 9", category: "Electronics", subcategory: "Wearables", brand: "Apple", price: 399, description: "Advanced smartwatch with health monitoring, GPS, and cellular connectivity." },
    { name: "Samsung Galaxy Watch 6 Classic", category: "Electronics", subcategory: "Wearables", brand: "Samsung", price: 349, description: "Premium smartwatch with rotating bezel, health tracking, and long battery life." },
    
    // Gaming
    { name: "PlayStation 5", category: "Electronics", subcategory: "Gaming", brand: "Sony", price: 499, description: "Next-generation gaming console with 4K gaming, ray tracing, and ultra-fast SSD." },
    { name: "Xbox Series X", category: "Electronics", subcategory: "Gaming", brand: "Microsoft", price: 499, description: "Most powerful Xbox console with 4K gaming, 120fps, and Game Pass." },
    { name: "Nintendo Switch OLED", category: "Electronics", subcategory: "Gaming", brand: "Nintendo", price: 349, description: "Handheld gaming console with vibrant OLED display and versatile play modes." },
    
    // Home & Garden
    { name: "Dyson V15 Detect Cordless Vacuum", category: "Home & Garden", subcategory: "Cleaning", brand: "Dyson", price: 749, description: "Advanced cordless vacuum with laser dust detection and powerful suction." },
    { name: "Philips Hue Smart Bulb Starter Kit", category: "Home & Garden", subcategory: "Smart Home", brand: "Philips", price: 199, description: "Smart lighting system with millions of colors and voice control compatibility." },
    { name: "Ring Video Doorbell Pro 2", category: "Home & Garden", subcategory: "Security", brand: "Ring", price: 249, description: "Advanced video doorbell with 3D motion detection and HD video quality." },
    
    // Sports & Fitness
    { name: "Peloton Bike+", category: "Sports", subcategory: "Fitness", brand: "Peloton", price: 2495, description: "Premium indoor cycling bike with 24-inch rotating touchscreen and live classes." },
    { name: "Garmin Forerunner 955", category: "Sports", subcategory: "Fitness", brand: "Garmin", price: 499, description: "Advanced GPS running watch with heart rate monitoring and training insights." },
    { name: "Bowflex SelectTech 552 Dumbbells", category: "Sports", subcategory: "Fitness", brand: "Bowflex", price: 549, description: "Adjustable dumbbells that replace 15 sets of traditional weights." },
    
    // Books
    { name: "Atomic Habits by James Clear", category: "Books", subcategory: "Self-Help", brand: "Penguin Random House", price: 16, description: "An Easy & Proven Way to Build Good Habits & Break Bad Ones." },
    { name: "The Psychology of Money by Morgan Housel", category: "Books", subcategory: "Finance", brand: "Harriman House", price: 18, description: "Timeless lessons on wealth, greed, and happiness." },
    { name: "Sapiens by Yuval Noah Harari", category: "Books", subcategory: "History", brand: "Harper", price: 20, description: "A Brief History of Humankind - from the Stone Age to the present." },
    
    // Beauty
    { name: "Dyson Supersonic Hair Dryer", category: "Beauty", subcategory: "Hair Care", brand: "Dyson", price: 429, description: "Professional hair dryer with intelligent heat control and fast drying." },
    { name: "Foreo Luna 3 Facial Cleansing Brush", category: "Beauty", subcategory: "Skincare", brand: "Foreo", price: 199, description: "Sonic facial cleansing brush with T-Sonic technology and app connectivity." },
    
    // Automotive
    { name: "Tesla Model 3 Floor Mats", category: "Automotive", subcategory: "Accessories", brand: "Tesla", price: 145, description: "Premium all-weather floor mats designed specifically for Tesla Model 3." },
    { name: "Dash Cam Front and Rear", category: "Automotive", subcategory: "Electronics", brand: "VIOFO", price: 199, description: "Dual channel dash cam with 4K front and 1080p rear recording." }
  ];

  // Generate products based on realistic data
  for (let i = 0; i < 200; i++) {
    let product;
    
    if (i < techProducts.length) {
      // Use predefined realistic products
      const baseProduct = techProducts[i];
      const discount = faker.datatype.boolean(0.25) ? faker.datatype.number({ min: 5, max: 30 }) : 0;
      
      product = {
        id: `product_${i + 1}`,
        name: baseProduct.name,
        description: baseProduct.description + " " + faker.lorem.paragraph(),
        shortDescription: baseProduct.description,
        price: baseProduct.price,
        originalPrice: discount > 0 ? Math.round(baseProduct.price / (1 - discount / 100)) : baseProduct.price,
        discount: discount,
        category: baseProduct.category,
        subcategory: baseProduct.subcategory,
        brand: baseProduct.brand,
        sku: `${baseProduct.brand.substring(0, 3).toUpperCase()}-${faker.random.alphaNumeric(6).toUpperCase()}`,
        images: [
          `https://picsum.photos/400/400?random=${i + 1}`,
          `https://picsum.photos/400/400?random=${i + 1000}`,
          `https://picsum.photos/400/400?random=${i + 2000}`
        ],
        thumbnail: `https://picsum.photos/200/200?random=${i + 1}`,
        tags: [baseProduct.subcategory, baseProduct.brand, "premium", "quality"],
        specifications: {
          weight: `${faker.datatype.number({ min: 1, max: 50 })} lbs`,
          dimensions: `${faker.datatype.number({ min: 5, max: 50 })} x ${faker.datatype.number({ min: 5, max: 50 })} x ${faker.datatype.number({ min: 1, max: 20 })} inches`,
          material: faker.commerce.productMaterial(),
          color: faker.commerce.color(),
          warranty: faker.datatype.boolean() ? "2 years" : "1 year"
        },
        inventory: {
          quantity: faker.datatype.number({ min: 5, max: 100 }),
          lowStockThreshold: 10,
          inStock: faker.datatype.boolean(0.9)
        },
        ratings: {
          average: parseFloat(faker.datatype.float({ min: 3.5, max: 5.0, precision: 0.1 })),
          count: faker.datatype.number({ min: 10, max: 1000 })
        },
        seo: {
          title: `${baseProduct.name} - ${baseProduct.brand} | TechStore Pro`,
          description: baseProduct.description,
          keywords: [baseProduct.name, baseProduct.brand, baseProduct.category, baseProduct.subcategory]
        },
        createdAt: faker.date.past(1),
        updatedAt: faker.date.recent(30),
        isActive: faker.datatype.boolean(0.98),
        isFeatured: faker.datatype.boolean(0.15)
      };
    } else {
      // Generate additional random products
      const category = faker.random.arrayElement(categories);
      const price = parseFloat(faker.commerce.price(10, 1000, 2));
      const discount = faker.datatype.boolean(0.3) ? faker.datatype.number({ min: 5, max: 50 }) : 0;
      
      product = {
        id: `product_${i + 1}`,
        name: faker.commerce.productName(),
        description: faker.commerce.productDescription(),
        shortDescription: faker.lorem.sentence(),
        price: price,
        originalPrice: discount > 0 ? price / (1 - discount / 100) : price,
        discount: discount,
        category: category,
        subcategory: faker.commerce.department(),
        brand: faker.company.companyName(),
        sku: faker.random.alphaNumeric(10).toUpperCase(),
        images: [
          `https://picsum.photos/400/400?random=${i + 1}`,
          `https://picsum.photos/400/400?random=${i + 1000}`,
          `https://picsum.photos/400/400?random=${i + 2000}`
        ],
        thumbnail: `https://picsum.photos/200/200?random=${i + 1}`,
        tags: faker.lorem.words(3).split(' '),
        specifications: {
          weight: `${faker.datatype.number({ min: 1, max: 50 })} lbs`,
          dimensions: `${faker.datatype.number({ min: 5, max: 50 })} x ${faker.datatype.number({ min: 5, max: 50 })} x ${faker.datatype.number({ min: 1, max: 20 })} inches`,
          material: faker.commerce.productMaterial(),
          color: faker.commerce.color()
        },
        inventory: {
          quantity: faker.datatype.number({ min: 0, max: 100 }),
          lowStockThreshold: 10,
          inStock: faker.datatype.boolean(0.8)
        },
        ratings: {
          average: parseFloat(faker.datatype.float({ min: 1, max: 5, precision: 0.1 })),
          count: faker.datatype.number({ min: 0, max: 500 })
        },
        seo: {
          title: faker.lorem.words(5),
          description: faker.lorem.sentence(),
          keywords: faker.lorem.words(5).split(' ')
        },
        createdAt: faker.date.past(1),
        updatedAt: faker.date.recent(30),
        isActive: faker.datatype.boolean(0.95),
        isFeatured: faker.datatype.boolean(0.1)
      };
    }
    
    products.push(product);
  }

  // Realistic blog posts data
  const techBlogPosts = [
    {
      title: "The Future of AI in Smartphones: What to Expect in 2024",
      category: "Technology",
      excerpt: "Explore how artificial intelligence is revolutionizing smartphone technology and what groundbreaking features we can expect in the coming year.",
      content: "Artificial intelligence has become the driving force behind smartphone innovation, transforming how we interact with our devices. From advanced camera systems that automatically adjust settings based on scene recognition to voice assistants that understand context and emotion, AI is making smartphones more intuitive and powerful than ever before.\n\nIn 2024, we're seeing major breakthroughs in on-device AI processing, allowing for real-time language translation, enhanced photography capabilities, and personalized user experiences that adapt to individual usage patterns. Companies like Apple, Samsung, and Google are investing heavily in custom AI chips that can handle complex machine learning tasks without relying on cloud processing.\n\nThe implications are profound: smartphones are becoming true personal assistants that can anticipate needs, provide proactive suggestions, and seamlessly integrate with our daily lives. As we look ahead, the convergence of AI, 5G connectivity, and edge computing promises to unlock even more possibilities for mobile technology.",
      tags: ["AI", "Smartphones", "Technology", "Innovation", "2024"]
    },
    {
      title: "Sustainable Tech: How Companies Are Going Green",
      category: "Technology",
      excerpt: "Discover how major tech companies are implementing sustainable practices and eco-friendly innovations to reduce their environmental impact.",
      content: "The technology industry is undergoing a green revolution as companies recognize their responsibility to address climate change. From renewable energy initiatives to recyclable materials, tech giants are implementing comprehensive sustainability strategies that go beyond mere compliance.\n\nApple has committed to becoming carbon neutral across its entire supply chain by 2030, while Google has been carbon neutral since 2007 and aims to operate on 24/7 carbon-free energy by 2030. These ambitious goals are driving innovation in areas like renewable energy storage, sustainable materials research, and circular economy practices.\n\nConsumers are increasingly demanding eco-friendly products, leading to innovations like modular smartphones designed for easy repair and upgrade, biodegradable packaging, and energy-efficient processors. The shift toward sustainability isn't just good for the planet—it's also driving new business models and competitive advantages in the tech industry.",
      tags: ["Sustainability", "Environment", "Green Tech", "Innovation", "Climate"]
    },
    {
      title: "The Rise of Foldable Devices: Are They Worth the Hype?",
      category: "Technology",
      excerpt: "A comprehensive review of foldable smartphones and tablets, examining their practicality, durability, and whether they're ready for mainstream adoption.",
      content: "Foldable devices represent one of the most significant innovations in mobile technology since the smartphone itself. By combining the portability of a phone with the screen real estate of a tablet, these devices promise to revolutionize how we work and consume content on the go.\n\nSamsung's Galaxy Z Fold series and Google's Pixel Fold have made significant strides in addressing early concerns about durability and usability. The latest generation features improved hinge mechanisms, more durable screen materials, and refined software that takes advantage of the larger display.\n\nHowever, challenges remain. The premium pricing puts these devices out of reach for many consumers, and the added complexity means more potential points of failure. Battery life can also be a concern due to the larger displays. Despite these limitations, foldable technology is rapidly maturing, and as prices come down and durability improves, we may see these devices become more mainstream in the coming years.",
      tags: ["Foldable", "Smartphones", "Innovation", "Review", "Mobile"]
    },
    {
      title: "Home Automation Trends: Building the Smart Home of Tomorrow",
      category: "Technology",
      excerpt: "Explore the latest trends in home automation, from AI-powered assistants to energy-efficient smart appliances that make daily life more convenient.",
      content: "The smart home market is experiencing explosive growth as consumers embrace connected devices that offer convenience, security, and energy efficiency. Today's smart homes go far beyond simple voice-controlled lights and thermostats—they're becoming integrated ecosystems that learn from user behavior and adapt accordingly.\n\nKey trends include the integration of artificial intelligence for predictive automation, the rise of matter-compatible devices for seamless interoperability, and the growing focus on privacy and security. Smart home hubs are becoming more sophisticated, capable of managing dozens of devices while learning user preferences and routines.\n\nEnergy management is another major focus, with smart thermostats, solar panel integration, and battery storage systems helping homeowners reduce their carbon footprint while saving money. As the technology matures and becomes more affordable, we're seeing smart home features become standard in new construction and major renovations.",
      tags: ["Smart Home", "Automation", "IoT", "Energy", "Convenience"]
    },
    {
      title: "Gaming Technology: The Next Generation of Immersive Experiences",
      category: "Technology",
      excerpt: "From VR headsets to cloud gaming, discover how new technologies are transforming the gaming industry and creating more immersive player experiences.",
      content: "Gaming technology is advancing at an unprecedented pace, driven by innovations in graphics processing, artificial intelligence, and connectivity. Virtual and augmented reality are finally reaching the mainstream, offering players entirely new ways to experience games and interact with digital worlds.\n\nCloud gaming services like Xbox Game Pass, PlayStation Now, and Google Stadia are eliminating the need for expensive hardware, making high-quality gaming accessible to anyone with a decent internet connection. This shift is democratizing gaming and enabling new business models based on subscription services rather than one-time purchases.\n\nThe integration of AI in gaming is creating more intelligent NPCs, dynamic storytelling, and personalized experiences that adapt to individual player preferences. Ray tracing technology is bringing cinematic-quality graphics to real-time gaming, while haptic feedback and advanced audio systems are making games more immersive than ever before.",
      tags: ["Gaming", "VR", "Cloud Gaming", "AI", "Entertainment"]
    },
    {
      title: "Cybersecurity in the Digital Age: Protecting Your Data",
      category: "Technology",
      excerpt: "Essential cybersecurity tips and best practices to keep your personal and business data safe in an increasingly connected world.",
      content: "As our lives become more digital, cybersecurity has never been more important. Cyber threats are evolving rapidly, with sophisticated attacks targeting individuals and organizations alike. Understanding basic security principles and implementing proper safeguards is essential for protecting sensitive information.\n\nKey security practices include using strong, unique passwords for each account, enabling two-factor authentication wherever possible, keeping software and devices updated, and being cautious about suspicious emails and links. For businesses, implementing comprehensive security policies, regular employee training, and advanced threat detection systems is crucial.\n\nThe rise of remote work has created new security challenges, making it more important than ever to secure home networks and use VPNs when accessing sensitive information. As cybercriminals become more sophisticated, staying informed about the latest threats and security best practices is an ongoing responsibility for everyone.",
      tags: ["Cybersecurity", "Privacy", "Data Protection", "Security", "Digital Safety"]
    }
  ];

  // Generate blog posts based on realistic data
  for (let i = 0; i < 50; i++) {
    let post;
    
    if (i < techBlogPosts.length) {
      // Use predefined realistic blog posts
      const basePost = techBlogPosts[i];
      const author = faker.random.arrayElement(users);
      
      post = {
        id: `post_${i + 1}`,
        title: basePost.title,
        slug: basePost.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
        excerpt: basePost.excerpt,
        content: basePost.content,
        author: {
          id: author.id,
          name: `${author.firstName} ${author.lastName}`,
          avatar: author.avatar
        },
        category: basePost.category,
        tags: basePost.tags,
        featuredImage: `https://picsum.photos/800/400?random=${i + 100}`,
        images: [
          `https://picsum.photos/800/400?random=${i + 100}`,
          `https://picsum.photos/800/400?random=${i + 200}`,
          `https://picsum.photos/800/400?random=${i + 300}`
        ],
        status: 'published',
        publishedAt: faker.date.past(6),
        createdAt: faker.date.past(6),
        updatedAt: faker.date.recent(30),
        views: faker.datatype.number({ min: 100, max: 50000 }),
        likes: faker.datatype.number({ min: 10, max: 1000 }),
        comments: faker.datatype.number({ min: 0, max: 200 }),
        seo: {
          title: `${basePost.title} | TechStore Pro Blog`,
          description: basePost.excerpt,
          keywords: basePost.tags
        },
        isFeatured: faker.datatype.boolean(0.2)
      };
    } else {
      // Generate additional random blog posts
      const category = faker.random.arrayElement(blogCategories);
      const author = faker.random.arrayElement(users);
      
      post = {
        id: `post_${i + 1}`,
        title: faker.lorem.sentence(8),
        slug: faker.lorem.slug(),
        excerpt: faker.lorem.paragraph(2),
        content: faker.lorem.paragraphs(10),
        author: {
          id: author.id,
          name: `${author.firstName} ${author.lastName}`,
          avatar: author.avatar
        },
        category: category,
        tags: faker.lorem.words(5).split(' '),
        featuredImage: `https://picsum.photos/800/400?random=${i + 100}`,
        images: [
          `https://picsum.photos/800/400?random=${i + 100}`,
          `https://picsum.photos/800/400?random=${i + 200}`,
          `https://picsum.photos/800/400?random=${i + 300}`
        ],
        status: faker.random.arrayElement(['published', 'draft', 'archived']),
        publishedAt: faker.date.past(1),
        createdAt: faker.date.past(1),
        updatedAt: faker.date.recent(30),
        views: faker.datatype.number({ min: 0, max: 10000 }),
        likes: faker.datatype.number({ min: 0, max: 500 }),
        comments: faker.datatype.number({ min: 0, max: 100 }),
        seo: {
          title: faker.lorem.words(6),
          description: faker.lorem.sentence(),
          keywords: faker.lorem.words(8).split(' ')
        },
        isFeatured: faker.datatype.boolean(0.15)
      };
    }
    
    blogPosts.push(post);
  }

  // Generate comments for blog posts
  const comments = [];
  blogPosts.forEach(post => {
    const commentCount = faker.datatype.number({ min: 0, max: 20 });
    for (let i = 0; i < commentCount; i++) {
      const commenter = faker.random.arrayElement(users);
      comments.push({
        id: `comment_${post.id}_${i + 1}`,
        postId: post.id,
        author: {
          id: commenter.id,
          name: `${commenter.firstName} ${commenter.lastName}`,
          avatar: commenter.avatar
        },
        content: faker.lorem.paragraphs(2),
        createdAt: faker.date.between(post.publishedAt, new Date()),
        isApproved: faker.datatype.boolean(0.8),
        likes: faker.datatype.number({ min: 0, max: 50 })
      });
    }
  });

  // Generate 1000+ orders for massive transaction data
  const orders = [];
  for (let i = 0; i < 1000; i++) {
    const customer = faker.random.arrayElement(users);
    const orderProducts = faker.random.arrayElements(products, faker.datatype.number({ min: 1, max: 5 }));
    const subtotal = orderProducts.reduce((sum, product) => sum + product.price, 0);
    const tax = subtotal * 0.08;
    const shipping = faker.datatype.number({ min: 0, max: 20 });
    const total = subtotal + tax + shipping;

    orders.push({
      id: `order_${i + 1}`,
      customerId: customer.id,
      customer: {
        id: customer.id,
        name: `${customer.firstName} ${customer.lastName}`,
        email: customer.email
      },
      products: orderProducts.map(product => ({
        productId: product.id,
        name: product.name,
        price: product.price,
        quantity: faker.datatype.number({ min: 1, max: 5 }),
        thumbnail: product.thumbnail
      })),
      pricing: {
        subtotal: subtotal,
        tax: tax,
        shipping: shipping,
        total: total
      },
      status: faker.random.arrayElement(['pending', 'processing', 'shipped', 'delivered', 'cancelled']),
      paymentStatus: faker.random.arrayElement(['pending', 'paid', 'failed', 'refunded']),
      shippingAddress: customer.address,
      billingAddress: customer.address,
      trackingNumber: faker.datatype.boolean() ? faker.random.alphaNumeric(12).toUpperCase() : null,
      notes: faker.datatype.boolean() ? faker.lorem.sentence() : null,
      createdAt: faker.date.past(6),
      updatedAt: faker.date.recent(30),
      shippedAt: faker.datatype.boolean() ? faker.date.recent(30) : null,
      deliveredAt: faker.datatype.boolean() ? faker.date.recent(30) : null
    });
  }

  return {
    users,
    products,
    blogPosts,
    comments,
    orders,
    categories,
    blogCategories
  };
}

// Initialize database
async function initializeDatabase() {
  try {
    const dbPath = path.join(dataDir, 'database.json');
    
    // Check if database already exists
    if (fs.existsSync(dbPath)) {
      logger.info('Database file already exists, loading existing data');
      return;
    }

    logger.info('Generating mock database...');
    const startTime = Date.now();
    
    const data = generateMockData();
    
    // Add metadata
    const database = {
      metadata: {
        version: '1.0.0',
        createdAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
        recordCounts: {
          users: data.users.length,
          products: data.products.length,
          blogPosts: data.blogPosts.length,
          comments: data.comments.length,
          orders: data.orders.length
        }
      },
      ...data
    };

    // Write to file
    fs.writeFileSync(dbPath, JSON.stringify(database, null, 2));
    
    const generationTime = Date.now() - startTime;
    logger.info(`Mock database generated successfully in ${generationTime}ms`, {
      users: data.users.length,
      products: data.products.length,
      blogPosts: data.blogPosts.length,
      comments: data.comments.length,
      orders: data.orders.length
    });

  } catch (error) {
    logger.error('Failed to initialize database:', error);
    throw error;
  }
}

// Load database from file
function loadDatabase() {
  try {
    const dbPath = path.join(dataDir, 'database.json');
    const data = fs.readFileSync(dbPath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    logger.error('Failed to load database:', error);
    throw error;
  }
}

// Save database to file
function saveDatabase(database) {
  try {
    const dbPath = path.join(dataDir, 'database.json');
    database.metadata.lastUpdated = new Date().toISOString();
    fs.writeFileSync(dbPath, JSON.stringify(database, null, 2));
  } catch (error) {
    logger.error('Failed to save database:', error);
    throw error;
  }
}

module.exports = {
  initializeDatabase,
  loadDatabase,
  saveDatabase
};
