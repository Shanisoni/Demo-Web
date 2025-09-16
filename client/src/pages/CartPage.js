import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { useAnalytics } from '../hooks/useAnalytics';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import Button from '../components/ui/Button';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { Minus, Plus, Trash2, ShoppingBag, ArrowLeft } from 'lucide-react';
import axios from 'axios';

const CartPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { trackEvent } = useAnalytics();
  const [isUpdating, setIsUpdating] = useState(false);

  // Fetch cart
  const { data: cartData, isLoading } = useQuery(
    'cart',
    async () => {
      const response = await axios.get('/api/cart');
      return response.data.cart;
    }
  );

  // Update item quantity mutation
  const updateQuantityMutation = useMutation(
    async ({ productId, quantity }) => {
      await axios.put(`/api/cart/items/${productId}`, { quantity });
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries('cart');
        trackEvent('cart_item_quantity_updated');
      },
      onError: (error) => {
        console.error('Error updating quantity:', error);
        alert('Error updating quantity. Please try again.');
      }
    }
  );

  // Remove item mutation
  const removeItemMutation = useMutation(
    async (productId) => {
      await axios.delete(`/api/cart/items/${productId}`);
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries('cart');
        trackEvent('cart_item_removed');
      },
      onError: (error) => {
        console.error('Error removing item:', error);
        alert('Error removing item. Please try again.');
      }
    }
  );

  // Clear cart mutation
  const clearCartMutation = useMutation(
    async () => {
      await axios.delete('/api/cart');
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries('cart');
        trackEvent('cart_cleared');
      },
      onError: (error) => {
        console.error('Error clearing cart:', error);
        alert('Error clearing cart. Please try again.');
      }
    }
  );

  const handleQuantityChange = (productId, newQuantity) => {
    if (newQuantity < 1) return;
    
    setIsUpdating(true);
    updateQuantityMutation.mutate(
      { productId, quantity: newQuantity },
      {
        onSettled: () => setIsUpdating(false)
      }
    );
  };

  const handleRemoveItem = (productId) => {
    if (window.confirm('Are you sure you want to remove this item from your cart?')) {
      removeItemMutation.mutate(productId);
    }
  };

  const handleClearCart = () => {
    if (window.confirm('Are you sure you want to clear your cart?')) {
      clearCartMutation.mutate();
    }
  };

  const handleCheckout = () => {
    trackEvent('checkout_started', {
      cartValue: cartData?.pricing?.total || 0,
      itemCount: cartData?.items?.length || 0
    });
    navigate('/checkout');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading cart..." />
      </div>
    );
  }

  const cart = cartData;
  const items = cart?.items || [];

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center py-16">
            <ShoppingBag className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Your cart is empty</h1>
            <p className="text-gray-600 mb-8">Looks like you haven't added any items to your cart yet.</p>
            <Link to="/products">
              <Button size="lg">
                <ArrowLeft className="w-5 h-5 mr-2" />
                Continue Shopping
              </Button>
            </Link>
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
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Shopping Cart</h1>
          <p className="text-lg text-gray-600">
            {items.length} item{items.length !== 1 ? 's' : ''} in your cart
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle>Cart Items</CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleClearCart}
                    disabled={clearCartMutation.isLoading}
                  >
                    Clear Cart
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {items.map((item) => (
                    <div key={item.productId} className="flex items-center space-x-4 p-4 border border-gray-200 rounded-lg">
                      <img
                        src={item.thumbnail}
                        alt={item.name}
                        className="w-20 h-20 object-cover rounded-lg"
                      />
                      
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg text-gray-900 mb-1">
                          {item.name}
                        </h3>
                        <p className="text-gray-600">${item.price}</p>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleQuantityChange(item.productId, item.quantity - 1)}
                          disabled={isUpdating || item.quantity <= 1}
                          className="p-1 hover:bg-gray-100 rounded disabled:opacity-50"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-8 text-center">{item.quantity}</span>
                        <button
                          onClick={() => handleQuantityChange(item.productId, item.quantity + 1)}
                          disabled={isUpdating}
                          className="p-1 hover:bg-gray-100 rounded disabled:opacity-50"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                      
                      <div className="text-right">
                        <p className="font-semibold text-lg text-gray-900">
                          ${(item.price * item.quantity).toFixed(2)}
                        </p>
                      </div>
                      
                      <button
                        onClick={() => handleRemoveItem(item.productId)}
                        disabled={removeItemMutation.isLoading}
                        className="p-2 text-red-600 hover:bg-red-50 rounded disabled:opacity-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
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
                  <div className="flex justify-between">
                    <span className="text-gray-600">Subtotal</span>
                    <span className="font-semibold">${cart.pricing.subtotal.toFixed(2)}</span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span className="text-gray-600">Tax</span>
                    <span className="font-semibold">${cart.pricing.tax.toFixed(2)}</span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span className="text-gray-600">Shipping</span>
                    <span className="font-semibold">
                      {cart.pricing.shipping === 0 ? 'Free' : `$${cart.pricing.shipping.toFixed(2)}`}
                    </span>
                  </div>
                  
                  <div className="border-t border-gray-200 pt-4">
                    <div className="flex justify-between text-lg font-bold">
                      <span>Total</span>
                      <span>${cart.pricing.total.toFixed(2)}</span>
                    </div>
                  </div>
                  
                  <div className="pt-4">
                    <Button
                      size="lg"
                      className="w-full"
                      onClick={handleCheckout}
                    >
                      Proceed to Checkout
                    </Button>
                  </div>
                  
                  <div className="pt-4">
                    <Link to="/products">
                      <Button variant="outline" className="w-full">
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Continue Shopping
                      </Button>
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartPage;
