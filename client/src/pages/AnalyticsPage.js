import React, { useState, useEffect } from 'react';
import { useAnalytics } from '../hooks/useAnalytics';
import { Card } from '../components/ui/Card';
import Button from '../components/ui/Button';
import LoadingSpinner from '../components/ui/LoadingSpinner';

const AnalyticsPage = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('7d');
  const [refreshing, setRefreshing] = useState(false);
  const { trackEvent } = useAnalytics();

  // Load analytics data
  const loadAnalytics = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/analytics/dashboard?range=${timeRange}`);
      const data = await response.json();
      setAnalytics(data);
      
      // Track analytics view
      trackEvent('analytics_viewed', { 
        timeRange,
        dataPoints: Object.keys(data).length 
      });
    } catch (error) {
      console.error('Failed to load analytics:', error);
      trackEvent('analytics_error', { error: error.message });
    } finally {
      setLoading(false);
    }
  };

  // Refresh analytics
  const refreshAnalytics = async () => {
    setRefreshing(true);
    await loadAnalytics();
    setRefreshing(false);
  };

  // Load analytics on component mount and time range change
  useEffect(() => {
    loadAnalytics();
  }, [timeRange]);

  // Track page view
  useEffect(() => {
    trackEvent('page_view', { page: 'analytics' });
  }, [trackEvent]);

  // Generate sample data if API fails
  const generateSampleData = () => {
    return {
      overview: {
        totalUsers: Math.floor(Math.random() * 10000) + 5000,
        totalOrders: Math.floor(Math.random() * 5000) + 2000,
        totalRevenue: Math.floor(Math.random() * 100000) + 50000,
        conversionRate: (Math.random() * 5 + 2).toFixed(2)
      },
      traffic: {
        pageViews: Math.floor(Math.random() * 50000) + 20000,
        uniqueVisitors: Math.floor(Math.random() * 10000) + 5000,
        bounceRate: (Math.random() * 20 + 30).toFixed(2),
        avgSessionDuration: Math.floor(Math.random() * 300 + 120)
      },
      products: {
        topSelling: [
          { name: 'Wireless Headphones', sales: 245, revenue: 12250 },
          { name: 'Smart Watch', sales: 189, revenue: 18900 },
          { name: 'Laptop Stand', sales: 156, revenue: 3120 },
          { name: 'Phone Case', sales: 134, revenue: 1340 },
          { name: 'Bluetooth Speaker', sales: 98, revenue: 4900 }
        ],
        categories: [
          { name: 'Electronics', count: 45, revenue: 25000 },
          { name: 'Clothing', count: 32, revenue: 15000 },
          { name: 'Home & Garden', count: 28, revenue: 12000 },
          { name: 'Sports', count: 22, revenue: 8000 },
          { name: 'Books', count: 18, revenue: 5000 }
        ]
      },
      users: {
        newUsers: Math.floor(Math.random() * 500) + 200,
        returningUsers: Math.floor(Math.random() * 1000) + 500,
        userGrowth: (Math.random() * 20 + 5).toFixed(2),
        topCountries: [
          { country: 'United States', users: 45, percentage: 35.2 },
          { country: 'Canada', users: 23, percentage: 18.0 },
          { country: 'United Kingdom', users: 18, percentage: 14.1 },
          { country: 'Germany', users: 15, percentage: 11.7 },
          { country: 'Australia', users: 12, percentage: 9.4 }
        ]
      },
      performance: {
        avgPageLoadTime: (Math.random() * 2 + 1).toFixed(2),
        serverResponseTime: (Math.random() * 500 + 100).toFixed(0),
        errorRate: (Math.random() * 2 + 0.5).toFixed(2),
        uptime: (99.5 + Math.random() * 0.5).toFixed(2)
      },
      realTime: {
        activeUsers: Math.floor(Math.random() * 100) + 50,
        currentPageViews: Math.floor(Math.random() * 20) + 10,
        recentEvents: [
          { event: 'Product View', user: 'user_123', time: '2 minutes ago' },
          { event: 'Add to Cart', user: 'user_456', time: '3 minutes ago' },
          { event: 'Purchase', user: 'user_789', time: '5 minutes ago' },
          { event: 'Search', user: 'user_101', time: '7 minutes ago' },
          { event: 'Page View', user: 'user_202', time: '8 minutes ago' }
        ]
      }
    };
  };

  // Use sample data if analytics is null
  const data = analytics || generateSampleData();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Analytics Dashboard</h1>
              <p className="text-gray-600 mt-2">Real-time insights and performance metrics</p>
            </div>
            <div className="flex gap-4">
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="border border-gray-300 rounded-md px-3 py-2"
              >
                <option value="1d">Last 24 Hours</option>
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
                <option value="90d">Last 90 Days</option>
              </select>
              <Button onClick={refreshAnalytics} disabled={refreshing}>
                {refreshing ? <LoadingSpinner size="sm" /> : 'Refresh'}
              </Button>
            </div>
          </div>
        </div>

        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <div className="p-6">
              <div className="flex items-center">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Users</p>
                  <p className="text-2xl font-bold text-gray-900">{data.overview.totalUsers.toLocaleString()}</p>
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <div className="p-6">
              <div className="flex items-center">
                <div className="p-2 bg-green-100 rounded-lg">
                  <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Orders</p>
                  <p className="text-2xl font-bold text-gray-900">{data.overview.totalOrders.toLocaleString()}</p>
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <div className="p-6">
              <div className="flex items-center">
                <div className="p-2 bg-yellow-100 rounded-lg">
                  <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Revenue</p>
                  <p className="text-2xl font-bold text-gray-900">${data.overview.totalRevenue.toLocaleString()}</p>
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <div className="p-6">
              <div className="flex items-center">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Conversion Rate</p>
                  <p className="text-2xl font-bold text-gray-900">{data.overview.conversionRate}%</p>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Traffic Metrics */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <Card>
            <div className="p-6">
              <h3 className="text-lg font-semibold mb-4">Traffic Overview</h3>
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">Page Views</span>
                  <span className="font-semibold">{data.traffic.pageViews.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Unique Visitors</span>
                  <span className="font-semibold">{data.traffic.uniqueVisitors.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Bounce Rate</span>
                  <span className="font-semibold">{data.traffic.bounceRate}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Avg Session Duration</span>
                  <span className="font-semibold">{data.traffic.avgSessionDuration}s</span>
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <div className="p-6">
              <h3 className="text-lg font-semibold mb-4">Performance Metrics</h3>
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">Avg Page Load Time</span>
                  <span className="font-semibold">{data.performance.avgPageLoadTime}s</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Server Response Time</span>
                  <span className="font-semibold">{data.performance.serverResponseTime}ms</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Error Rate</span>
                  <span className="font-semibold">{data.performance.errorRate}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Uptime</span>
                  <span className="font-semibold">{data.performance.uptime}%</span>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Top Products and Categories */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <Card>
            <div className="p-6">
              <h3 className="text-lg font-semibold mb-4">Top Selling Products</h3>
              <div className="space-y-3">
                {data.products.topSelling.map((product, index) => (
                  <div key={index} className="flex justify-between items-center">
                    <div>
                      <p className="font-medium text-gray-900">{product.name}</p>
                      <p className="text-sm text-gray-600">{product.sales} sales</p>
                    </div>
                    <span className="font-semibold text-green-600">${product.revenue.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card>
            <div className="p-6">
              <h3 className="text-lg font-semibold mb-4">Top Categories</h3>
              <div className="space-y-3">
                {data.products.categories.map((category, index) => (
                  <div key={index} className="flex justify-between items-center">
                    <div>
                      <p className="font-medium text-gray-900">{category.name}</p>
                      <p className="text-sm text-gray-600">{category.count} products</p>
                    </div>
                    <span className="font-semibold text-blue-600">${category.revenue.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>

        {/* Real-time Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <div className="p-6">
              <h3 className="text-lg font-semibold mb-4">Real-time Activity</h3>
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">Active Users</span>
                  <span className="font-semibold text-green-600">{data.realTime.activeUsers}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Current Page Views</span>
                  <span className="font-semibold text-blue-600">{data.realTime.currentPageViews}</span>
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <div className="p-6">
              <h3 className="text-lg font-semibold mb-4">Recent Events</h3>
              <div className="space-y-2">
                {data.realTime.recentEvents.map((event, index) => (
                  <div key={index} className="flex justify-between items-center text-sm">
                    <div>
                      <span className="font-medium text-gray-900">{event.event}</span>
                      <span className="text-gray-600 ml-2">by {event.user}</span>
                    </div>
                    <span className="text-gray-500">{event.time}</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsPage;

