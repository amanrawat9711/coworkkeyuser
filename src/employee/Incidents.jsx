import React, { useState, useEffect, useCallback } from 'react';
import { 
  Search, 
  Filter, 
  Download, 
  Eye, 
  Edit, 
  Trash2, 
  AlertTriangle, 
  AlertCircle, 
  AlertOctagon,
  Clock,
  Calendar,
  MapPin,
  User,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  FileText,
  CheckCircle,
  XCircle,
  MoreVertical,
  ExternalLink,
  Building,
  Users,
  Tv,
  Shield,
  Coffee,
  Mail,
  Phone,
  Home
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Swal from 'sweetalert2';
import { getAllIncidents, updateIncidentStatus, getIncidentTypes, fetchSeverities } from '../api';

// Utility function to get user info
const getEmployeeInfo = () => {
  try {
    const userDataStr = localStorage.getItem('user');
    if (!userDataStr) return null;
    const user = JSON.parse(userDataStr);
    return {
      id: user.id,
      personnel_id: user.personnel_id || user.personnelId,
      name: user.name,
      email: user.email,
      role: user.role || user.type,
      roles: user.roles || [user.role || user.type]
    };
  } catch (error) {
    console.error('Error parsing user data:', error);
    return null;
  }
};

// Color configuration for orange theme
const theme = {
  primary: {
    50: '#fff7ed',
    100: '#ffedd5',
    200: '#fed7aa',
    300: '#fdba74',
    400: '#fb923c',
    500: '#f97316',
    600: '#ea580c',
    700: '#c2410c',
    800: '#9a3412',
    900: '#7c2d12',
  },
  gray: {
    50: '#f9fafb',
    100: '#f3f4f6',
    200: '#e5e7eb',
    300: '#d1d5db',
    400: '#9ca3af',
    500: '#6b7280',
    600: '#4b5563',
    700: '#374151',
    800: '#1f2937',
    900: '#111827',
  }
};

// Incident severity configuration
const severityConfig = {
  critical: { 
    color: 'bg-red-100 text-red-800 border-red-200', 
    icon: <AlertOctagon className="w-4 h-4" />, 
    label: 'Critical',
    bgColor: 'bg-red-50',
  },
  high: { 
    color: 'bg-orange-100 text-orange-800 border-orange-200', 
    icon: <AlertTriangle className="w-4 h-4" />, 
    label: 'High',
    bgColor: 'bg-orange-50',
  },
  medium: { 
    color: 'bg-yellow-100 text-yellow-800 border-yellow-200', 
    icon: <AlertCircle className="w-4 h-4" />, 
    label: 'Medium',
    bgColor: 'bg-yellow-50',
  },
  low: { 
    color: 'bg-green-100 text-green-800 border-green-200', 
    icon: <AlertCircle className="w-4 h-4" />, 
    label: 'Low',
    bgColor: 'bg-green-50',
  }
};

// Incident status configuration
const statusConfig = {
  open: { 
    color: 'bg-red-100 text-red-800 border-red-200', 
    label: 'Open',
    icon: <AlertCircle className="w-4 h-4" />
  },
  pending: { 
    color: 'bg-yellow-100 text-yellow-800 border-yellow-200', 
    label: 'Pending',
    icon: <Clock className="w-4 h-4" />
  },
  'in-progress': { 
    color: 'bg-blue-100 text-blue-800 border-blue-200', 
    label: 'In Progress',
    icon: <Clock className="w-4 h-4" />
  },
  resolved: { 
    color: 'bg-green-100 text-green-800 border-green-200', 
    label: 'Resolved',
    icon: <CheckCircle className="w-4 h-4" />
  },
  closed: { 
    color: 'bg-gray-100 text-gray-800 border-gray-200', 
    label: 'Closed',
    icon: <CheckCircle className="w-4 h-4" />
  },
  completed: { 
    color: 'bg-green-100 text-green-800 border-green-200', 
    label: 'Completed',
    icon: <CheckCircle className="w-4 h-4" />
  }
};

// Incident type configuration with icons
const incidentTypeConfig = {
  'seat': { icon: <Home className="w-4 h-4" />, color: 'bg-blue-100 text-blue-800', label: 'Seat' },
  'equipment': { icon: <Tv className="w-4 h-4" />, color: 'bg-purple-100 text-purple-800', label: 'Equipment' },
  'safety': { icon: <Shield className="w-4 h-4" />, color: 'bg-red-100 text-red-800', label: 'Safety' },
  'facility': { icon: <Building className="w-4 h-4" />, color: 'bg-green-100 text-green-800', label: 'Facility' },
  'service': { icon: <Coffee className="w-4 h-4" />, color: 'bg-yellow-100 text-yellow-800', label: 'Service' },
  'behavior': { icon: <Users className="w-4 h-4" />, color: 'bg-indigo-100 text-indigo-800', label: 'Behavior' },
  'default': { icon: <AlertCircle className="w-4 h-4" />, color: 'bg-gray-100 text-gray-800', label: 'Other' }
};

export default function IncidentDetailsPage() {
  const [incidents, setIncidents] = useState([]);
  const [filteredIncidents, setFilteredIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userInfo, setUserInfo] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFilters, setSelectedFilters] = useState({
    status: 'all',
    severity: 'all',
    type: 'all'
  });
  const [sortConfig, setSortConfig] = useState({ key: 'created_at', direction: 'desc' });
  const [expandedIncident, setExpandedIncident] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [totalIncidents, setTotalIncidents] = useState(0);
  const [incidentTypes, setIncidentTypes] = useState([]);
  const [severities, setSeverities] = useState([]);
  
  // Stats state
  const [stats, setStats] = useState({
    total: 0,
    open: 0,
    resolved: 0,
    critical: 0,
    high: 0,
    medium: 0,
    low: 0
  });

  // Check authentication and get user info
  useEffect(() => {
    const info = getEmployeeInfo();
    if (!info) {
      Swal.fire({
        title: 'Authentication Required',
        text: 'Please log in to view incidents',
        icon: 'warning',
        confirmButtonText: 'Login',
      }).then(() => {
        window.location.href = '/login';
      });
      return;
    }
    setUserInfo(info);
  }, []);

  // Fetch incident types and severities
  const fetchIncidentTypesAndSeverities = useCallback(async () => {
    try {
      const [typesResponse, sevResponse] = await Promise.all([
        getIncidentTypes(),
        fetchSeverities()
      ]);

      // Process incident types
      let typesData = [];
      if (typesResponse?.body?.data) {
        typesData = typesResponse.body.data;
      } else if (typesResponse?.data) {
        typesData = typesResponse.data;
      } else if (Array.isArray(typesResponse)) {
        typesData = typesResponse;
      }

      const processedTypes = Array.isArray(typesData) 
        ? typesData.filter(t => t && t.name).map(t => ({
            id: t.id || t.incident_type_id,
            name: t.name || t.type_name,
            group: t.group?.name || 'Other'
          }))
        : [];

      setIncidentTypes(processedTypes);

      // Process severities
      let severityData = [];
      if (sevResponse?.body?.data) {
        severityData = sevResponse.body.data;
      } else if (sevResponse?.data) {
        severityData = sevResponse.data;
      } else if (Array.isArray(sevResponse)) {
        severityData = sevResponse;
      }

      const processedSeverities = Array.isArray(severityData)
        ? severityData.filter(s => s && s.type).map(s => ({
            id: s.id,
            type: s.type.toLowerCase(),
            label: s.label || s.type
          }))
        : [
            { id: '1', type: 'low', label: 'Low' },
            { id: '2', type: 'medium', label: 'Medium' },
            { id: '3', type: 'high', label: 'High' },
            { id: '4', type: 'critical', label: 'Critical' }
          ];

      setSeverities(processedSeverities);

    } catch (error) {
      console.error('Error fetching incident types and severities:', error);
      // Set defaults on error
      setIncidentTypes([
        { id: 1, name: 'Equipment', group: 'Technical' },
        { id: 2, name: 'Seat', group: 'Facility' },
        { id: 3, name: 'Safety', group: 'Security' },
        { id: 4, name: 'Network', group: 'Technical' },
        { id: 5, name: 'Service', group: 'Facility' }
      ]);
      setSeverities([
        { id: '1', type: 'low', label: 'Low' },
        { id: '2', type: 'medium', label: 'Medium' },
        { id: '3', type: 'high', label: 'High' },
        { id: '4', type: 'critical', label: 'Critical' }
      ]);
    }
  }, []);

  // Fetch incidents
  const fetchIncidents = useCallback(async () => {
    if (!userInfo) return;
    
    setLoading(true);
    try {
      console.log('📡 Fetching incidents...');
      const response = await getAllIncidents(currentPage);
      console.log('📥 API Response:', response);

      // Process API response
      let incidentsData = [];
      let totalCount = 0;

      if (response?.body?.data?.incidents && Array.isArray(response.body.data.incidents)) {
        incidentsData = response.body.data.incidents;
        totalCount = response.body.data.counts?.total || incidentsData.length;
      } else if (response?.body?.data && Array.isArray(response.body.data)) {
        incidentsData = response.body.data;
        totalCount = incidentsData.length;
      } else if (Array.isArray(response?.body)) {
        incidentsData = response.body;
        totalCount = incidentsData.length;
      } else if (Array.isArray(response)) {
        incidentsData = response;
        totalCount = incidentsData.length;
      }

      // Normalize incident data structure based on your API response
      const normalizedIncidents = incidentsData.map((incident) => {
        // Extract asset information
        const asset = incident.asset || {};
        const assetName = asset.name || asset.product_name || 'Unknown Asset';
        const assetCode = asset.item_code || 'N/A';
        const assetId = asset.id || 'N/A';

        // Extract incident type information
        const incidentType = incident.incident_type || {};
        const incidentTypeName = incidentType.name || 'Other';
        const incidentTypeGroup = incidentType.group?.name || 'Other';

        // Extract reporter information
        const createdBy = incident.created_by || {};
        const reporterName = createdBy.name || 'Unknown';
        const reporterEmail = createdBy.email || 'N/A';
        const reporterId = createdBy.id || 'N/A';
        const reporterPersonnelId = createdBy.personnel_id || 'N/A';

        return {
          id: incident.incident_id || incident.id,
          incident_id: incident.incident_id || incident.id,
          title: incident.title || 'Untitled Incident',
          description: incident.description || 'No description provided',
          type: incidentTypeName.toLowerCase(),
          type_id: incidentType.id,
          type_group: incidentTypeGroup,
          severity: incident.severity?.toLowerCase() || 'medium',
          status: incident.status?.toLowerCase() || 'open',
          location: incident.location || assetName || 'N/A',
          asset_id: assetId,
          asset_name: assetName,
          asset_code: assetCode,
          reported_by: reporterName,
          reported_by_id: reporterId,
          reported_by_email: reporterEmail,
          reported_by_personnel_id: reporterPersonnelId,
          created_at: incident.created_at || new Date().toISOString(),
          updated_at: incident.updated_at || incident.modified_at || new Date().toISOString(),
          assignees: incident.assignees || [],
          remarks: incident.remarks || [],
          assignment_history: incident.assignment_history || [],
          priority: incident.priority || 'normal'
        };
      });

      setIncidents(normalizedIncidents);
      setFilteredIncidents(normalizedIncidents);
      setTotalIncidents(totalCount);
      
      // Calculate stats
      calculateStats(normalizedIncidents);

    } catch (error) {
      console.error('❌ Error fetching incidents:', error);
      Swal.fire({
        title: 'Error',
        text: 'Failed to load incidents. Please try again.',
        icon: 'error',
        confirmButtonText: 'Retry',
        confirmButtonColor: '#f97316',
      }).then(() => {
        fetchIncidents();
      });
    } finally {
      setLoading(false);
    }
  }, [userInfo, currentPage]);

  useEffect(() => {
    if (userInfo) {
      fetchIncidentTypesAndSeverities();
      fetchIncidents();
    }
  }, [userInfo, fetchIncidentTypesAndSeverities, fetchIncidents]);

  // Calculate statistics
  const calculateStats = (incidentList) => {
    const stats = {
      total: incidentList.length,
      open: incidentList.filter(i => 
        i.status === 'open' || i.status === 'pending' || i.status === 'in-progress'
      ).length,
      resolved: incidentList.filter(i => 
        i.status === 'resolved' || i.status === 'closed' || i.status === 'completed'
      ).length,
      critical: incidentList.filter(i => i.severity === 'critical').length,
      high: incidentList.filter(i => i.severity === 'high').length,
      medium: incidentList.filter(i => i.severity === 'medium').length,
      low: incidentList.filter(i => i.severity === 'low').length
    };
    setStats(stats);
  };

  // Filter and search incidents
  useEffect(() => {
    let result = [...incidents];

    // Apply search
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      result = result.filter(incident =>
        incident.title.toLowerCase().includes(searchLower) ||
        incident.description.toLowerCase().includes(searchLower) ||
        String(incident.incident_id).toLowerCase().includes(searchLower) ||
        incident.location.toLowerCase().includes(searchLower) ||
        incident.reported_by.toLowerCase().includes(searchLower) ||
        incident.type.toLowerCase().includes(searchLower) ||
        incident.asset_name.toLowerCase().includes(searchLower)
      );
    }

    // Apply filters
    if (selectedFilters.status !== 'all') {
      result = result.filter(incident => incident.status === selectedFilters.status);
    }
    if (selectedFilters.severity !== 'all') {
      result = result.filter(incident => incident.severity === selectedFilters.severity);
    }
    if (selectedFilters.type !== 'all') {
      result = result.filter(incident => incident.type === selectedFilters.type);
    }

    // Apply sorting
    result.sort((a, b) => {
      const aValue = a[sortConfig.key];
      const bValue = b[sortConfig.key];
      
      if (sortConfig.key === 'created_at' || sortConfig.key === 'updated_at') {
        return sortConfig.direction === 'asc' 
          ? new Date(aValue) - new Date(bValue)
          : new Date(bValue) - new Date(aValue);
      }
      
      if (sortConfig.key === 'severity') {
        const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
        return sortConfig.direction === 'asc'
          ? (severityOrder[aValue] || 0) - (severityOrder[bValue] || 0)
          : (severityOrder[bValue] || 0) - (severityOrder[aValue] || 0);
      }
      
      return sortConfig.direction === 'asc'
        ? String(aValue).localeCompare(String(bValue))
        : String(bValue).localeCompare(String(aValue));
    });

    setFilteredIncidents(result);
    calculateStats(result);
  }, [incidents, searchTerm, selectedFilters, sortConfig]);

  // Handle filter change
  const handleFilterChange = (filterType, value) => {
    setSelectedFilters(prev => ({
      ...prev,
      [filterType]: value
    }));
  };

  // Handle sort
  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc'
    }));
  };

  // Toggle incident details
  const toggleIncidentDetails = (incidentId) => {
    setExpandedIncident(prev => prev === incidentId ? null : incidentId);
  };

  // Handle status update
  const handleStatusUpdate = async (incidentId, newStatus) => {
    try {
      const result = await Swal.fire({
        title: 'Update Status',
        text: `Change incident status to ${newStatus}?`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: theme.primary[600],
        cancelButtonColor: theme.gray[500],
        confirmButtonText: 'Update',
        cancelButtonText: 'Cancel'
      });

      if (result.isConfirmed) {
        const response = await updateIncidentStatus(incidentId, { status: newStatus });
        
        if (response?.ok || response?.success || response?.body?.success) {
          // Update local state
          setIncidents(prev => prev.map(incident =>
            incident.id === incidentId
              ? { ...incident, status: newStatus, updated_at: new Date().toISOString() }
              : incident
          ));
          
          Swal.fire({
            title: 'Success!',
            text: 'Incident status updated successfully',
            icon: 'success',
            confirmButtonColor: theme.primary[600]
          });
        } else {
          throw new Error(response?.body?.message || 'Update failed');
        }
      }
    } catch (error) {
      console.error('Error updating status:', error);
      Swal.fire({
        title: 'Error',
        text: 'Failed to update incident status',
        icon: 'error',
        confirmButtonColor: theme.primary[600]
      });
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
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'Invalid Date';
    }
  };

  // Export to CSV
  const exportToCSV = () => {
    if (filteredIncidents.length === 0) {
      Swal.fire({
        title: 'No Data',
        text: 'No incidents to export',
        icon: 'warning',
        confirmButtonColor: theme.primary[600]
      });
      return;
    }

    const headers = [
      'Incident ID', 'Title', 'Type', 'Severity', 'Status', 
      'Asset', 'Asset Code', 'Location', 'Reported By', 
      'Reported By Email', 'Created At', 'Description'
    ];
    
    const csvContent = [
      headers.join(','),
      ...filteredIncidents.map(incident => [
        `"${incident.incident_id}"`,
        `"${incident.title.replace(/"/g, '""')}"`,
        `"${incident.type}"`,
        `"${incident.severity}"`,
        `"${incident.status}"`,
        `"${incident.asset_name.replace(/"/g, '""')}"`,
        `"${incident.asset_code}"`,
        `"${incident.location.replace(/"/g, '""')}"`,
        `"${incident.reported_by}"`,
        `"${incident.reported_by_email}"`,
        `"${formatDate(incident.created_at)}"`,
        `"${incident.description.replace(/"/g, '""')}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `incidents_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    Swal.fire({
      title: 'Exported!',
      text: `Exported ${filteredIncidents.length} incidents to CSV`,
      icon: 'success',
      confirmButtonColor: theme.primary[600]
    });
  };

  // Get incident type config
  const getIncidentTypeConfig = (type) => {
    const normalizedType = type?.toLowerCase() || 'default';
    return incidentTypeConfig[normalizedType] || incidentTypeConfig.default;
  };

  // Get unique incident types for filter
  const uniqueIncidentTypes = [...new Set(incidents.map(i => i.type))].filter(Boolean).sort();

  // Pagination
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredIncidents.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredIncidents.length / itemsPerPage);

  // Refresh all data
  const handleRefresh = () => {
    setLoading(true);
    fetchIncidents();
    fetchIncidentTypesAndSeverities();
  };

  if (loading && incidents.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white flex items-center justify-center p-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-orange-500 mx-auto mb-4"></div>
          <p className="text-orange-700 font-medium text-lg">Loading incidents...</p>
          <p className="text-orange-500 text-sm mt-2">Please wait while we fetch your data</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Incident Management</h1>
              <p className="text-gray-600 mt-2">View and manage all reported incidents</p>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={handleRefresh}
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-orange-200 text-orange-700 rounded-lg hover:bg-orange-50 transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              
              <button
                onClick={exportToCSV}
                disabled={filteredIncidents.length === 0}
                className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                Export CSV
              </button>
              
              {userInfo && (
                <div className="hidden md:block px-4 py-2 bg-white border border-orange-200 rounded-lg">
                  <div className="text-sm text-gray-600">Logged in as</div>
                  <div className="font-semibold text-gray-900">{userInfo.name}</div>
                  <div className="text-xs text-gray-500">{userInfo.role}</div>
                </div>
              )}
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-6">
            <div className="bg-white border border-orange-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-gray-600">Total</div>
                  <div className="text-2xl font-bold text-gray-900">{stats.total}</div>
                </div>
                <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                  <FileText className="w-5 h-5 text-orange-600" />
                </div>
              </div>
            </div>
            
            <div className="bg-white border border-orange-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-gray-600">Open</div>
                  <div className="text-2xl font-bold text-red-600">{stats.open}</div>
                </div>
                <div className="w-10 h-10 bg-red-50 rounded-lg flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5 text-red-600" />
                </div>
              </div>
            </div>
            
            <div className="bg-white border border-orange-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-gray-600">Resolved</div>
                  <div className="text-2xl font-bold text-green-600">{stats.resolved}</div>
                </div>
                <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                </div>
              </div>
            </div>
            
            <div className="bg-white border border-orange-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-gray-600">Critical</div>
                  <div className="text-2xl font-bold text-red-700">{stats.critical}</div>
                </div>
                <div className="w-10 h-10 bg-red-50 rounded-lg flex items-center justify-center">
                  <AlertOctagon className="w-5 h-5 text-red-700" />
                </div>
              </div>
            </div>
            
            <div className="bg-white border border-orange-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-gray-600">High</div>
                  <div className="text-2xl font-bold text-orange-600">{stats.high}</div>
                </div>
                <div className="w-10 h-10 bg-orange-50 rounded-lg flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5 text-orange-600" />
                </div>
              </div>
            </div>
            
            <div className="bg-white border border-orange-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-gray-600">Medium</div>
                  <div className="text-2xl font-bold text-yellow-600">{stats.medium}</div>
                </div>
                <div className="w-10 h-10 bg-yellow-50 rounded-lg flex items-center justify-center">
                  <AlertCircle className="w-5 h-5 text-yellow-600" />
                </div>
              </div>
            </div>
            
            <div className="bg-white border border-orange-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-gray-600">Low</div>
                  <div className="text-2xl font-bold text-green-600">{stats.low}</div>
                </div>
                <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
                  <AlertCircle className="w-5 h-5 text-green-600" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="bg-white border border-orange-200 rounded-xl shadow-sm p-4 mb-6">
          <div className="flex flex-col md:flex-row gap-4 mb-4">
            {/* Search */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search incidents by ID, title, description, asset, location..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all"
              />
            </div>
            
            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-2">
              <select
                value={selectedFilters.status}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                className="px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 bg-white transition-all"
              >
                <option value="all">All Status</option>
                <option value="open">Open</option>
                <option value="pending">Pending</option>
                <option value="in-progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
              
              <select
                value={selectedFilters.severity}
                onChange={(e) => handleFilterChange('severity', e.target.value)}
                className="px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 bg-white transition-all"
              >
                <option value="all">All Severity</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
              
              <select
                value={selectedFilters.type}
                onChange={(e) => handleFilterChange('type', e.target.value)}
                className="px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 bg-white transition-all"
              >
                <option value="all">All Types</option>
                {uniqueIncidentTypes.map(type => (
                  <option key={type} value={type}>
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          
          {/* Active filters */}
          {(selectedFilters.status !== 'all' || selectedFilters.severity !== 'all' || selectedFilters.type !== 'all') && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm text-gray-600">Active filters:</span>
              {selectedFilters.status !== 'all' && (
                <button
                  onClick={() => handleFilterChange('status', 'all')}
                  className="inline-flex items-center gap-1 px-3 py-1 bg-orange-100 text-orange-800 rounded-full text-sm hover:bg-orange-200 transition-colors"
                >
                  Status: {selectedFilters.status}
                  <XCircle className="w-4 h-4" />
                </button>
              )}
              {selectedFilters.severity !== 'all' && (
                <button
                  onClick={() => handleFilterChange('severity', 'all')}
                  className="inline-flex items-center gap-1 px-3 py-1 bg-orange-100 text-orange-800 rounded-full text-sm hover:bg-orange-200 transition-colors"
                >
                  Severity: {selectedFilters.severity}
                  <XCircle className="w-4 h-4" />
                </button>
              )}
              {selectedFilters.type !== 'all' && (
                <button
                  onClick={() => handleFilterChange('type', 'all')}
                  className="inline-flex items-center gap-1 px-3 py-1 bg-orange-100 text-orange-800 rounded-full text-sm hover:bg-orange-200 transition-colors"
                >
                  Type: {selectedFilters.type}
                  <XCircle className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={() => setSelectedFilters({ status: 'all', severity: 'all', type: 'all' })}
                className="text-sm text-orange-600 hover:text-orange-700 font-medium transition-colors"
              >
                Clear all
              </button>
            </div>
          )}
        </div>

        {/* Incidents Table */}
        <div className="bg-white border border-orange-200 rounded-xl shadow-sm overflow-hidden">
          {/* Table Header */}
          <div className="px-4 py-3 bg-orange-50 border-b border-orange-200">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-700">
                {loading ? 'Loading...' : `Showing ${filteredIncidents.length} of ${totalIncidents} incidents`}
              </div>
              <div className="text-sm text-gray-600">
                Page {currentPage} of {totalPages}
              </div>
            </div>
          </div>
          
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th 
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                    onClick={() => handleSort('incident_id')}
                  >
                    <div className="flex items-center gap-1">
                      Incident ID
                      {sortConfig.key === 'incident_id' && (
                        sortConfig.direction === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                      )}
                    </div>
                  </th>
                  <th 
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                    onClick={() => handleSort('title')}
                  >
                    <div className="flex items-center gap-1">
                      Title
                      {sortConfig.key === 'title' && (
                        sortConfig.direction === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                      )}
                    </div>
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th 
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                    onClick={() => handleSort('severity')}
                  >
                    <div className="flex items-center gap-1">
                      Severity
                      {sortConfig.key === 'severity' && (
                        sortConfig.direction === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                      )}
                    </div>
                  </th>
                  <th 
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                    onClick={() => handleSort('status')}
                  >
                    <div className="flex items-center gap-1">
                      Status
                      {sortConfig.key === 'status' && (
                        sortConfig.direction === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                      )}
                    </div>
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Asset
                  </th>
                  <th 
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                    onClick={() => handleSort('created_at')}
                  >
                    <div className="flex items-center gap-1">
                      Created At
                      {sortConfig.key === 'created_at' && (
                        sortConfig.direction === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                      )}
                    </div>
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {currentItems.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center justify-center text-gray-500">
                        <AlertCircle className="w-12 h-12 text-gray-400 mb-4" />
                        <p className="text-lg font-medium mb-2">No incidents found</p>
                        <p className="text-sm">
                          {searchTerm || Object.values(selectedFilters).some(v => v !== 'all')
                            ? 'Try adjusting your search or filters'
                            : 'No incidents have been reported yet'
                          }
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  currentItems.map((incident) => {
                    const typeConfig = getIncidentTypeConfig(incident.type);
                    const severityConfigItem = severityConfig[incident.severity] || severityConfig.medium;
                    const statusConfigItem = statusConfig[incident.status] || statusConfig.open;
                    
                    return (
                      <React.Fragment key={incident.id}>
                        <tr className="hover:bg-orange-50 transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-medium text-gray-900">
                              #{incident.incident_id}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="text-sm font-medium text-gray-900">
                              {incident.title}
                            </div>
                            <div className="text-xs text-gray-500 truncate max-w-xs mt-1">
                              {incident.description}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${typeConfig.color} border`}>
                              {typeConfig.icon}
                              {typeConfig.label}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${severityConfigItem.color} border`}>
                              {severityConfigItem.icon}
                              {severityConfigItem.label}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${statusConfigItem.color} border`}>
                              {statusConfigItem.icon}
                              {statusConfigItem.label}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="text-sm font-medium text-gray-900">{incident.asset_name}</div>
                            <div className="text-xs text-gray-500">{incident.asset_code}</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {formatDate(incident.created_at)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => toggleIncidentDetails(incident.id)}
                                className="p-1.5 text-gray-500 hover:text-orange-600 rounded hover:bg-orange-100 transition-colors"
                                title="View Details"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => window.location.href = `/incidents/${incident.id}/edit`}
                                className="p-1.5 text-gray-500 hover:text-blue-600 rounded hover:bg-blue-100 transition-colors"
                                title="Edit"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                             
                            </div>
                          </td>
                        </tr>
                        
                        {/* Expanded Details */}
                        <AnimatePresence>
                          {expandedIncident === incident.id && (
                            <motion.tr
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.2 }}
                            >
                              <td colSpan="8" className="px-6 py-4 bg-orange-50">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  {/* Left Column */}
                                  <div className="space-y-3">
                                    <div>
                                      <h4 className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                                        <FileText className="w-4 h-4" />
                                        Description
                                      </h4>
                                      <p className="text-sm text-gray-600 bg-white p-3 rounded-lg border">
                                        {incident.description}
                                      </p>
                                    </div>
                                    
                                    <div>
                                      <h4 className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                                        <Building className="w-4 h-4" />
                                        Asset Information
                                      </h4>
                                      <div className="bg-white p-3 rounded-lg border space-y-2">
                                        <div className="flex justify-between">
                                          <span className="text-sm font-medium">Name:</span>
                                          <span className="text-sm text-gray-600">{incident.asset_name}</span>
                                        </div>
                                        <div className="flex justify-between">
                                          <span className="text-sm font-medium">Code:</span>
                                          <span className="text-sm text-gray-600">{incident.asset_code}</span>
                                        </div>
                                        <div className="flex justify-between">
                                          <span className="text-sm font-medium">Asset ID:</span>
                                          <span className="text-sm text-gray-600">{incident.asset_id}</span>
                                        </div>
                                      </div>
                                    </div>
                                    
                                    <div>
                                      <h4 className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                                        <User className="w-4 h-4" />
                                        Reporter Information
                                      </h4>
                                      <div className="bg-white p-3 rounded-lg border space-y-2">
                                        <div className="flex justify-between">
                                          <span className="text-sm font-medium">Name:</span>
                                          <span className="text-sm text-gray-600">{incident.reported_by}</span>
                                        </div>
                                        <div className="flex justify-between">
                                          <span className="text-sm font-medium">Email:</span>
                                          <span className="text-sm text-gray-600">{incident.reported_by_email}</span>
                                        </div>
                                        <div className="flex justify-between">
                                          <span className="text-sm font-medium">Personnel ID:</span>
                                          <span className="text-sm text-gray-600">{incident.reported_by_personnel_id}</span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                  
                                  {/* Right Column */}
                                  <div className="space-y-3">
                                    <div>
                                      <h4 className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                                        <Calendar className="w-4 h-4" />
                                        Timeline
                                      </h4>
                                      <div className="bg-white p-3 rounded-lg border space-y-2">
                                        <div className="flex justify-between">
                                          <span className="text-sm font-medium">Created:</span>
                                          <span className="text-sm text-gray-600">{formatDate(incident.created_at)}</span>
                                        </div>
                                        <div className="flex justify-between">
                                          <span className="text-sm font-medium">Last Updated:</span>
                                          <span className="text-sm text-gray-600">{formatDate(incident.updated_at)}</span>
                                        </div>
                                      </div>
                                    </div>
                                    
                                    <div>
                                      <h4 className="text-sm font-medium text-gray-700 mb-2">Actions</h4>
                                      <div className="flex flex-wrap gap-2">
                                        {(incident.status === 'open' || incident.status === 'pending') && (
                                          <>
                                            <button
                                              onClick={() => handleStatusUpdate(incident.id, 'in-progress')}
                                              className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
                                            >
                                              Mark In Progress
                                            </button>
                                            <button
                                              onClick={() => handleStatusUpdate(incident.id, 'resolved')}
                                              className="px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors"
                                            >
                                              Mark Resolved
                                            </button>
                                          </>
                                        )}
                                        {incident.status === 'in-progress' && (
                                          <button
                                            onClick={() => handleStatusUpdate(incident.id, 'resolved')}
                                            className="px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors"
                                          >
                                            Mark Resolved
                                          </button>
                                        )}
                                        <button
                                          onClick={() => window.open(`/incidents/${incident.id}`, '_blank')}
                                          className="px-3 py-1.5 border border-gray-300 text-gray-700 text-sm rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-1"
                                        >
                                          <ExternalLink className="w-3 h-3" />
                                          Open Full View
                                        </button>
                                      </div>
                                    </div>
                                    
                                    {incident.remarks && incident.remarks.length > 0 && (
                                      <div>
                                        <h4 className="text-sm font-medium text-gray-700 mb-2">
                                          Remarks ({incident.remarks.length})
                                        </h4>
                                        <div className="bg-white p-3 rounded-lg border max-h-32 overflow-y-auto">
                                          {incident.remarks.map((remark, index) => (
                                            <div key={index} className="text-sm text-gray-600 mb-2 last:mb-0 pb-2 last:pb-0 border-b last:border-b-0">
                                              {typeof remark === 'string' ? remark : remark.remark}
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                    
                                    {incident.assignees && incident.assignees.length > 0 && (
                                      <div>
                                        <h4 className="text-sm font-medium text-gray-700 mb-2">
                                          Assignees ({incident.assignees.length})
                                        </h4>
                                        <div className="bg-white p-3 rounded-lg border">
                                          {incident.assignees.map((assignee, index) => (
                                            <div key={index} className="text-sm text-gray-600 flex items-center gap-2 mb-1 last:mb-0">
                                              <User className="w-3 h-3" />
                                              {assignee.name || assignee}
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </td>
                            </motion.tr>
                          )}
                        </AnimatePresence>
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          
          {/* Mobile Cards */}
          <div className="md:hidden">
            {currentItems.length === 0 ? (
              <div className="p-8 text-center">
                <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-700 font-medium mb-2">No incidents found</p>
                <p className="text-gray-500 text-sm">
                  {searchTerm || Object.values(selectedFilters).some(v => v !== 'all')
                    ? 'Try adjusting your search or filters'
                    : 'No incidents have been reported yet'
                  }
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {currentItems.map((incident) => {
                  const typeConfig = getIncidentTypeConfig(incident.type);
                  const severityConfigItem = severityConfig[incident.severity] || severityConfig.medium;
                  const statusConfigItem = statusConfig[incident.status] || statusConfig.open;
                  
                  return (
                    <div key={incident.id} className="p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <div className="text-sm font-medium text-gray-900">{incident.title}</div>
                          <div className="text-xs text-gray-500 mt-1">#{incident.incident_id}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs ${severityConfigItem.color} border`}>
                            {severityConfigItem.icon}
                            {severityConfigItem.label}
                          </span>
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs ${statusConfigItem.color} border`}>
                            {statusConfigItem.label}
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs ${typeConfig.color} border`}>
                          {typeConfig.icon}
                          {typeConfig.label}
                        </span>
                        <span className="text-xs text-gray-500">
                          {incident.asset_name}
                        </span>
                      </div>
                      
                      <p className="text-sm text-gray-600 mb-3 line-clamp-2">{incident.description}</p>
                      
                      <div className="text-xs text-gray-500 space-y-1 mb-3">
                        <div className="flex items-center gap-2">
                          <User className="w-3 h-3" />
                          {incident.reported_by}
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="w-3 h-3" />
                          {formatDate(incident.created_at)}
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div className="text-xs text-gray-600">
                          Asset Code: {incident.asset_code}
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => toggleIncidentDetails(incident.id)}
                            className="p-1.5 text-gray-500 hover:text-orange-600 transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => window.location.href = `/incidents/${incident.id}/edit`}
                            className="p-1.5 text-gray-500 hover:text-blue-600 transition-colors"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          
                        </div>
                      </div>
                      
                      {/* Expanded Mobile Details */}
                      <AnimatePresence>
                        {expandedIncident === incident.id && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.2 }}
                            className="mt-4 pt-4 border-t border-gray-200"
                          >
                            <div className="space-y-4">
                              <div>
                                <h4 className="text-sm font-medium text-gray-700 mb-2">Full Description</h4>
                                <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                                  {incident.description}
                                </p>
                              </div>
                              
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <h4 className="text-sm font-medium text-gray-700 mb-1">Asset</h4>
                                  <p className="text-sm text-gray-600">{incident.asset_name}</p>
                                  <p className="text-xs text-gray-500">{incident.asset_code}</p>
                                </div>
                                
                                <div>
                                  <h4 className="text-sm font-medium text-gray-700 mb-1">Reporter</h4>
                                  <p className="text-sm text-gray-600">{incident.reported_by}</p>
                                  <p className="text-xs text-gray-500">{incident.reported_by_email}</p>
                                </div>
                              </div>
                              
                              <div className="flex flex-wrap gap-2">
                                {(incident.status === 'open' || incident.status === 'pending') && (
                                  <>
                                    <button
                                      onClick={() => handleStatusUpdate(incident.id, 'in-progress')}
                                      className="flex-1 px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
                                    >
                                      In Progress
                                    </button>
                                    <button
                                      onClick={() => handleStatusUpdate(incident.id, 'resolved')}
                                      className="flex-1 px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors"
                                    >
                                      Resolve
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          
          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-4 py-3 bg-gray-50 border-t border-gray-200">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="text-sm text-gray-700">
                  Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, filteredIncidents.length)} of {filteredIncidents.length} results
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-1.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Previous
                  </button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let pageNumber;
                      if (totalPages <= 5) {
                        pageNumber = i + 1;
                      } else if (currentPage <= 3) {
                        pageNumber = i + 1;
                      } else if (currentPage >= totalPages - 2) {
                        pageNumber = totalPages - 4 + i;
                      } else {
                        pageNumber = currentPage - 2 + i;
                      }
                      
                      return (
                        <button
                          key={pageNumber}
                          onClick={() => setCurrentPage(pageNumber)}
                          className={`w-8 h-8 rounded-lg transition-colors ${
                            currentPage === pageNumber
                              ? 'bg-orange-600 text-white'
                              : 'text-gray-700 hover:bg-gray-100'
                          }`}
                        >
                          {pageNumber}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
        
        {/* Summary */}
        <div className="mt-6 text-center text-sm text-gray-500">
          Need help? Contact support at incidents@coworkeys.com
        </div>
      </div>
    </div>
  );
}