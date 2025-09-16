import { useState, useEffect, createContext, useContext } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import toast from 'react-hot-toast';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  // Check if user is logged in
  const { data: userData, isLoading: userLoading } = useQuery(
    'user',
    async () => {
      const response = await axios.get('/api/auth/me', {
        withCredentials: true
      });
      return response.data.user;
    },
    {
      retry: false,
      onError: () => {
        setUser(null);
      }
    }
  );

  // Login mutation
  const loginMutation = useMutation(
    async ({ email, password }) => {
      const response = await axios.post('/api/auth/login', {
        email,
        password
      }, {
        withCredentials: true
      });
      return response.data;
    },
    {
      onSuccess: (data) => {
        setUser(data.user);
        queryClient.setQueryData('user', data.user);
        toast.success('Login successful!');
      },
      onError: (error) => {
        toast.error(error.response?.data?.error || 'Login failed');
      }
    }
  );

  // Register mutation
  const registerMutation = useMutation(
    async ({ firstName, lastName, email, password }) => {
      const response = await axios.post('/api/auth/register', {
        firstName,
        lastName,
        email,
        password
      }, {
        withCredentials: true
      });
      return response.data;
    },
    {
      onSuccess: (data) => {
        setUser(data.user);
        queryClient.setQueryData('user', data.user);
        toast.success('Registration successful!');
      },
      onError: (error) => {
        toast.error(error.response?.data?.error || 'Registration failed');
      }
    }
  );

  // Logout mutation
  const logoutMutation = useMutation(
    async () => {
      await axios.post('/api/auth/logout', {}, {
        withCredentials: true
      });
    },
    {
      onSuccess: () => {
        setUser(null);
        queryClient.clear();
        toast.success('Logged out successfully');
      },
      onError: (error) => {
        toast.error('Logout failed');
        console.error('Logout error:', error);
      }
    }
  );

  // Update user profile
  const updateProfileMutation = useMutation(
    async (profileData) => {
      const response = await axios.put('/api/users/profile', profileData, {
        withCredentials: true
      });
      return response.data;
    },
    {
      onSuccess: (data) => {
        setUser(data.user);
        queryClient.setQueryData('user', data.user);
        toast.success('Profile updated successfully');
      },
      onError: (error) => {
        toast.error(error.response?.data?.error || 'Profile update failed');
      }
    }
  );

  // Update user state when data changes
  useEffect(() => {
    if (userData) {
      setUser(userData);
    }
    setLoading(userLoading);
  }, [userData, userLoading]);

  const value = {
    user,
    loading,
    login: loginMutation.mutate,
    register: registerMutation.mutate,
    logout: logoutMutation.mutate,
    updateProfile: updateProfileMutation.mutate,
    isLoggingIn: loginMutation.isLoading,
    isRegistering: registerMutation.isLoading,
    isLoggingOut: logoutMutation.isLoading,
    isUpdatingProfile: updateProfileMutation.isLoading
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
