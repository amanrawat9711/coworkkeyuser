import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { fetchByPersonnelId } from '../api'; 
import {
  Package,
  Tag,
  BarChart3,
  Calendar,
  User,
  DollarSign,
  Hash,
  Info,
  CheckCircle,
  XCircle,
  AlertCircle,
  Eye,
  Edit,
  RefreshCw,
  Search,
  Filter,
  ChevronRight,
  Home,
  Download,
  Printer,
  ExternalLink,
  Clock,
  MoreVertical,
  ArrowUpDown
} from 'lucide-react';

const Assets = () => {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortConfig, setSortConfig] = useState({ key: 'name', direction: 'asc' });
  
  // Get personnel_id from localStorage
  const getPersonnelId = () => {
    try {
      const userData = localStorage.getItem('user');
      if (userData) {
        const user = JSON.parse(userData);
        return user.personnel_id || user.id;
      }
    } catch (err) {
      console.error('Error parsing user data:', err);
    }
    return null;
  };

  // Get user name from localStorage
  const getUserName = () => {
    try {
      const userData = localStorage.getItem('user');
      if (userData) {
        const user = JSON.parse(userData);
        return user.name || 'User';
      }
    } catch (err) {
      console.error('Error parsing user data:', err);
    }
    return 'User';
  };

  // Helper method to determine asset status
  const getAssetStatus = (asset) => {
    // If it has assigned serial numbers, it's in use
    if (asset.assigned_quantity > 0) {
      return 'assigned';
    }
    return 'available';
  };

  // Fetch assets by personnel ID
  const fetchAssets = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const personnelId = getPersonnelId();
      console.log('👤 Personnel ID from localStorage:', personnelId);
      
      if (!personnelId) {
        throw new Error('No personnel ID found. Please log in again.');
      }
      
      console.log('🚀 Calling API with:', { personnel_id: personnelId });
      
      // Call the API with proper payload
      const response = await fetchByPersonnelId(personnelId);
      
      console.log('📦 Full API Response:', response);
      
      // Handle the response structure
      let assetsData = [];
      
      if (response && response.body && response.body.assets) {
        console.log('✅ Using response.body.assets');
        assetsData = response.body.assets;
      } else if (response && response.assets) {
        console.log('✅ Using response.assets');
        assetsData = response.assets;
      } else if (response && Array.isArray(response)) {
        console.log('✅ Using response directly');
        assetsData = response;
      }
      
      console.log('📊 Raw assets data:', assetsData);
      
      // Transform the assets data
      if (assetsData.length > 0) {
        const transformedAssets = assetsData.map(asset => ({
          id: asset.asset_id || asset.id,
          asset_id: asset.asset_id,
          name: asset.name || 'Unnamed Asset',
          description: asset.description || 'No description',
          item_code: asset.item_code || 'N/A',
          category: asset.category || 'Uncategorized',
          sub_category: asset.sub_category || '',
          source: asset.source || 'store',
          creator: asset.creator || 'System',
          assigned_quantity: asset.assigned_quantity || 0,
          quantity_available: asset.quantity_available || 0,
          assigned_serial_count: asset.assigned_serial_count || 0,
          serial_numbers: asset.serial_numbers || [],
          location: asset.location,
          status: getAssetStatus(asset),
          // For display purposes
          quantity: asset.assigned_quantity || 0,
          total_price: '0.00', // Add price if available from API
          price: '0.00'
        }));
        
        console.log('🔄 Transformed assets:', transformedAssets);
        setAssets(transformedAssets);
      } else {
        console.log('📭 No assets data found');
        setAssets([]);
      }
      
    } catch (err) {
      console.error('❌ Error fetching assets:', err);
      
      // Provide user-friendly error message
      if (err.message && err.message.includes('422')) {
        setError('Invalid request format. Please contact support.');
      } else if (err.message && err.message.includes('404')) {
        setError('Assets endpoint not found.');
      } else if (err.message && (err.message.includes('401') || err.message.includes('403'))) {
        setError('Session expired. Please log in again.');
      } else if (err.message && err.message.includes('Network Error')) {
        setError('Network error. Please check your internet connection.');
      } else {
        setError(err.message || 'Failed to load assets. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssets();
  }, []);

  // Get unique categories from assets
  const categories = useMemo(() => {
    const uniqueCategories = [...new Set(assets.map(asset => asset.category).filter(Boolean))];
    return uniqueCategories.sort();
  }, [assets]);

  // Filter and sort assets
  const filteredAndSortedAssets = useMemo(() => {
    let filtered = [...assets];
    
    // Apply search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(asset =>
        (asset.name?.toLowerCase() || '').includes(term) ||
        (asset.description?.toLowerCase() || '').includes(term) ||
        (asset.item_code?.toLowerCase() || '').includes(term) ||
        (asset.category?.toLowerCase() || '').includes(term) ||
        (asset.sub_category?.toLowerCase() || '').includes(term)
      );
    }
    
    // Apply status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(asset => asset.status === statusFilter);
    }
    
    // Apply category filter
    if (categoryFilter !== 'all') {
      filtered = filtered.filter(asset => asset.category === categoryFilter);
    }
    
    // Apply sorting
    filtered.sort((a, b) => {
      let aValue = a[sortConfig.key] || '';
      let bValue = b[sortConfig.key] || '';
      
      // Handle numeric sorting
      if (sortConfig.key === 'assigned_quantity' || sortConfig.key === 'quantity_available') {
        aValue = parseFloat(aValue) || 0;
        bValue = parseFloat(bValue) || 0;
      }
      
      if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
    
    return filtered;
  }, [assets, searchTerm, statusFilter, categoryFilter, sortConfig]);

  // Handle sort
  const handleSort = (key) => {
    setSortConfig(current => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  // Get status badge color
  const getStatusColor = (status) => {
    switch ((status || '').toLowerCase()) {
      case 'available':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'assigned':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'in_use':
      case 'in-use':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'maintenance':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'reserved':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'damaged':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  // Stats calculations
  const stats = useMemo(() => {
    const totalAssets = assets.length;
    const assignedAssets = assets.filter(a => a.status === 'assigned').length;
    const totalAssignedQuantity = assets.reduce((sum, asset) => sum + (asset.assigned_quantity || 0), 0);
    const totalSerialCount = assets.reduce((sum, asset) => sum + (asset.assigned_serial_count || 0), 0);
    
    return {
      totalAssets,
      assignedAssets,
      totalAssignedQuantity,
      totalSerialCount
    };
  }, [assets]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="inline-flex items-center justify-center p-4">
            <RefreshCw className="w-8 h-8 text-orange-600 animate-spin mr-3" />
            <div className="text-left">
              <div className="text-lg font-semibold text-gray-800">Loading Assets</div>
              <div className="text-sm text-gray-600">Fetching your assigned assets...</div>
              <div className="text-xs text-gray-500 mt-2">
                Personnel ID: {getPersonnelId() || 'Loading...'}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-sm p-6 md:p-8 max-w-md w-full text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-800 mb-2">Error Loading Assets</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          
          <div className="text-xs text-gray-500 mb-6 p-3 bg-gray-50 rounded border border-gray-200 text-left">
            <div className="font-medium mb-2">Debug Info:</div>
            <div><strong>Personnel ID:</strong> {getPersonnelId() || 'Not found'}</div>
            <div><strong>User Name:</strong> {getUserName()}</div>
            <div><strong>API Endpoint:</strong> assets/fetchByPersonnelId</div>
            <div><strong>Method:</strong> POST</div>
          </div>
          
          <div className="space-y-3">
            <button
              onClick={fetchAssets}
              className="w-full bg-orange-600 hover:bg-orange-700 text-white font-medium py-2.5 px-4 rounded-lg transition-colors flex items-center justify-center"
            >
              <RefreshCw className="w-4 h-4 inline mr-2" />
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center mb-4">
            <Link
              to="/dashboard"
              className="flex items-center text-sm text-gray-500 hover:text-gray-700 mr-3"
            >
              <Home className="w-4 h-4 mr-1" />
              Dashboard
            </Link>
            <ChevronRight className="w-4 h-4 text-gray-400 mr-3" />
            <span className="text-sm font-medium text-gray-700">Assets</span>
          </div>
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">My Assets</h1>
              <p className="text-gray-600 mt-2">View and manage all assets assigned to you</p>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <div className="text-sm text-gray-500">
                  Showing assets for: <span className="font-semibold">{getUserName()}</span>
                </div>
                <span className="text-gray-300">•</span>
                <div className="text-sm text-gray-500">
                  Personnel ID: <span className="font-semibold">{getPersonnelId()}</span>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <button
                onClick={fetchAssets}
                className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                title="Refresh"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors text-sm font-medium flex items-center">
                <Download className="w-4 h-4 inline mr-2" />
                Export
              </button>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="text-sm font-medium text-gray-500">Total Asset Types</div>
              <Package className="w-5 h-5 text-orange-600" />
            </div>
            <div className="text-3xl font-bold text-gray-900">{stats.totalAssets}</div>
            <div className="text-sm text-gray-500 mt-1">Different types assigned</div>
          </div>
          
          <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="text-sm font-medium text-gray-500">Assigned Types</div>
              <CheckCircle className="w-5 h-5 text-blue-600" />
            </div>
            <div className="text-3xl font-bold text-gray-900">{stats.assignedAssets}</div>
            <div className="text-sm text-gray-500 mt-1">Currently in use</div>
          </div>
          
          <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="text-sm font-medium text-gray-500">Total Quantity</div>
              <Hash className="w-5 h-5 text-green-600" />
            </div>
            <div className="text-3xl font-bold text-gray-900">{stats.totalAssignedQuantity}</div>
            <div className="text-sm text-gray-500 mt-1">Items assigned to you</div>
          </div>
          
          <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="text-sm font-medium text-gray-500">Serial Numbers</div>
              <Tag className="w-5 h-5 text-purple-600" />
            </div>
            <div className="text-3xl font-bold text-gray-900">{stats.totalSerialCount}</div>
            <div className="text-sm text-gray-500 mt-1">Individual serials</div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search assets by name, code, category, or description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-300"
              />
            </div>
            
            <div className="flex flex-wrap gap-3">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="py-2.5 px-3 text-sm border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-orange-500 focus:border-orange-300 min-w-[120px]"
              >
                <option value="all">All Status</option>
                <option value="assigned">Assigned</option>
                <option value="available">Available</option>
              </select>
              
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="py-2.5 px-3 text-sm border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-orange-500 focus:border-orange-300 min-w-[140px]"
              >
                <option value="all">All Categories</option>
                {categories.map(category => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
              
              <button
                onClick={() => {
                  setSearchTerm('');
                  setStatusFilter('all');
                  setCategoryFilter('all');
                }}
                className="px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-lg border border-gray-300 transition-colors"
              >
                Clear Filters
              </button>
            </div>
          </div>
        </div>

        {/* Assets Table */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-orange-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-orange-900 uppercase tracking-wider">
                    <button
                      onClick={() => handleSort('name')}
                      className="flex items-center hover:text-orange-700"
                    >
                      Asset Name
                      <ArrowUpDown className="w-3 h-3 ml-1" />
                    </button>
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-orange-900 uppercase tracking-wider">
                    <button
                      onClick={() => handleSort('item_code')}
                      className="flex items-center hover:text-orange-700"
                    >
                      Item Code
                      <ArrowUpDown className="w-3 h-3 ml-1" />
                    </button>
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-orange-900 uppercase tracking-wider">
                    <button
                      onClick={() => handleSort('category')}
                      className="flex items-center hover:text-orange-700"
                    >
                      Category
                      <ArrowUpDown className="w-3 h-3 ml-1" />
                    </button>
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-orange-900 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-orange-900 uppercase tracking-wider">
                    <button
                      onClick={() => handleSort('assigned_quantity')}
                      className="flex items-center hover:text-orange-700"
                    >
                      Quantity
                      <ArrowUpDown className="w-3 h-3 ml-1" />
                    </button>
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-orange-900 uppercase tracking-wider">
                    Serial Numbers
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-orange-900 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredAndSortedAssets.length > 0 ? (
                  filteredAndSortedAssets.map((asset) => (
                    <tr key={asset.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10 bg-orange-100 rounded-lg flex items-center justify-center">
                            <Package className="h-5 w-5 text-orange-600" />
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">
                              {asset.name}
                            </div>
                            <div className="text-sm text-gray-500">
                              {asset.description}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900 font-mono">{asset.item_code}</div>
                        <div className="text-xs text-gray-500">Source: {asset.source}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">{asset.category}</div>
                        <div className="text-xs text-gray-500">{asset.sub_category}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(asset.status)}`}>
                          {asset.status?.charAt(0).toUpperCase() + asset.status?.slice(1) || 'Unknown'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">
                          Assigned: {asset.assigned_quantity || 0}
                        </div>
                        <div className="text-xs text-gray-500">
                          Available: {asset.quantity_available || 0}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">
                          {asset.assigned_serial_count || 0} serials
                        </div>
                        <div className="text-xs text-gray-500 mt-1 max-w-xs">
                          {asset.serial_numbers && asset.serial_numbers.length > 0 ? (
                            <div className="truncate">
                              {asset.serial_numbers.map(sn => sn.serial_number).join(', ')}
                            </div>
                          ) : (
                            'No serials'
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => {
                              console.log('View asset details:', asset);
                              alert(`Asset Details:\n\nName: ${asset.name}\nItem Code: ${asset.item_code}\nCategory: ${asset.category}\nAssigned Quantity: ${asset.assigned_quantity}\nSerial Numbers: ${asset.serial_numbers?.map(sn => sn.serial_number).join(', ') || 'None'}`);
                            }}
                            className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded transition-colors"
                            title="More Options"
                            onClick={() => {
                              console.log('Asset full data:', asset);
                            }}
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className="px-6 py-12 text-center">
                      <div className="text-gray-500">
                        <Package className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                        <div className="font-medium text-gray-900 mb-2">No assets found</div>
                        <div className="text-sm">
                          {searchTerm || statusFilter !== 'all' || categoryFilter !== 'all' 
                            ? 'Try adjusting your filters' 
                            : 'No assets are currently assigned to you'}
                        </div>
                        <div className="text-xs text-gray-500 mt-2">
                          Personnel ID: {getPersonnelId()} | User: {getUserName()}
                        </div>
                        <button
                          onClick={fetchAssets}
                          className="mt-4 px-4 py-2 text-sm font-medium text-orange-600 hover:text-orange-700 hover:bg-orange-50 rounded-lg transition-colors flex items-center justify-center mx-auto"
                        >
                          <RefreshCw className="w-4 h-4 mr-2" />
                          Refresh List
                        </button>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          
          {/* Pagination/Footer */}
          {filteredAndSortedAssets.length > 0 && (
            <div className="px-6 py-4 border-t border-gray-200">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="text-sm text-gray-500">
                  Showing <span className="font-medium">{filteredAndSortedAssets.length}</span> of{' '}
                  <span className="font-medium">{assets.length}</span> asset types
                </div>
                <div className="text-sm text-gray-500">
                  <div className="flex items-center gap-2">
                    <span>Categories available:</span>
                    <span className="font-medium">{categories.length}</span>
                    {categoryFilter !== 'all' && (
                      <span className="bg-orange-100 text-orange-800 px-2 py-0.5 rounded text-xs">
                        Filtered: {categoryFilter}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default Assets;