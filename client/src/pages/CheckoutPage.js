import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from 'react-query';
import { useAuth } from '../hooks/useAuth';
import { useAnalytics } from '../hooks/useAnalytics';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import Button from '../components/ui/Button';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { CreditCard, MapPin, User, ArrowLeft } from 'lucide-react';
import axios from 'axios';

const CheckoutPage = () => {
  const [formData, setFormData] = useState({
    shippingAddress: {
      firstName: '',
      lastName: '',
      address: '',
      city: '',
      state: '',
      zipCode: '',
      country: 'US'
    },
    billingAddress: {
      firstName: '',
      lastName: '',
      address: '',
      city: '',
      state: '',
      zipCode: '',
      country: 'US'
    },
    paymentMethod: {
      type: 'credit_card',
      cardNumber: '',
      expiryDate: '',
      cvv: '',
      nameOnCard: ''
    },
    sameAsBilling: true,
    notes: ''
  });

  const [errors, setErrors] = useState({});
  const [isProcessing, setIsProcessing] = useState(false);

  const { user } = useAuth();
  const { trackEvent } = useAnalytics();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Redirect if not logged in
  useEffect(() => {
    if (!user) {
      navigate('/login', { state: { from: '/checkout' } });
    }
  }, [user, navigate]);

  // Fetch cart
  const { data: cartData, isLoading: cartLoading } = useQuery(
    'cart',
    async () => {
      const response = await axios.get('/api/cart');
      return response.data.cart;
    }
  );

  // Fetch user profile for pre-filled data
  const { data: profileData } = useQuery(
    'user-profile',
    async () => {
      const response = await axios.get('/api/users/profile');
      return response.data.user;
    },
    {
      enabled: !!user
    }
  );

  // Pre-fill form with user data
  useEffect(() => {
    if (profileData) {
      setFormData(prev => ({
        ...prev,
        shippingAddress: {
          ...prev.shippingAddress,
          firstName: profileData.firstName || '',
          lastName: profileData.lastName || '',
          ...profileData.address
        },
        billingAddress: {
          ...prev.billingAddress,
          firstName: profileData.firstName || '',
          lastName: profileData.lastName || '',
          ...profileData.address
        },
        paymentMethod: {
          ...prev.paymentMethod,
          nameOnCard: `${profileData.firstName || ''} ${profileData.lastName || ''}`.trim()
        }
      }));
    }
  }, [profileData]);

  const handleInputChange = (section, field, value) => {
    setFormData(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value
      }
    }));

    // Clear error when user starts typing
    if (errors[`${section}.${field}`]) {
      setErrors(prev => ({
        ...prev,
        [`${section}.${field}`]: ''
      }));
    }
  };

  const handleSameAsBillingChange = (checked) => {
    setFormData(prev => ({
      ...prev,
      sameAsBilling: checked,
      billingAddress: checked ? prev.shippingAddress : prev.billingAddress
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    // Validate shipping address
    const shippingFields = ['firstName', 'lastName', 'address', 'city', 'state', 'zipCode'];
    shippingFields.forEach(field => {
      if (!formData.shippingAddress[field]) {
        newErrors[`shippingAddress.${field}`] = `${field.charAt(0).toUpperCase() + field.slice(1)} is required`;
      }
    });

    // Validate billing address if different
    if (!formData.sameAsBilling) {
      const billingFields = ['firstName', 'lastName', 'address', 'city', 'state', 'zipCode'];
      billingFields.forEach(field => {
        if (!formData.billingAddress[field]) {
          newErrors[`billingAddress.${field}`] = `${field.charAt(0).toUpperCase() + field.slice(1)} is required`;
        }
      });
    }

    // Validate payment method
    const paymentFields = ['cardNumber', 'expiryDate', 'cvv', 'nameOnCard'];
    paymentFields.forEach(field => {
      if (!formData.paymentMethod[field]) {
        newErrors[`paymentMethod.${field}`] = `${field.charAt(0).toUpperCase() + field.slice(1)} is required`;
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      trackEvent('checkout_validation_failed', { errors: Object.keys(errors) });
      return;
    }

    setIsProcessing(true);
    
    try {
      trackEvent('checkout_form_submitted', {
        cartValue: cartData?.pricing?.total || 0,
        itemCount: cartData?.items?.length || 0
      });

      // Create order
      const orderData = {
        shippingAddress: formData.shippingAddress,
        billingAddress: formData.sameAsBilling ? formData.shippingAddress : formData.billingAddress,
        paymentMethod: formData.paymentMethod.type,
        notes: formData.notes
      };

      const response = await axios.post('/api/orders', orderData);
      const order = response.data.order;

      // Track successful purchase
      trackEvent('purchase_completed', {
        orderId: order.id,
        total: order.pricing.total,
        productCount: order.products.length
      });

      // Clear cart
      await axios.delete('/api/cart');
      queryClient.invalidateQueries('cart');

      // Redirect to order confirmation
      navigate(`/orders/${order.id}`, { 
        state: { 
          order: order,
          fromCheckout: true 
        } 
      });

    } catch (error) {
      console.error('Checkout error:', error);
      trackEvent('checkout_failed', { error: error.message });
      alert('Checkout failed. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (cartLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading checkout..." />
      </div>
    );
  }

  if (!cartData || cartData.items.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center py-16">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Your cart is empty</h1>
            <p className="text-gray-600 mb-8">Add some items to your cart before checking out.</p>
            <Button onClick={() => navigate('/products')}>
              Continue Shopping
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="outline"
            onClick={() => navigate('/cart')}
            className="mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Cart
          </Button>
          <h1 className="text-3xl font-bold text-gray-900">Checkout</h1>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Checkout Form */}
          <div className="lg:col-span-2 space-y-8">
            {/* Shipping Address */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <MapPin className="w-5 h-5 mr-2" />
                  Shipping Address
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      First Name *
                    </label>
                    <input
                      type="text"
                      value={formData.shippingAddress.firstName}
                      onChange={(e) => handleInputChange('shippingAddress', 'firstName', e.target.value)}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        errors['shippingAddress.firstName'] ? 'border-red-500' : 'border-gray-300'
                      }`}
                    />
                    {errors['shippingAddress.firstName'] && (
                      <p className="mt-1 text-sm text-red-600">{errors['shippingAddress.firstName']}</p>
                    )}
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Last Name *
                    </label>
                    <input
                      type="text"
                      value={formData.shippingAddress.lastName}
                      onChange={(e) => handleInputChange('shippingAddress', 'lastName', e.target.value)}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        errors['shippingAddress.lastName'] ? 'border-red-500' : 'border-gray-300'
                      }`}
                    />
                    {errors['shippingAddress.lastName'] && (
                      <p className="mt-1 text-sm text-red-600">{errors['shippingAddress.lastName']}</p>
                    )}
                  </div>
                  
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Address *
                    </label>
                    <input
                      type="text"
                      value={formData.shippingAddress.address}
                      onChange={(e) => handleInputChange('shippingAddress', 'address', e.target.value)}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        errors['shippingAddress.address'] ? 'border-red-500' : 'border-gray-300'
                      }`}
                    />
                    {errors['shippingAddress.address'] && (
                      <p className="mt-1 text-sm text-red-600">{errors['shippingAddress.address']}</p>
                    )}
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      City *
                    </label>
                    <input
                      type="text"
                      value={formData.shippingAddress.city}
                      onChange={(e) => handleInputChange('shippingAddress', 'city', e.target.value)}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        errors['shippingAddress.city'] ? 'border-red-500' : 'border-gray-300'
                      }`}
                    />
                    {errors['shippingAddress.city'] && (
                      <p className="mt-1 text-sm text-red-600">{errors['shippingAddress.city']}</p>
                    )}
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      State *
                    </label>
                    <input
                      type="text"
                      value={formData.shippingAddress.state}
                      onChange={(e) => handleInputChange('shippingAddress', 'state', e.target.value)}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        errors['shippingAddress.state'] ? 'border-red-500' : 'border-gray-300'
                      }`}
                    />
                    {errors['shippingAddress.state'] && (
                      <p className="mt-1 text-sm text-red-600">{errors['shippingAddress.state']}</p>
                    )}
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      ZIP Code *
                    </label>
                    <input
                      type="text"
                      value={formData.shippingAddress.zipCode}
                      onChange={(e) => handleInputChange('shippingAddress', 'zipCode', e.target.value)}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        errors['shippingAddress.zipCode'] ? 'border-red-500' : 'border-gray-300'
                      }`}
                    />
                    {errors['shippingAddress.zipCode'] && (
                      <p className="mt-1 text-sm text-red-600">{errors['shippingAddress.zipCode']}</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Billing Address */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <User className="w-5 h-5 mr-2" />
                  Billing Address
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="mb-4">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.sameAsBilling}
                      onChange={(e) => handleSameAsBillingChange(e.target.checked)}
                      className="mr-2"
                    />
                    Same as shipping address
                  </label>
                </div>

                {!formData.sameAsBilling && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        First Name *
                      </label>
                      <input
                        type="text"
                        value={formData.billingAddress.firstName}
                        onChange={(e) => handleInputChange('billingAddress', 'firstName', e.target.value)}
                        className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                          errors['billingAddress.firstName'] ? 'border-red-500' : 'border-gray-300'
                        }`}
                      />
                      {errors['billingAddress.firstName'] && (
                        <p className="mt-1 text-sm text-red-600">{errors['billingAddress.firstName']}</p>
                      )}
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Last Name *
                      </label>
                      <input
                        type="text"
                        value={formData.billingAddress.lastName}
                        onChange={(e) => handleInputChange('billingAddress', 'lastName', e.target.value)}
                        className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                          errors['billingAddress.lastName'] ? 'border-red-500' : 'border-gray-300'
                        }`}
                      />
                      {errors['billingAddress.lastName'] && (
                        <p className="mt-1 text-sm text-red-600">{errors['billingAddress.lastName']}</p>
                      )}
                    </div>
                    
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Address *
                      </label>
                      <input
                        type="text"
                        value={formData.billingAddress.address}
                        onChange={(e) => handleInputChange('billingAddress', 'address', e.target.value)}
                        className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                          errors['billingAddress.address'] ? 'border-red-500' : 'border-gray-300'
                        }`}
                      />
                      {errors['billingAddress.address'] && (
                        <p className="mt-1 text-sm text-red-600">{errors['billingAddress.address']}</p>
                      )}
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        City *
                      </label>
                      <input
                        type="text"
                        value={formData.billingAddress.city}
                        onChange={(e) => handleInputChange('billingAddress', 'city', e.target.value)}
                        className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                          errors['billingAddress.city'] ? 'border-red-500' : 'border-gray-300'
                        }`}
                      />
                      {errors['billingAddress.city'] && (
                        <p className="mt-1 text-sm text-red-600">{errors['billingAddress.city']}</p>
                      )}
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        State *
                      </label>
                      <input
                        type="text"
                        value={formData.billingAddress.state}
                        onChange={(e) => handleInputChange('billingAddress', 'state', e.target.value)}
                        className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                          errors['billingAddress.state'] ? 'border-red-500' : 'border-gray-300'
                        }`}
                      />
                      {errors['billingAddress.state'] && (
                        <p className="mt-1 text-sm text-red-600">{errors['billingAddress.state']}</p>
                      )}
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        ZIP Code *
                      </label>
                      <input
                        type="text"
                        value={formData.billingAddress.zipCode}
                        onChange={(e) => handleInputChange('billingAddress', 'zipCode', e.target.value)}
                        className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                          errors['billingAddress.zipCode'] ? 'border-red-500' : 'border-gray-300'
                        }`}
                      />
                      {errors['billingAddress.zipCode'] && (
                        <p className="mt-1 text-sm text-red-600">{errors['billingAddress.zipCode']}</p>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Payment Method */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <CreditCard className="w-5 h-5 mr-2" />
                  Payment Method
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Name on Card *
                    </label>
                    <input
                      type="text"
                      value={formData.paymentMethod.nameOnCard}
                      onChange={(e) => handleInputChange('paymentMethod', 'nameOnCard', e.target.value)}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        errors['paymentMethod.nameOnCard'] ? 'border-red-500' : 'border-gray-300'
                      }`}
                    />
                    {errors['paymentMethod.nameOnCard'] && (
                      <p className="mt-1 text-sm text-red-600">{errors['paymentMethod.nameOnCard']}</p>
                    )}
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Card Number *
                    </label>
                    <input
                      type="text"
                      value={formData.paymentMethod.cardNumber}
                      onChange={(e) => handleInputChange('paymentMethod', 'cardNumber', e.target.value)}
                      placeholder="1234 5678 9012 3456"
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        errors['paymentMethod.cardNumber'] ? 'border-red-500' : 'border-gray-300'
                      }`}
                    />
                    {errors['paymentMethod.cardNumber'] && (
                      <p className="mt-1 text-sm text-red-600">{errors['paymentMethod.cardNumber']}</p>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Expiry Date *
                      </label>
                      <input
                        type="text"
                        value={formData.paymentMethod.expiryDate}
                        onChange={(e) => handleInputChange('paymentMethod', 'expiryDate', e.target.value)}
                        placeholder="MM/YY"
                        className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                          errors['paymentMethod.expiryDate'] ? 'border-red-500' : 'border-gray-300'
                        }`}
                      />
                      {errors['paymentMethod.expiryDate'] && (
                        <p className="mt-1 text-sm text-red-600">{errors['paymentMethod.expiryDate']}</p>
                      )}
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        CVV *
                      </label>
                      <input
                        type="text"
                        value={formData.paymentMethod.cvv}
                        onChange={(e) => handleInputChange('paymentMethod', 'cvv', e.target.value)}
                        placeholder="123"
                        className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                          errors['paymentMethod.cvv'] ? 'border-red-500' : 'border-gray-300'
                        }`}
                      />
                      {errors['paymentMethod.cvv'] && (
                        <p className="mt-1 text-sm text-red-600">{errors['paymentMethod.cvv']}</p>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Order Notes */}
            <Card>
              <CardContent className="pt-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Order Notes (Optional)
                  </label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Any special instructions for your order..."
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Order Items */}
                  <div className="space-y-3">
                    {cartData.items.map((item) => (
                      <div key={item.productId} className="flex items-center space-x-3">
                        <img
                          src={item.thumbnail}
                          alt={item.name}
                          className="w-12 h-12 object-cover rounded"
                        />
                        <div className="flex-1">
                          <h4 className="font-medium text-sm text-gray-900 line-clamp-2">
                            {item.name}
                          </h4>
                          <p className="text-xs text-gray-600">Qty: {item.quantity}</p>
                        </div>
                        <p className="font-medium text-sm text-gray-900">
                          ${(item.price * item.quantity).toFixed(2)}
                        </p>
                      </div>
                    ))}
                  </div>
                  
                  <div className="border-t border-gray-200 pt-4 space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Subtotal</span>
                      <span className="font-semibold">${cartData.pricing.subtotal.toFixed(2)}</span>
                    </div>
                    
                    <div className="flex justify-between">
                      <span className="text-gray-600">Tax</span>
                      <span className="font-semibold">${cartData.pricing.tax.toFixed(2)}</span>
                    </div>
                    
                    <div className="flex justify-between">
                      <span className="text-gray-600">Shipping</span>
                      <span className="font-semibold">
                        {cartData.pricing.shipping === 0 ? 'Free' : `$${cartData.pricing.shipping.toFixed(2)}`}
                      </span>
                    </div>
                    
                    <div className="border-t border-gray-200 pt-2">
                      <div className="flex justify-between text-lg font-bold">
                        <span>Total</span>
                        <span>${cartData.pricing.total.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="pt-4">
                    <Button
                      type="submit"
                      size="lg"
                      className="w-full"
                      loading={isProcessing}
                      disabled={isProcessing}
                    >
                      {isProcessing ? 'Processing...' : 'Place Order'}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CheckoutPage;
