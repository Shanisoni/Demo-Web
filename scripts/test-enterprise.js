const axios = require('axios');

class EnterpriseTester {
  constructor(baseUrl = 'http://localhost:5000') {
    this.baseUrl = baseUrl;
    this.stats = {
      requests: 0,
      errors: 0,
      rateLimited: 0,
      success: 0
    };
  }

  async testRateLimiting() {
    console.log('🧪 Testing Rate Limiting...');
    
    try {
      // Test API rate limiting (should allow 100 requests per 15 minutes)
      const promises = [];
      for (let i = 0; i < 105; i++) {
        promises.push(
          axios.get(`${this.baseUrl}/api/products`)
            .then(() => {
              this.stats.success++;
              this.stats.requests++;
            })
            .catch(error => {
              if (error.response?.status === 429) {
                this.stats.rateLimited++;
                console.log(`⚠️  Rate limited at request ${i + 1}`);
              } else {
                this.stats.errors++;
                console.error(`❌ Error at request ${i + 1}:`, error.message);
              }
              this.stats.requests++;
            })
        );
      }

      await Promise.all(promises);
      console.log(`✅ Rate limiting test completed: ${this.stats.rateLimited} rate limited, ${this.stats.success} successful`);
    } catch (error) {
      console.error('❌ Rate limiting test failed:', error.message);
    }
  }

  async testSecurityHeaders() {
    console.log('🔒 Testing Security Headers...');
    
    try {
      const response = await axios.get(`${this.baseUrl}/api/products`);
      const headers = response.headers;
      
      const securityHeaders = {
        'x-content-type-options': headers['x-content-type-options'],
        'x-frame-options': headers['x-frame-options'],
        'x-xss-protection': headers['x-xss-protection'],
        'referrer-policy': headers['referrer-policy'],
        'x-request-id': headers['x-request-id'],
        'x-correlation-id': headers['x-correlation-id']
      };

      console.log('📋 Security Headers:');
      Object.entries(securityHeaders).forEach(([key, value]) => {
        console.log(`  ${key}: ${value || '❌ Missing'}`);
      });

      this.stats.requests++;
      this.stats.success++;
    } catch (error) {
      console.error('❌ Security headers test failed:', error.message);
      this.stats.errors++;
    }
  }

  async testHealthCheck() {
    console.log('🏥 Testing Health Check...');
    
    try {
      const response = await axios.get(`${this.baseUrl}/health`);
      const health = response.data;
      
      console.log('📊 Health Check Results:');
      console.log(`  Status: ${health.status}`);
      console.log(`  Uptime: ${health.uptime}s`);
      console.log(`  Environment: ${health.environment}`);
      console.log(`  Memory Usage: ${Math.round(health.memory.heapUsed / 1024 / 1024)}MB`);
      console.log(`  Request ID: ${health.requestId}`);

      this.stats.requests++;
      this.stats.success++;
    } catch (error) {
      console.error('❌ Health check test failed:', error.message);
      this.stats.errors++;
    }
  }

  async testBusinessEvents() {
    console.log('📈 Testing Business Events...');
    
    try {
      // Test analytics tracking
      await axios.post(`${this.baseUrl}/api/analytics/track`, {
        page: '/test',
        title: 'Enterprise Test Page',
        referrer: 'https://test.com',
        userAgent: 'EnterpriseTester/1.0.0'
      });

      // Test custom event
      await axios.post(`${this.baseUrl}/api/analytics/events`, {
        eventName: 'enterprise_test',
        eventData: {
          testType: 'comprehensive',
          timestamp: new Date().toISOString()
        }
      });

      console.log('✅ Business events tracked successfully');
      this.stats.requests += 2;
      this.stats.success += 2;
    } catch (error) {
      console.error('❌ Business events test failed:', error.message);
      this.stats.errors++;
    }
  }

  async testErrorHandling() {
    console.log('🚨 Testing Error Handling...');
    
    try {
      // Test 404 error
      await axios.get(`${this.baseUrl}/api/nonexistent`);
    } catch (error) {
      if (error.response?.status === 404) {
        console.log('✅ 404 error handled correctly');
        this.stats.success++;
      } else {
        console.error('❌ 404 error not handled correctly');
        this.stats.errors++;
      }
    }

    try {
      // Test invalid data
      await axios.post(`${this.baseUrl}/api/auth/login`, {
        email: 'invalid-email',
        password: 'short'
      });
    } catch (error) {
      if (error.response?.status === 400) {
        console.log('✅ Validation error handled correctly');
        this.stats.success++;
      } else {
        console.error('❌ Validation error not handled correctly');
        this.stats.errors++;
      }
    }

    this.stats.requests += 2;
  }

  async testPerformance() {
    console.log('⚡ Testing Performance...');
    
    const startTime = Date.now();
    const promises = [];

    // Test concurrent requests
    for (let i = 0; i < 10; i++) {
      promises.push(axios.get(`${this.baseUrl}/api/products?page=1&limit=5`));
    }

    try {
      const responses = await Promise.all(promises);
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      console.log(`✅ 10 concurrent requests completed in ${duration}ms`);
      console.log(`📊 Average response time: ${duration / 10}ms per request`);
      
      this.stats.requests += 10;
      this.stats.success += 10;
    } catch (error) {
      console.error('❌ Performance test failed:', error.message);
      this.stats.errors++;
    }
  }

  async runAllTests() {
    console.log('🚀 Starting Enterprise Application Tests...\n');
    
    await this.testHealthCheck();
    console.log('');
    
    await this.testSecurityHeaders();
    console.log('');
    
    await this.testBusinessEvents();
    console.log('');
    
    await this.testErrorHandling();
    console.log('');
    
    await this.testPerformance();
    console.log('');
    
    await this.testRateLimiting();
    console.log('');
    
    this.printSummary();
  }

  printSummary() {
    console.log('📊 Test Summary:');
    console.log(`  Total Requests: ${this.stats.requests}`);
    console.log(`  Successful: ${this.stats.success}`);
    console.log(`  Errors: ${this.stats.errors}`);
    console.log(`  Rate Limited: ${this.stats.rateLimited}`);
    console.log(`  Success Rate: ${((this.stats.success / this.stats.requests) * 100).toFixed(2)}%`);
    
    if (this.stats.errors === 0) {
      console.log('\n🎉 All tests passed! Your enterprise application is working correctly.');
    } else {
      console.log('\n⚠️  Some tests failed. Check the logs above for details.');
    }
  }
}

// CLI usage
if (require.main === module) {
  const baseUrl = process.argv[2] || 'http://localhost:5000';
  const tester = new EnterpriseTester(baseUrl);
  
  tester.runAllTests().catch(console.error);
}

module.exports = EnterpriseTester;
