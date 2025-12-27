import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Eye,
  Download,
  Printer,
  MoreVertical,
  CheckCircle,
  XCircle,
  Filter,
  Search,
  ChevronDown,
  ChevronRight,
  Building,
  User,
  CreditCard,
  Check,
  X,
  AlertCircle,
  RefreshCw,
  ExternalLink,
  FileText,
  ArrowUpDown,
  Plus,
  Trash2,
  Edit,
  Calendar as CalendarIcon,
  Clock as ClockIcon,
  Building as BuildingIcon,
  User as UserIcon,
  CreditCard as CreditCardIcon,
  Check as CheckIcon,
  X as XIcon,
  ArrowDownToLine
} from 'lucide-react';
import { getAllConferenceBookings, cancelConferenceBooking } from '../api';

// CSV Export Function
const exportBookingsToCSV = (bookings, fileName = "conference_bookings") => {
  if (!bookings || bookings.length === 0) {
    alert('No bookings to export!');
    return;
  }

  // Define CSV headers
  const headers = [
    'Booking ID',
    'Title',
    'Booking Date',
    'Start Time',
    'End Time',
    'Duration',
    'Room Name',
    'Room Code',
    'Room Capacity',
    'Customer Name',
    'Customer Email',
    'Customer Phone',
    'Status',
    'Demo Type',
    'Demo Hours Used',
    'Price Per Hour',
    'Total Cost',
    'Created At'
  ];

  // Helper function to calculate duration
  const calculateDuration = (startTime, endTime) => {
    if (!startTime || !endTime) return 'N/A';
    
    const [startHour, startMin] = startTime.split(':').map(Number);
    const [endHour, endMin] = endTime.split(':').map(Number);
    
    let hours = endHour - startHour;
    let minutes = endMin - startMin;
    
    if (minutes < 0) {
      hours -= 1;
      minutes += 60;
    }
    
    return `${hours}h ${minutes}m`;
  };

  // Helper function to calculate cost
  const calculateCost = (booking) => {
    if (booking.is_free_demo === 1) {
      return '0.00';
    }
    
    const pricePerHour = parseFloat(booking.room?.price_per_hour || 0);
    const startTime = booking.start_time || '00:00';
    const endTime = booking.end_time || '00:00';
    
    const [startHour, startMin] = startTime.split(':').map(Number);
    const [endHour, endMin] = endTime.split(':').map(Number);
    
    let hours = endHour - startHour;
    let minutes = endMin - startMin;
    
    if (minutes < 0) {
      hours -= 1;
      minutes += 60;
    }
    
    const totalHours = hours + (minutes / 60);
    return (totalHours * pricePerHour).toFixed(2);
  };

  // Create CSV content
  const csvContent = [
    headers.join(','),
    ...bookings.map(booking => {
      const duration = calculateDuration(booking.start_time, booking.end_time);
      const totalCost = calculateCost(booking);
      const demoType = booking.is_free_demo === 1 ? 'Free Demo' : 'Paid';
      
      return [
        `"${booking.id || ''}"`,
        `"${booking.title || 'Untitled Booking'}"`,
        `"${booking.booking_date || ''}"`,
        `"${booking.start_time || ''}"`,
        `"${booking.end_time || ''}"`,
        `"${duration}"`,
        `"${booking.room?.name || ''}"`,
        `"${booking.room?.room_code || ''}"`,
        `"${booking.room?.capacity || ''}"`,
        `"${booking.customer?.customer_name || ''}"`,
        `"${booking.customer?.contact_email || ''}"`,
        `"${booking.customer?.contact_phone || ''}"`,
        `"${booking.status || ''}"`,
        `"${demoType}"`,
        `"${booking.demo_hours_used || 0}"`,
        `"${booking.room?.price_per_hour || 0}"`,
        `"${totalCost}"`,
        `"${booking.created_at || ''}"`
      ].join(',');
    })
  ].join('\n');

  // Create blob and download
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${fileName}_${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// Conference Bookings Page
const MyBookingsCompact = () => {
  const [bookings, setBookings] = useState([]);
  const [filteredBookings, setFilteredBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFilters, setSelectedFilters] = useState({
    status: 'all',
    dateRange: 'all',
    demoType: 'all'
  });
  const [sortBy, setSortBy] = useState('date-desc');
  const [selectedBookings, setSelectedBookings] = useState([]);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [bookingToCancel, setBookingToCancel] = useState(null);
  const [canceling, setCanceling] = useState(false);

  // Fetch data on component mount
  useEffect(() => {
    fetchBookings();
  }, []);

  // Update filtered bookings when filters change
  useEffect(() => {
    filterAndSortBookings();
  }, [bookings, searchTerm, selectedFilters, sortBy]);

  // Fetch bookings data
  const fetchBookings = async () => {
    setLoading(true);
    try {
      const response = await getAllConferenceBookings();
      console.log('Bookings API Response:', response);

      if (response?.success && Array.isArray(response.data)) {
        setBookings(response.data);
      } else if (response?.ok && Array.isArray(response.body?.data)) {
        setBookings(response.body.data);
      } else {
        console.warn('Unexpected API response format:', response);
        setBookings([]);
      }
    } catch (error) {
      console.error('Error fetching bookings:', error);
      setBookings([]);
    } finally {
      setLoading(false);
    }
  };

  // Filter and sort bookings
  const filterAndSortBookings = () => {
    let res = [...bookings];

    // Search filter
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      res = res.filter(booking => {
        const title = booking.title || '';
        const roomName = booking.room?.name || '';
        const roomCode = booking.room?.room_code || '';
        const customerName = booking.customer?.customer_name || '';
        
        return (
          title.toLowerCase().includes(q) ||
          roomName.toLowerCase().includes(q) ||
          roomCode.toLowerCase().includes(q) ||
          customerName.toLowerCase().includes(q)
        );
      });
    }

    // Status filter
    if (selectedFilters.status !== 'all') {
      res = res.filter(booking => {
        const status = booking.status || '';
        return status.toLowerCase() === selectedFilters.status.toLowerCase();
      });
    }

    // Demo type filter
    if (selectedFilters.demoType !== 'all') {
      res = res.filter(booking => {
        const isFreeDemo = booking.is_free_demo === 1;
        return selectedFilters.demoType === 'free' ? isFreeDemo : !isFreeDemo;
      });
    }

    // Date range filter
    if (selectedFilters.dateRange !== 'all') {
      const now = new Date();
      res = res.filter(booking => {
        const bookingDate = booking.booking_date ? new Date(booking.booking_date) : new Date();
        
        if (isNaN(bookingDate.getTime())) return true;
        
        switch (selectedFilters.dateRange) {
          case 'today':
            return bookingDate.toDateString() === now.toDateString();
          case 'tomorrow':
            const tomorrow = new Date(now);
            tomorrow.setDate(tomorrow.getDate() + 1);
            return bookingDate.toDateString() === tomorrow.toDateString();
          case 'week':
            const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            return bookingDate >= weekAgo;
          case 'upcoming':
            return bookingDate >= now;
          case 'past':
            return bookingDate < now;
          default:
            return true;
        }
      });
    }

    // Sorting
    res.sort((a, b) => {
      const getDate = (booking) => {
        return booking.booking_date ? new Date(booking.booking_date) : new Date(0);
      };
      
      const dateA = getDate(a);
      const dateB = getDate(b);
      
      if (sortBy === 'date-desc') return dateB - dateA;
      if (sortBy === 'date-asc') return dateA - dateB;
      
      if (sortBy === 'status') {
        const statusOrder = { confirmed: 1, pending: 2, cancelled: 3 };
        const statusA = (a.status || '').toLowerCase();
        const statusB = (b.status || '').toLowerCase();
        return (statusOrder[statusA] || 99) - (statusOrder[statusB] || 99);
      }
      
      if (sortBy === 'room') {
        const roomA = (a.room?.name || '').toLowerCase();
        const roomB = (b.room?.name || '').toLowerCase();
        return roomA.localeCompare(roomB);
      }
      
      return 0;
    });

    setFilteredBookings(res);
  };

  // Configuration mappings
  const statusConfig = {
    confirmed: { 
      color: 'bg-green-50 text-green-700 border-green-200', 
      icon: <CheckCircle size={12} />,
      label: 'Confirmed' 
    },
    pending: { 
      color: 'bg-yellow-50 text-yellow-700 border-yellow-200', 
      icon: <Clock size={12} />,
      label: 'Pending' 
    },
    cancelled: { 
      color: 'bg-red-50 text-red-700 border-red-200', 
      icon: <XCircle size={12} />,
      label: 'Cancelled' 
    }
  };

  const demoTypeConfig = {
    free: { color: 'bg-blue-50 text-blue-700', label: 'Free Demo' },
    paid: { color: 'bg-purple-50 text-purple-700', label: 'Paid' }
  };

  // Filter options
  const filterOptions = {
    status: [
      { id: 'all', label: 'All Status' },
      { id: 'confirmed', label: 'Confirmed' },
      { id: 'pending', label: 'Pending' },
      { id: 'cancelled', label: 'Cancelled' }
    ],
    dateRange: [
      { id: 'all', label: 'All Dates' },
      { id: 'today', label: 'Today' },
      { id: 'tomorrow', label: 'Tomorrow' },
      { id: 'week', label: 'This Week' },
      { id: 'upcoming', label: 'Upcoming' },
      { id: 'past', label: 'Past' }
    ],
    demoType: [
      { id: 'all', label: 'All Types' },
      { id: 'free', label: 'Free Demo' },
      { id: 'paid', label: 'Paid' }
    ]
  };

  const sortOptions = [
    { id: 'date-desc', label: 'Newest First' },
    { id: 'date-asc', label: 'Oldest First' },
    { id: 'status', label: 'Status' },
    { id: 'room', label: 'Room' }
  ];

  // Event handlers
  const handleFilterChange = (type, value) => {
    setSelectedFilters(prev => ({ ...prev, [type]: value }));
  };

  const toggleSelectAll = () => {
    setSelectedBookings(prev => 
      prev.length === filteredBookings.length 
        ? [] 
        : filteredBookings.map(b => b.id)
    );
  };

  const toggleBookingSelection = (id) => {
    setSelectedBookings(prev => 
      prev.includes(id) 
        ? prev.filter(x => x !== id) 
        : [...prev, id]
    );
  };

  const handleExportSelected = () => {
    if (selectedBookings.length === 0) {
      alert('Please select bookings to export first!');
      return;
    }
    
    const selectedBookingsData = filteredBookings.filter(booking => 
      selectedBookings.includes(booking.id)
    );
    
    exportBookingsToCSV(selectedBookingsData, 'selected_conference_bookings');
  };

  const handleExportAll = () => {
    exportBookingsToCSV(filteredBookings, 'all_conference_bookings');
  };

  const handleRefresh = () => {
    setLoading(true);
    fetchBookings();
  };

  const handleCancelBooking = async () => {
    if (!bookingToCancel) return;

    setCanceling(true);
    try {
      const response = await cancelConferenceBooking(bookingToCancel.id);
      
      if (response?.success || response?.ok) {
        alert('Booking cancelled successfully!');
        setShowCancelModal(false);
        setBookingToCancel(null);
        fetchBookings();
      } else {
        alert('Failed to cancel booking: ' + (response.body?.message || 'Unknown error'));
      }
    } catch (error) {
      console.error('Error cancelling booking:', error);
      alert('Failed to cancel booking. Please try again.');
    } finally {
      setCanceling(false);
    }
  };

  const openCancelModal = (booking) => {
    setBookingToCancel(booking);
    setShowCancelModal(true);
  };

  // Utility functions
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return isNaN(date.getTime()) 
      ? 'Invalid Date' 
      : date.toLocaleDateString('en-US', { 
          weekday: 'short',
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });
  };

  const formatTime = (timeString) => {
    if (!timeString) return 'N/A';
    return timeString;
  };

  const getStatusConfig = (status) => {
    if (!status) return statusConfig.pending;
    const config = statusConfig[status.toLowerCase()];
    return config || statusConfig.pending;
  };

  const getDemoTypeConfig = (isFreeDemo) => {
    return isFreeDemo === 1 ? demoTypeConfig.free : demoTypeConfig.paid;
  };

  const calculateDuration = (startTime, endTime) => {
    if (!startTime || !endTime) return 'N/A';
    
    const [startHour, startMin] = startTime.split(':').map(Number);
    const [endHour, endMin] = endTime.split(':').map(Number);
    
    let hours = endHour - startHour;
    let minutes = endMin - startMin;
    
    if (minutes < 0) {
      hours -= 1;
      minutes += 60;
    }
    
    return `${hours} hour${hours !== 1 ? 's' : ''}${minutes > 0 ? ` ${minutes} min` : ''}`;
  };

  const calculateCost = (booking) => {
    if (booking.is_free_demo === 1) {
      return 'Free (Demo)';
    }
    
    const pricePerHour = parseFloat(booking.room?.price_per_hour || 0);
    const startTime = booking.start_time || '00:00';
    const endTime = booking.end_time || '00:00';
    
    const [startHour, startMin] = startTime.split(':').map(Number);
    const [endHour, endMin] = endTime.split(':').map(Number);
    
    let hours = endHour - startHour;
    let minutes = endMin - startMin;
    
    if (minutes < 0) {
      hours -= 1;
      minutes += 60;
    }
    
    const totalHours = hours + (minutes / 60);
    const totalCost = totalHours * pricePerHour;
    
    return `₹${totalCost.toFixed(2)}`;
  };

  return (
    <div className="min-h-screen bg-white p-4 sm:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h1 className="text-2xl font-semibold text-gray-800">My Conference Bookings</h1>
            <p className="text-sm text-gray-500">View and manage your conference room bookings</p>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={handleExportAll}
              disabled={filteredBookings.length === 0 || loading}
              className="inline-flex items-center gap-2 px-3 py-2 bg-white text-orange-600 border border-orange-200 rounded-md hover:bg-orange-50 text-sm transition"
            >
              <ArrowDownToLine size={16} />
              Export All CSV
            </button>
            <button 
              onClick={handleRefresh} 
              className="text-sm px-3 py-2 border rounded-md bg-white border-gray-100 hover:bg-gray-50 flex items-center gap-2"
              disabled={loading}
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
          <div className="bg-gray-50 border border-gray-100 rounded-md p-3 text-sm">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-gray-500">Total Bookings</div>
                <div className="text-lg font-semibold text-gray-800">{bookings.length}</div>
              </div>
              <div className="w-8 h-8 bg-orange-100 rounded-md flex items-center justify-center">
                <Calendar size={16} className="text-orange-600"/>
              </div>
            </div>
          </div>

          <div className="bg-gray-50 border border-gray-100 rounded-md p-3 text-sm">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-gray-500">Confirmed</div>
                <div className="text-lg font-semibold text-green-600">
                  {bookings.filter(b => b.status === 'confirmed').length}
                </div>
              </div>
              <div className="w-8 h-8 bg-green-50 rounded-md flex items-center justify-center">
                <CheckCircle size={16} className="text-green-600"/>
              </div>
            </div>
          </div>

          <div className="bg-gray-50 border border-gray-100 rounded-md p-3 text-sm">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-gray-500">Pending</div>
                <div className="text-lg font-semibold text-yellow-600">
                  {bookings.filter(b => b.status === 'pending').length}
                </div>
              </div>
              <div className="w-8 h-8 bg-yellow-50 rounded-md flex items-center justify-center">
                <Clock size={16} className="text-yellow-600"/>
              </div>
            </div>
          </div>

          <div className="bg-gray-50 border border-gray-100 rounded-md p-3 text-sm">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-gray-500">Free Demo Hours Used</div>
                <div className="text-lg font-semibold text-blue-600">
                  {bookings.reduce((sum, b) => sum + (b.demo_hours_used || 0), 0)}
                </div>
              </div>
              <div className="w-8 h-8 bg-blue-50 rounded-md flex items-center justify-center">
                <CreditCard size={16} className="text-blue-600"/>
              </div>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="bg-white border border-gray-100 rounded-md p-3 mb-4">
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="flex-1 relative">
              <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input 
                value={searchTerm} 
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Search by title, room, or customer..." 
                className="w-full pl-10 pr-3 py-2 border border-gray-100 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              />
            </div>

            <div className="w-44">
              <select 
                value={sortBy} 
                onChange={e => setSortBy(e.target.value)}
                className="w-full p-2 border border-gray-100 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              >
                {sortOptions.map(s => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>

            {selectedBookings.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">{selectedBookings.length} selected</span>
                <button 
                  onClick={handleExportSelected}
                  className="inline-flex items-center gap-2 px-3 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 text-sm transition"
                >
                  <ArrowDownToLine size={14} />
                  Export Selected
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2 mt-3 items-center text-sm">
            <div className="flex items-center gap-2">
              <Filter size={14} className="text-gray-500"/>
              <span className="text-sm text-gray-700 font-medium">Filters</span>
            </div>
            
            {Object.entries(selectedFilters).map(([k, v]) => 
              v === 'all' ? null : (
                <button 
                  key={k}
                  onClick={() => handleFilterChange(k, 'all')}
                  className="px-2 py-1 bg-orange-50 rounded-md text-orange-700 text-sm hover:bg-orange-100 flex items-center gap-1"
                >
                  {filterOptions[k].find(o => o.id === v)?.label}
                  <XCircle size={12} />
                </button>
              )
            )}
            
            {Object.values(selectedFilters).some(v => v !== 'all') && (
              <button 
                onClick={() => setSelectedFilters({status: 'all', dateRange: 'all', demoType: 'all'})}
                className="text-sm text-orange-600 hover:text-orange-700"
              >
                Clear All
              </button>
            )}
          </div>

          {/* Quick filter buttons */}
          <div className="flex flex-wrap gap-2 mt-3">
            {filterOptions.status.slice(1).map(opt => (
              <button
                key={opt.id}
                onClick={() => handleFilterChange('status', opt.id)}
                className={`px-2 py-1 rounded-md text-sm ${
                  selectedFilters.status === opt.id
                    ? 'bg-orange-50 text-orange-700 border border-orange-200'
                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50 border border-transparent'
                }`}
              >
                {opt.label}
              </button>
            ))}
            
            {filterOptions.dateRange.slice(1).map(opt => (
              <button
                key={opt.id}
                onClick={() => handleFilterChange('dateRange', opt.id)}
                className={`px-2 py-1 rounded-md text-sm ${
                  selectedFilters.dateRange === opt.id
                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50 border border-transparent'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Desktop View */}
        <div className="hidden md:block bg-white border border-gray-100 rounded-md overflow-hidden">
          {/* Header row */}
          <div className="flex items-center justify-between p-3 border-b border-gray-100 text-sm bg-gray-50">
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={selectedBookings.length === filteredBookings.length && filteredBookings.length > 0}
                  onChange={toggleSelectAll}
                  className="h-4 w-4 text-orange-600 rounded focus:ring-orange-500"
                  disabled={loading || filteredBookings.length === 0}
                />
                <span className="text-gray-700">Select</span>
              </label>
              <div className="text-sm text-gray-600">
                {loading ? 'Loading...' : `Showing ${filteredBookings.length} of ${bookings.length} bookings`}
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <button 
                onClick={handleExportAll}
                disabled={filteredBookings.length === 0}
                className={`text-sm px-3 py-1 rounded-md flex items-center gap-1 ${
                  filteredBookings.length === 0
                    ? 'text-gray-400 cursor-not-allowed'
                    : 'text-orange-600 hover:text-orange-700 hover:bg-orange-50'
                }`}
              >
                <ArrowDownToLine size={14} />
                Export All
              </button>
            </div>
          </div>

          {/* Content */}
          {loading ? (
            <div className="p-8 text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
              <div className="mt-3 text-sm text-gray-600">Loading bookings...</div>
            </div>
          ) : filteredBookings.length === 0 ? (
            <div className="p-8 text-center text-sm text-gray-600">
              <AlertCircle size={48} className="mx-auto mb-3 text-gray-400" />
              <div>No bookings found matching your criteria</div>
              <button 
                onClick={() => {
                  setSearchTerm('');
                  setSelectedFilters({status: 'all', dateRange: 'all', demoType: 'all'});
                }}
                className="mt-2 text-orange-600 hover:text-orange-700 text-sm"
              >
                Clear all filters
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 text-left text-gray-700">
                    <th className="p-3 font-medium">Booking Details</th>
                    <th className="p-3 font-medium">Room</th>
                    <th className="p-3 font-medium">Customer</th>
                    <th className="p-3 font-medium">Time & Duration</th>
                    <th className="p-3 font-medium">Status</th>
                    <th className="p-3 font-medium">Cost</th>
                    <th className="p-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredBookings.map((booking) => {
                    const statusConfig = getStatusConfig(booking.status);
                    const demoTypeConfig = getDemoTypeConfig(booking.is_free_demo);
                    const duration = calculateDuration(booking.start_time, booking.end_time);
                    const cost = calculateCost(booking);
                    
                    return (
                      <tr key={booking.id} className="hover:bg-gray-50 transition-colors">
                        <td className="p-3 align-top">
                          <div className="flex items-start gap-3">
                            <input 
                              type="checkbox" 
                              checked={selectedBookings.includes(booking.id)}
                              onChange={() => toggleBookingSelection(booking.id)}
                              className="mt-1 h-4 w-4 text-orange-600 rounded focus:ring-orange-500"
                            />
                            <div className="flex-1">
                              <div className="font-medium text-gray-800">{booking.title || 'Untitled Booking'}</div>
                              <div className="flex items-center gap-2 mt-1 text-xs text-gray-500">
                                <Calendar size={12} />
                                <span>{formatDate(booking.booking_date)}</span>
                              </div>
                              <div className="mt-1 flex items-center gap-1">
                                <span className={`px-2 py-0.5 rounded-full text-xs ${demoTypeConfig.color}`}>
                                  {demoTypeConfig.label}
                                </span>
                                {booking.demo_hours_used > 0 && (
                                  <span className="text-xs text-gray-500">
                                    ({booking.demo_hours_used} hr{booking.demo_hours_used !== 1 ? 's' : ''})
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="p-3 align-top">
                          <div>
                            <div className="font-medium text-gray-800">{booking.room?.name || 'N/A'}</div>
                            <div className="text-xs text-gray-500 mt-1">{booking.room?.room_code || ''}</div>
                            <div className="text-xs text-gray-500 mt-1">
                              Capacity: {booking.room?.capacity || 'N/A'} people
                            </div>
                          </div>
                        </td>
                        
                        <td className="p-3 align-top">
                          <div>
                            <div className="font-medium text-gray-800">{booking.customer?.customer_name || 'N/A'}</div>
                            <div className="text-xs text-gray-500 mt-1">{booking.customer?.contact_email || ''}</div>
                            <div className="text-xs text-gray-500 mt-1">{booking.customer?.contact_phone || ''}</div>
                          </div>
                        </td>
                        
                        <td className="p-3 align-top">
                          <div>
                            <div className="flex items-center gap-2">
                              <Clock size={12} className="text-gray-400" />
                              <span className="font-medium">
                                {formatTime(booking.start_time)} - {formatTime(booking.end_time)}
                              </span>
                            </div>
                            <div className="text-xs text-gray-500 mt-1">{duration}</div>
                          </div>
                        </td>
                        
                        <td className="p-3 align-top">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border ${statusConfig.color}`}>
                            {statusConfig.icon}
                            {statusConfig.label}
                          </span>
                        </td>
                        
                        <td className="p-3 align-top">
                          <div className="font-medium">
                            {cost}
                          </div>
                        </td>
                        
                        <td className="p-3 align-top">
                          <div className="flex items-center gap-1">
                            <button 
                              className="p-1.5 text-gray-500 hover:text-orange-600 rounded-md hover:bg-orange-50"
                              title="View Details"
                            >
                              <Eye size={14}/>
                            </button>
                            
                            {(booking.status === 'confirmed' || booking.status === 'pending') && (
                              <button 
                                onClick={() => openCancelModal(booking)}
                                className="p-1.5 text-gray-500 hover:text-red-600 rounded-md hover:bg-red-50"
                                title="Cancel Booking"
                              >
                                <XCircle size={14}/>
                              </button>
                            )}
                            
                            <button 
                              className="p-1.5 text-gray-500 hover:text-blue-600 rounded-md hover:bg-blue-50"
                              title="Download Receipt"
                            >
                              <Download size={14}/>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Mobile View */}
        <div className="md:hidden space-y-3 mb-4">
          {loading ? (
            <div className="text-center text-sm text-gray-500 py-8">
              <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-orange-500 mb-2"></div>
              <div>Loading bookings...</div>
            </div>
          ) : filteredBookings.length === 0 ? (
            <div className="text-center text-sm text-gray-500 py-8">
              <AlertCircle size={32} className="mx-auto mb-2 text-gray-400" />
              <div>No bookings found</div>
              <button 
                onClick={() => {
                  setSearchTerm('');
                  setSelectedFilters({status: 'all', dateRange: 'all', demoType: 'all'});
                }}
                className="mt-2 text-sm text-orange-600 hover:text-orange-700"
              >
                Clear filters
              </button>
            </div>
          ) : (
            filteredBookings.map((booking) => {
              const statusConfig = getStatusConfig(booking.status);
              const demoTypeConfig = getDemoTypeConfig(booking.is_free_demo);
              const duration = calculateDuration(booking.start_time, booking.end_time);
              const cost = calculateCost(booking);
              
              return (
                <div key={booking.id} className="border border-gray-100 rounded-md p-3 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border ${statusConfig.color}`}>
                            {statusConfig.icon}
                            {statusConfig.label}
                          </div>
                          <div className={`px-2 py-0.5 rounded-full text-xs ${demoTypeConfig.color}`}>
                            {demoTypeConfig.label}
                          </div>
                        </div>
                        <div className="text-sm font-medium text-gray-800">
                          {cost}
                        </div>
                      </div>

                      <div className="font-medium text-gray-900 mb-2">{booking.title || 'Untitled Booking'}</div>
                      
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center gap-2 text-gray-600">
                          <Building size={12} />
                          <span>{booking.room?.name || 'N/A'}</span>
                          <span className="text-gray-400">•</span>
                          <span>Capacity: {booking.room?.capacity || 'N/A'}</span>
                        </div>
                        
                        <div className="flex items-center gap-2 text-gray-600">
                          <User size={12} />
                          <span>{booking.customer?.customer_name || 'N/A'}</span>
                        </div>
                        
                        <div className="flex items-center gap-2 text-gray-600">
                          <Calendar size={12} />
                          <span>{formatDate(booking.booking_date)}</span>
                        </div>
                        
                        <div className="flex items-center gap-2 text-gray-600">
                          <Clock size={12} />
                          <span>{formatTime(booking.start_time)} - {formatTime(booking.end_time)}</span>
                          <span className="text-gray-400">•</span>
                          <span>{duration}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <button
                        onClick={() => toggleBookingSelection(booking.id)}
                        className={`px-2 py-1 text-xs rounded-md border ${
                          selectedBookings.includes(booking.id)
                            ? 'bg-orange-50 text-orange-700 border-orange-200'
                            : 'bg-white text-gray-700 border-gray-100 hover:bg-gray-50'
                        }`}
                      >
                        {selectedBookings.includes(booking.id) ? 'Selected' : 'Select'}
                      </button>

                      <div className="flex gap-1">
                        <button 
                          className="p-1 text-gray-500 hover:text-orange-600 rounded-md hover:bg-gray-100"
                          title="View"
                        >
                          <Eye size={14} />
                        </button>
                        
                        {(booking.status === 'confirmed' || booking.status === 'pending') && (
                          <button 
                            onClick={() => openCancelModal(booking)}
                            className="p-1 text-gray-500 hover:text-red-600 rounded-md hover:bg-gray-100"
                            title="Cancel"
                          >
                            <XCircle size={14} />
                          </button>
                        )}
                        
                        <button 
                          className="p-1 text-gray-500 hover:text-blue-600 rounded-md hover:bg-gray-100"
                          title="Download"
                        >
                          <Download size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Cancel Booking Modal */}
        {showCancelModal && bookingToCancel && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
              <div className="p-6 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-800">Cancel Booking</h3>
              </div>
              
              <div className="p-6">
                <div className="mb-4">
                  <p className="text-sm text-gray-600 mb-2">
                    Are you sure you want to cancel this booking?
                  </p>
                  
                  <div className="bg-gray-50 p-3 rounded-md text-sm">
                    <div className="font-medium text-gray-800">{bookingToCancel.title || 'Untitled Booking'}</div>
                    <div className="mt-1 text-gray-600">
                      <div className="flex items-center gap-2">
                        <Building size={12} />
                        <span>{bookingToCancel.room?.name || 'N/A'}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <Calendar size={12} />
                        <span>{formatDate(bookingToCancel.booking_date)}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <Clock size={12} />
                        <span>{formatTime(bookingToCancel.start_time)} - {formatTime(bookingToCancel.end_time)}</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => {
                      setShowCancelModal(false);
                      setBookingToCancel(null);
                    }}
                    className="px-4 py-2 text-sm border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
                    disabled={canceling}
                  >
                    Keep Booking
                  </button>
                  <button
                    onClick={handleCancelBooking}
                    disabled={canceling}
                    className="px-4 py-2 text-sm bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {canceling ? 'Cancelling...' : 'Cancel Booking'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 text-sm text-center text-gray-500">
          Need help with bookings? conference@coworkeys.com
        </div>
      </div>
    </div>
  );
};

export default MyBookingsCompact;