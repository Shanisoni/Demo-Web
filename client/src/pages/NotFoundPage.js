import React from 'react';
import { Link } from 'react-router-dom';
import { useAnalytics } from '../hooks/useAnalytics';
import Button from '../components/ui/Button';
import { Home, ArrowLeft, Search } from 'lucide-react';

const NotFoundPage = () => {
  const { trackEvent } = useAnalytics();

  const handleGoHome = () => {
    trackEvent('404_go_home_clicked');
  };

  const handleGoBack = () => {
    trackEvent('404_go_back_clicked');
    window.history.back();
  };

  const handleSearchClick = () => {
    trackEvent('404_search_clicked');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full text-center">
        <div className="mb-8">
          <h1 className="text-9xl font-bold text-gray-300">404</h1>
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Page Not Found</h2>
          <p className="text-lg text-gray-600 mb-8">
            Sorry, we couldn't find the page you're looking for. It might have been moved, deleted, or you entered the wrong URL.
          </p>
        </div>

        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/" onClick={handleGoHome}>
              <Button size="lg" className="w-full sm:w-auto">
                <Home className="w-5 h-5 mr-2" />
                Go Home
              </Button>
            </Link>
            
            <Button
              variant="outline"
              size="lg"
              onClick={handleGoBack}
              className="w-full sm:w-auto"
            >
              <ArrowLeft className="w-5 h-5 mr-2" />
              Go Back
            </Button>
          </div>

          <div className="pt-4">
            <Link to="/products" onClick={handleSearchClick}>
              <Button variant="ghost" size="lg">
                <Search className="w-5 h-5 mr-2" />
                Browse Products
              </Button>
            </Link>
          </div>
        </div>

        <div className="mt-12 text-sm text-gray-500">
          <p>If you believe this is an error, please contact our support team.</p>
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;
