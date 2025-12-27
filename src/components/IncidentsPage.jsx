import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  AlertCircle,
  AlertOctagon,
  Filter,
  Search,
  ChevronDown,
  ChevronRight,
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
  Info,
  RefreshCw,
  ArrowUpDown,
  FileText,
  Shield,
  User,
  Building,
  Tv,
  Coffee,
  Wifi,
  Lock,
  Phone,
  Mail,
  Archive,
  Home,
  Trash2,
  Edit,
  ExternalLink,
  BarChart3,
  PieChart,
  TrendingUp,
  Plus
} from 'lucide-react';
import { 
  getIncidentTypes, 
  fetchSeverities,
  createIncident,
  updateIncidentStatus,
  viewIncidentReportByUser,
  getAverageResolutionTime
} from '../api';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// CSV Export Function for Incidents
const exportIncidentsToCSV = (incidents, fileName = "incidents") => {
  if (!incidents || incidents.length === 0) {
    toast.warning("No incidents to export!", {
      position: "top-right",
      autoClose: 3000,
      hideProgressBar: false,
      closeOnClick: true,
      pauseOnHover: true,
      draggable: true,
    });
    return;
  }

  // Define CSV headers
  const headers = [
    "Incident ID",
    "Title",
    "Description",
    "Type",
    "Severity",
    "Status",
    "Location",
    "Reported By",
    "Created Date",
    "Assigned To",
    "Remarks"
  ];

  // Create CSV content
  const csvContent = [
    headers.join(","),
    ...incidents.map(item => [
      `"${item.incident_id || item.id || ""}"`,
      `"${item.title || item.subject || item.incident_title || ""}"`,
      `"${(item.description || item.incident_description || "").replace(/"/g, '""')}"`,
      `"${item.type || item.incident_type || ""}"`,
      `"${item.severity || item.incident_severity || ""}"`,
      `"${item.status || item.incident_status || ""}"`,
      `"${item.location || item.incident_location || ""}"`,
      `"${item.reported_by || item.reportedBy || ""}"`,
      `"${item.created_at || item.date || item.incident_date || ""}"`,
      `"${item.assignees ? item.assignees.map(a => a.name || a).join("; ") : ""}"`,
      `"${item.remarks ? item.remarks.map(r => r.remark || r).join("; ") : ""}"`
    ].join(","))
  ].join("\n");

  // Create blob and download
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${fileName}_${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// Dynamic Incidents Page
const IncidentsPage = () => {
  const [incidents, setIncidents] = useState([]);
  const [filteredIncidents, setFilteredIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFilters, setSelectedFilters] = useState({ 
    status: 'all', 
    severity: 'all', 
    type: 'all', 
    dateRange: 'all' 
  });
  
  const safeParse = (v) => {
    try { return JSON.parse(v); } catch { return null; }
  };
  
  const [personnelId] = useState(() => {
    const u = safeParse(localStorage.getItem("user"));
    return u?.personnel_id ?? null;
  });

  const [userId] = useState(() => {
    const u = safeParse(localStorage.getItem("user"));
    return u?.id ?? u?.user?.id ?? u?.personnel_id ?? null;
  });

  // Normalize the API response to match expected structure
  const normalizeIncidents = (response) => {
    console.log("Normalizing response:", response);
    
    // First, check if response is null or undefined
    if (!response) {
      console.error("API response is null or undefined");
      return { list: [], total: 0, lastPage: 1 };
    }
    
    // Check if the response has the expected structure
    const body = response.body || response;
    
    // Check for the specific structure from the provided response
    if (body?.data?.incidents && Array.isArray(body.data.incidents)) {
      // Transform the incidents to match expected structure
      const transformedIncidents = body.data.incidents.map(incident => ({
        id: incident.incident_id,
        incident_id: incident.incident_id,
        title: incident.title,
        description: incident.description,
        type: incident.incident_type?.name || incident.incident_type || 'other',
        severity: incident.severity,
        status: incident.status,
        location: incident.asset || 'N/A',
        date: incident.created_at,
        created_at: incident.created_at,
        reported_by: incident.created_by?.name || 'Unknown',
        reportedBy: incident.created_by?.name || 'Unknown',
        assignees: incident.assignees || [],
        allocated_time: incident.allocated_time,
        remaining_time: incident.remaining_time,
        total_time_taken: incident.total_time_taken?.formatted || '00:00',
        remarks: incident.remarks || []
      }));
      
      return {
        list: transformedIncidents,
        total: body.data.counts?.total || transformedIncidents.length,
        lastPage: 1,
      };
    }
    
    // Fallback patterns
    if (body?.data && Array.isArray(body.data)) {
      return {
        list: body.data,
        total: body.data.length,
        lastPage: 1,
      };
    }
    
    if (Array.isArray(body)) {
      return {
        list: body,
        total: body.length,
        lastPage: 1,
      };
    }
    
    return { list: [], total: 0, lastPage: 1 };
  };

  const [sortBy, setSortBy] = useState('date-desc');
  const [selectedIncidents, setSelectedIncidents] = useState([]);
  const [viewMode, setViewMode] = useState('list');
  
  // Initialize stats with better defaults
  const [stats, setStats] = useState({ 
    total: 0, 
    open: 0, 
    resolved: 0, 
    critical: 0, 
    high: 0, 
    averageResolution: '--'
  });
  
  const [incidentTypes, setIncidentTypes] = useState([]);
  const [severities, setSeverities] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newIncident, setNewIncident] = useState({
    title: '',
    description: '',
    type: '',
    severity: 'medium',
    location: '',
    roomNumber: '',
    reportedBy: '',
    affectedPeople: 1
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalIncidents, setTotalIncidents] = useState(0);

  // Fetch data on component mount and page change
  useEffect(() => {
    fetchData();
  }, [page]);

  // Update filtered incidents when filters change
  useEffect(() => {
    filterAndSortIncidents();
  }, [incidents, searchTerm, selectedFilters, sortBy]);

  // Fetch all necessary data
  const fetchData = async () => {
    setLoading(true);
    try {
      // ✅ INCIDENT REPORT (by user + personnel_id)
      if (!userId || !personnelId) {
        console.warn("Missing auth fields:", { userId, personnelId });
        setIncidents([]);
        setTotalIncidents(0);
        setTotalPages(1);
      } else {
        // The API function doesn't accept token as a parameter - it uses the token from localStorage
        const incidentsResponse = await viewIncidentReportByUser(userId, personnelId);
        console.log("Incident Report API Response:", incidentsResponse);

        if (incidentsResponse?.ok || incidentsResponse?.success) {
          const { list, total, lastPage } = normalizeIncidents(incidentsResponse);
          setIncidents(list);
          setTotalIncidents(total);
          setTotalPages(lastPage);
          
          // Update stats from API response counts if available
          const counts = incidentsResponse.body?.data?.counts;
          if (counts) {
            setStats(prev => ({
              ...prev,
              total: counts.total || total,
              open: counts.open || 0,
              resolved: counts.completed || 0,
              critical: list.filter(i => i.severity === 'critical').length,
              high: list.filter(i => i.severity === 'high').length
            }));
          } else {
            // Calculate from the list if counts not available
            updateStats(list);
          }
        } else {
          console.warn("Incident report API returned non-ok response:", incidentsResponse);
          setIncidents([]);
          setTotalIncidents(0);
          setTotalPages(1);
        }
      }

      // ✅ Types - handle error gracefully
      try {
        const typesResponse = await getIncidentTypes();
        if (typesResponse.ok || typesResponse.success) {
          const typesData = typesResponse.body?.data || typesResponse.body || [];
          setIncidentTypes(Array.isArray(typesData) ? typesData : []);
        } else {
          console.warn("Failed to fetch incident types:", typesResponse.body?.message);
          setIncidentTypes([]);
        }
      } catch (e) {
        console.warn("Error fetching incident types:", e);
        setIncidentTypes([]);
      }

      // ✅ Severities - handle error gracefully
      try {
        const sevResponse = await fetchSeverities();
        if (sevResponse.ok || sevResponse.success) {
          const sevData = sevResponse.body?.data || sevResponse.body || [];
          setSeverities(Array.isArray(sevData) ? sevData : []);
        } else {
          console.warn("Failed to fetch severities:", sevResponse.body?.message);
          setSeverities([]);
        }
      } catch (e) {
        console.warn("Error fetching severities:", e);
        setSeverities([]);
      }

      // ✅ Avg resolution - handle error gracefully
      try {
        const res = await getAverageResolutionTime();
        if (res.ok || res.success) {
          const avgTime = res.body?.data || res.body;
          setStats(prev => ({
            ...prev,
            averageResolution: typeof avgTime === "string" ? avgTime : "--",
          }));
        } else {
          console.warn("Failed to fetch average resolution:", res.body?.message);
        }
      } catch (e) {
        console.warn("Error fetching average resolution:", e);
      }

    } catch (error) {
      console.error("Error fetching data:", error);
      setIncidents([]);
      setTotalIncidents(0);
      setIncidentTypes([]);
      setSeverities([]);
    } finally {
      setLoading(false);
    }
  };

  // Filter and sort incidents
  const filterAndSortIncidents = () => {
    let res = [...incidents];
    
    // Search filter
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      res = res.filter(i => {
        const title = i.title || i.subject || i.incident_title || '';
        const description = i.description || i.incident_description || '';
        const id = i.incident_id || i.id || '';
        const location = i.location || i.incident_location || '';
        const type = i.type || i.incident_type || '';
        
        return (
          title.toLowerCase().includes(q) ||
          description.toLowerCase().includes(q) ||
          id.toString().toLowerCase().includes(q) ||
          location.toLowerCase().includes(q) ||
          type.toLowerCase().includes(q)
        );
      });
    }

    // Status filter
    if (selectedFilters.status !== 'all') {
      res = res.filter(i => {
        const status = i.status || i.incident_status || '';
        return status.toLowerCase() === selectedFilters.status.toLowerCase();
      });
    }

    // Severity filter
    if (selectedFilters.severity !== 'all') {
      res = res.filter(i => {
        const severity = i.severity || i.incident_severity || '';
        return severity.toLowerCase() === selectedFilters.severity.toLowerCase();
      });
    }

    // Type filter
    if (selectedFilters.type !== 'all') {
      res = res.filter(i => {
        const type = i.type || i.incident_type || '';
        return type.toLowerCase() === selectedFilters.type.toLowerCase();
      });
    }

    // Date range filter
    if (selectedFilters.dateRange !== 'all') {
      const now = new Date();
      res = res.filter(i => {
        const incidentDate = i.date ? new Date(i.date) : 
                           i.created_at ? new Date(i.created_at) : 
                           i.incident_date ? new Date(i.incident_date) : 
                           new Date();
        
        if (isNaN(incidentDate.getTime())) return true;
        
        switch (selectedFilters.dateRange) {
          case 'today':
            return incidentDate.toDateString() === now.toDateString();
          case 'week':
            const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            return incidentDate >= weekAgo;
          case 'month':
            const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            return incidentDate >= monthAgo;
          default:
            return true;
        }
      });
    }

    // Sorting
    res.sort((a, b) => {
      const getDate = (incident) => {
        return incident.date ? new Date(incident.date) : 
               incident.created_at ? new Date(incident.created_at) : 
               incident.incident_date ? new Date(incident.incident_date) : 
               new Date(0);
      };
      
      const dateA = getDate(a);
      const dateB = getDate(b);
      
      if (sortBy === 'date-desc') return dateB - dateA;
      if (sortBy === 'date-asc') return dateA - dateB;
      
      const sevOrder = { critical: 4, high: 3, medium: 2, low: 1 };
      if (sortBy === 'severity') {
        const sevA = (a.severity || a.incident_severity || '').toLowerCase();
        const sevB = (b.severity || b.incident_severity || '').toLowerCase();
        return (sevOrder[sevB] || 0) - (sevOrder[sevA] || 0);
      }
      
      const priOrder = { immediate: 4, high: 3, normal: 2, low: 1 };
      if (sortBy === 'priority') {
        const priA = (a.priority || a.incident_priority || '').toLowerCase();
        const priB = (b.priority || b.incident_priority || '').toLowerCase();
        return (priOrder[priB] || 0) - (priOrder[priA] || 0);
      }
      
      return 0;
    });

    setFilteredIncidents(res);
    updateStats(res);
  };

  // Update stats based on incidents
  const updateStats = (incidentList) => {
    const total = totalIncidents;
    const open = incidentList.filter(i => {
      const status = i.status || i.incident_status || '';
      return status.toLowerCase() === 'open' || status.toLowerCase() === 'pending';
    }).length;
    
    const resolved = incidentList.filter(i => {
      const status = i.status || i.incident_status || '';
      return status.toLowerCase() === 'resolved' || 
             status.toLowerCase() === 'closed' || 
             status.toLowerCase() === 'completed';
    }).length;
    
    const critical = incidentList.filter(i => {
      const severity = i.severity || i.incident_severity || '';
      return severity.toLowerCase() === 'critical';
    }).length;
    
    const high = incidentList.filter(i => {
      const severity = i.severity || i.incident_severity || '';
      return severity.toLowerCase() === 'high';
    }).length;
    
    setStats(prev => ({
      ...prev,
      total,
      open,
      resolved,
      critical,
      high
    }));
  };

  // Handle CSV Export
  const handleExportCSV = () => {
    if (filteredIncidents.length === 0) {
      toast.warning("No incidents to export!", {
        position: "top-right",
        autoClose: 3000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
      });
      return;
    }
    
    // Check if we want to export selected incidents or all filtered
    if (selectedIncidents.length > 0) {
      const selectedData = filteredIncidents.filter(incident => 
        selectedIncidents.includes(incident.id || incident.incident_id)
      );
      exportIncidentsToCSV(selectedData, `selected_incidents`);
      toast.success(`Exported ${selectedData.length} selected incidents to CSV`, {
        position: "top-right",
        autoClose: 3000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
      });
    } else {
      exportIncidentsToCSV(filteredIncidents, `all_incidents`);
      toast.success(`Exported ${filteredIncidents.length} incidents to CSV`, {
        position: "top-right",
        autoClose: 3000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
      });
    }
  };

  // Configuration mappings
  const incidentTypeConfig = {
    equipment: { icon: <Tv size={14} />, color: 'bg-blue-50 text-blue-700', label: 'Equipment' },
    safety: { icon: <AlertTriangle size={14} />, color: 'bg-red-50 text-red-700', label: 'Safety' },
    security: { icon: <Shield size={14} />, color: 'bg-purple-50 text-purple-700', label: 'Security' },
    facility: { icon: <Building size={14} />, color: 'bg-green-50 text-green-700', label: 'Facility' },
    service: { icon: <Coffee size={14} />, color: 'bg-yellow-50 text-yellow-700', label: 'Service' },
    behavior: { icon: <Users size={14} />, color: 'bg-indigo-50 text-indigo-700', label: 'Behavior' },
    medical: { icon: <AlertOctagon size={14} />, color: 'bg-pink-50 text-pink-700', label: 'Medical' },
    other: { icon: <AlertCircle size={14} />, color: 'bg-gray-50 text-gray-700', label: 'Other' },
    seat: { icon: <Building size={14} />, color: 'bg-green-50 text-green-700', label: 'Seat' }
  };

  const severityConfig = {
    critical: { icon: <AlertOctagon size={12} />, color: 'bg-red-50 text-red-700', label: 'Critical' },
    high: { icon: <AlertTriangle size={12} />, color: 'bg-orange-50 text-orange-700', label: 'High' },
    medium: { icon: <AlertCircle size={12} />, color: 'bg-yellow-50 text-yellow-700', label: 'Medium' },
    low: { icon: <AlertCircle size={12} />, color: 'bg-green-50 text-green-700', label: 'Low' }
  };

  const statusConfig = {
    open: { color: 'bg-red-50 text-red-700', label: 'Open' },
    pending: { color: 'bg-yellow-50 text-yellow-700', label: 'Pending' },
    'in-progress': { color: 'bg-blue-50 text-blue-700', label: 'In Progress' },
    resolved: { color: 'bg-green-50 text-green-700', label: 'Resolved' },
    closed: { color: 'bg-gray-50 text-gray-700', label: 'Closed' },
    completed: { color: 'bg-green-50 text-green-700', label: 'Completed' }
  };

  const priorityConfig = {
    immediate: { color: 'text-red-600', label: 'Immediate' },
    high: { color: 'text-orange-600', label: 'High' },
    normal: { color: 'text-yellow-600', label: 'Normal' },
    low: { color: 'text-green-600', label: 'Low' }
  };

  // Filter options
  const filterOptions = {
    status: [
      { id: 'all', label: 'All' },
      { id: 'open', label: 'Open' },
      { id: 'pending', label: 'Pending' },
      { id: 'in-progress', label: 'In Progress' },
      { id: 'resolved', label: 'Resolved' },
      { id: 'closed', label: 'Closed' }
    ],
    severity: [
      { id: 'all', label: 'All' },
      { id: 'critical', label: 'Critical' },
      { id: 'high', label: 'High' },
      { id: 'medium', label: 'Medium' },
      { id: 'low', label: 'Low' }
    ],
    type: [
      { id: 'all', label: 'All' },
      { id: 'equipment', label: 'Equipment' },
      { id: 'safety', label: 'Safety' },
      { id: 'security', label: 'Security' },
      { id: 'facility', label: 'Facility' },
      { id: 'service', label: 'Service' },
      { id: 'behavior', label: 'Behavior' },
      { id: 'medical', label: 'Medical' },
      { id: 'other', label: 'Other' },
      { id: 'seat', label: 'Seat' }
    ],
    dateRange: [
      { id: 'all', label: 'All Time' },
      { id: 'today', label: 'Today' },
      { id: 'week', label: 'This Week' },
      { id: 'month', label: 'This Month' }
    ]
  };

  const sortOptions = [
    { id: 'date-desc', label: 'Newest' },
    { id: 'date-asc', label: 'Oldest' },
    { id: 'severity', label: 'Severity' },
    { id: 'priority', label: 'Priority' }
  ];

  // Event handlers
  const handleFilterChange = (type, value) => {
    setSelectedFilters(prev => ({ ...prev, [type]: value }));
  };

  const toggleSelectAll = () => {
    setSelectedIncidents(prev => 
      prev.length === filteredIncidents.length 
        ? [] 
        : filteredIncidents.map(i => i.id || i.incident_id)
    );
  };

  const toggleIncidentSelection = (id) => {
    setSelectedIncidents(prev => 
      prev.includes(id) 
        ? prev.filter(x => x !== id) 
        : [...prev, id]
    );
  };

  const handleRefresh = () => {
    setLoading(true);
    fetchData();
  };

  const handleCreateIncident = async () => {
    try {
      setLoading(true);
      const response = await createIncident(newIncident);
      console.log('Create Incident Response:', response);
      
      if (response.ok || response.success) {
        toast.success('Incident created successfully!', {
          position: "top-right",
          autoClose: 3000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
        });
        setShowCreateModal(false);
        setNewIncident({
          title: '',
          description: '',
          type: '',
          severity: 'medium',
          location: '',
          roomNumber: '',
          reportedBy: '',
          affectedPeople: 1
        });
        fetchData();
      } else {
        toast.error('Failed to create incident: ' + (response.body?.message || 'Unknown error'), {
          position: "top-right",
          autoClose: 4000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
        });
      }
    } catch (error) {
      console.error('Error creating incident:', error);
      toast.error('Failed to create incident. Please try again.', {
        position: "top-right",
        autoClose: 4000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (incidentId, newStatus) => {
    try {
      const response = await updateIncidentStatus(incidentId, { status: newStatus });
      if (response.ok || response.success) {
        toast.success('Status updated successfully!', {
          position: "top-right",
          autoClose: 3000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
        });
        fetchData();
      } else {
        toast.error('Failed to update status: ' + (response.body?.message || 'Unknown error'), {
          position: "top-right",
          autoClose: 4000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
        });
      }
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error('Failed to update status', {
        position: "top-right",
        autoClose: 4000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
      });
    }
  };

  // Utility functions
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return isNaN(date.getTime()) 
      ? 'Invalid Date' 
      : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatTime = (timeString) => {
    if (!timeString) return '';
    return timeString.split(':').slice(0, 2).join(':');
  };

  const getTypeConfig = (incidentType) => {
    if (!incidentType) return incidentTypeConfig.other;
    
    // Handle both string type and object type
    let typeName = '';
    if (typeof incidentType === 'string') {
      typeName = incidentType.toLowerCase();
    } else if (incidentType && typeof incidentType === 'object') {
      typeName = (incidentType.name || '').toLowerCase();
    }
    
    if (!typeName) return incidentTypeConfig.other;
    
    // Check exact matches first
    for (const [key, config] of Object.entries(incidentTypeConfig)) {
      if (typeName === key) {
        return config;
      }
    }
    
    // Check for partial matches
    for (const [key, config] of Object.entries(incidentTypeConfig)) {
      if (typeName.includes(key)) {
        return config;
      }
    }
    
    // Try to find in incidentTypes array from API
    if (incidentTypes.length > 0) {
      const foundType = incidentTypes.find(t => 
        t.name && t.name.toLowerCase() === typeName
      );
      if (foundType) {
        return {
          icon: <AlertCircle size={14} />,
          color: 'bg-gray-50 text-gray-700',
          label: foundType.name
        };
      }
    }
    
    return incidentTypeConfig.other;
  };
  
  const getSeverityConfig = (severity) => {
    if (!severity) return severityConfig.medium;
    
    const sevStr = severity.toLowerCase();
    for (const [key, config] of Object.entries(severityConfig)) {
      if (sevStr.includes(key)) {
        return config;
      }
    }
    
    // Try to find in severities array from API
    const foundSeverity = severities.find(s => 
      s.name && s.name.toLowerCase() === sevStr
    );
    if (foundSeverity) {
      let color = 'bg-gray-50 text-gray-700';
      if (foundSeverity.name.toLowerCase().includes('critical')) color = 'bg-red-50 text-red-700';
      else if (foundSeverity.name.toLowerCase().includes('high')) color = 'bg-orange-50 text-orange-700';
      else if (foundSeverity.name.toLowerCase().includes('medium')) color = 'bg-yellow-50 text-yellow-700';
      else if (foundSeverity.name.toLowerCase().includes('low')) color = 'bg-green-50 text-green-700';
      
      return {
        icon: <AlertCircle size={12} />,
        color,
        label: foundSeverity.name
      };
    }
    
    return severityConfig.medium;
  };

  const getStatusConfig = (status) => {
    if (!status) return { color: 'bg-gray-50 text-gray-700', label: 'Unknown' };
    
    const statusStr = status.toLowerCase();
    for (const [key, config] of Object.entries(statusConfig)) {
      if (statusStr.includes(key)) {
        return config;
      }
    }
    
    return { color: 'bg-gray-50 text-gray-700', label: status };
  };

  return (
    <div className="min-h-screen bg-white p-4 sm:p-6">
      {/* Toast Container */}
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
      />
      
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h1 className="text-2xl font-semibold text-gray-800">Incidents</h1>
            <p className="text-sm text-gray-500">Monitor and manage reported incidents</p>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={handleRefresh} 
              className="text-sm px-3 py-2 border rounded-md bg-white border-gray-100 hover:bg-gray-50 flex items-center gap-2"
              disabled={loading}
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
            <button 
              onClick={handleExportCSV}
              disabled={filteredIncidents.length === 0}
              className="text-sm px-3 py-2 border rounded-md bg-white border-gray-100 hover:bg-gray-50 flex items-center gap-2"
            >
              <Download size={16} /> Export CSV
            </button>
            <button 
              onClick={() => setShowCreateModal(true)}
              className="text-sm px-3 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 flex items-center gap-2"
            >
              <Plus size={16} /> New Incident
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-4">
          <div className="bg-gray-50 border border-gray-100 rounded-md p-3 text-sm">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-gray-500">Total</div>
                <div className="text-lg font-semibold text-gray-800">{stats.total}</div>
              </div>
              <div className="w-8 h-8 bg-orange-100 rounded-md flex items-center justify-center">
                <FileText size={16} className="text-orange-600"/>
              </div>
            </div>
          </div>

          <div className="bg-gray-50 border border-gray-100 rounded-md p-3 text-sm">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-gray-500">Open</div>
                <div className="text-lg font-semibold text-red-600">{stats.open}</div>
              </div>
              <div className="w-8 h-8 bg-red-50 rounded-md flex items-center justify-center">
                <AlertTriangle size={16} className="text-red-600"/>
              </div>
            </div>
          </div>

          <div className="bg-gray-50 border border-gray-100 rounded-md p-3 text-sm">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-gray-500">Resolved</div>
                <div className="text-lg font-semibold text-green-600">{stats.resolved}</div>
              </div>
              <div className="w-8 h-8 bg-green-50 rounded-md flex items-center justify-center">
                <CheckCircle size={16} className="text-green-600"/>
              </div>
            </div>
          </div>

          <div className="bg-gray-50 border border-gray-100 rounded-md p-3 text-sm">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-gray-500">Critical</div>
                <div className="text-lg font-semibold text-red-700">{stats.critical}</div>
              </div>
              <div className="w-8 h-8 bg-red-50 rounded-md flex items-center justify-center">
                <AlertOctagon size={16} className="text-red-700"/>
              </div>
            </div>
          </div>

          <div className="bg-gray-50 border border-gray-100 rounded-md p-3 text-sm">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-gray-500">High</div>
                <div className="text-lg font-semibold text-orange-600">{stats.high}</div>
              </div>
              <div className="w-8 h-8 bg-orange-50 rounded-md flex items-center justify-center">
                <TrendingUp size={16} className="text-orange-600"/>
              </div>
            </div>
          </div>

          <div className="bg-gray-50 border border-gray-100 rounded-md p-3 text-sm">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-gray-500">Avg Res</div>
                <div className="text-lg font-semibold text-gray-800">{stats.averageResolution}</div>
              </div>
              <div className="w-8 h-8 bg-blue-50 rounded-md flex items-center justify-center">
                <Clock size={16} className="text-blue-600"/>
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
                placeholder="Search incidents by title, ID, or location..." 
                className="w-full pl-10 pr-3 py-2 border border-gray-100 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              />
            </div>

            <div className="flex items-center gap-2">
              <button 
                onClick={() => setViewMode('list')}
                className={`px-2 py-2 rounded-md text-sm ${viewMode === 'list' ? 'bg-gray-50 text-gray-800' : 'text-gray-500 hover:bg-gray-50'}`}
              >
                <BarChart3 size={16}/>
              </button>
              <button 
                onClick={() => setViewMode('grid')}
                className={`px-2 py-2 rounded-md text-sm ${viewMode === 'grid' ? 'bg-gray-50 text-gray-800' : 'text-gray-500 hover:bg-gray-50'}`}
              >
                <PieChart size={16}/>
              </button>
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

            {selectedIncidents.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">{selectedIncidents.length} selected</span>
                <button 
                  onClick={handleExportCSV}
                  className="px-3 py-2 bg-gray-50 rounded-md text-sm hover:bg-gray-100 flex items-center gap-1"
                >
                  <Download size={14}/> Export Selected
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
                onClick={() => setSelectedFilters({status: 'all', severity: 'all', type: 'all', dateRange: 'all'})}
                className="text-sm text-orange-600 hover:text-orange-700"
              >
                Clear All
              </button>
            )}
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
                  checked={selectedIncidents.length === filteredIncidents.length && filteredIncidents.length > 0}
                  onChange={toggleSelectAll}
                  className="h-4 w-4 text-orange-600 rounded focus:ring-orange-500"
                  disabled={loading || filteredIncidents.length === 0}
                />
                <span className="text-gray-700">Select</span>
              </label>
              <div className="text-sm text-gray-600">
                {loading ? 'Loading...' : `Showing ${filteredIncidents.length} of ${totalIncidents} incidents`}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {filterOptions.status.map(opt => (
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
            </div>
          </div>

          {/* Content */}
          {loading ? (
            <div className="p-8 text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
              <div className="mt-3 text-sm text-gray-600">Loading incidents...</div>
            </div>
          ) : filteredIncidents.length === 0 ? (
            <div className="p-8 text-center text-sm text-gray-600">
              <AlertCircle size={48} className="mx-auto mb-3 text-gray-400" />
              <div>No incidents found matching your criteria</div>
              <button 
                onClick={() => {
                  setSearchTerm('');
                  setSelectedFilters({status: 'all', severity: 'all', type: 'all', dateRange: 'all'});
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
                    <th className="p-3 font-medium">Incident</th>
                    <th className="p-3 font-medium">Status</th>
                    <th className="p-3 font-medium">Severity</th>
                    <th className="p-3 font-medium">Type</th>
                    <th className="p-3 font-medium">Location</th>
                    <th className="p-3 font-medium">Date</th>
                    <th className="p-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredIncidents.map((incident, index) => {
                    const incidentId = incident.id || incident.incident_id || `INC-${index + 1}`;
                    const title = incident.title || incident.subject || incident.incident_title || 'Untitled';
                    const description = incident.description || incident.incident_description || '';
                    const type = incident.type || incident.incident_type || '';
                    const severity = incident.severity || incident.incident_severity || '';
                    const status = incident.status || incident.incident_status || '';
                    const location = incident.location || incident.incident_location || '';
                    const date = incident.date || incident.created_at || incident.incident_date || '';
                    const reportedBy = incident.reported_by || incident.reportedBy || '';
                    
                    const typeConfig = getTypeConfig(type);
                    const severityConfig = getSeverityConfig(severity);
                    const statusConfig = getStatusConfig(status);
                    
                    return (
                      <tr key={incidentId} className="hover:bg-gray-50 transition-colors">
                        <td className="p-3 align-top">
                          <div className="flex items-start gap-3">
                            <input 
                              type="checkbox" 
                              checked={selectedIncidents.includes(incidentId)}
                              onChange={() => toggleIncidentSelection(incidentId)}
                              className="mt-1 h-4 w-4 text-orange-600 rounded focus:ring-orange-500"
                            />
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <div className="text-xs text-gray-500">#{incidentId}</div>
                              </div>
                              <div className="font-medium text-gray-800">{title}</div>
                              {description && (
                                <div className="text-xs text-gray-500 mt-1 truncate max-w-xs">
                                  {description}
                                </div>
                              )}
                              {reportedBy && (
                                <div className="text-xs text-gray-600 mt-1 flex items-center gap-1">
                                  <User size={12}/>
                                  Reported by: {reportedBy}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="p-3 align-top">
                          <div className="flex flex-col gap-1">
                            <span className={`px-2 py-0.5 rounded-full text-xs ${statusConfig.color}`}>
                              {statusConfig.label}
                            </span>
                            {(status.toLowerCase() === 'open' || status.toLowerCase() === 'pending') && (
                              <button
                                onClick={() => handleUpdateStatus(incidentId, 'resolved')}
                                className="text-xs text-green-600 hover:text-green-700 hover:underline"
                              >
                                Mark Resolved
                              </button>
                            )}
                          </div>
                        </td>
                        
                        <td className="p-3 align-top">
                          <span className={`px-2 py-0.5 rounded-full text-xs ${severityConfig.color}`}>
                            {severityConfig.label}
                          </span>
                        </td>
                        
                        <td className="p-3 align-top">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs ${typeConfig.color}`}>
                            {typeConfig.icon}
                            {typeConfig.label}
                          </span>
                        </td>
                        
                        <td className="p-3 align-top">
                          <div className="text-sm">
                            {location || 'N/A'}
                          </div>
                        </td>
                        
                        <td className="p-3 align-top">
                          <div className="text-sm">
                            {formatDate(date)}
                          </div>
                        </td>
                        
                        <td className="p-3 align-top">
                          <div className="flex items-center gap-2">
                            <button 
                              className="p-1.5 text-gray-500 hover:text-orange-600 rounded-md hover:bg-orange-50"
                              title="View Details"
                            >
                              <Eye size={14}/>
                            </button>
                            <button 
                              className="p-1.5 text-gray-500 hover:text-blue-600 rounded-md hover:bg-blue-50"
                              title="Edit"
                            >
                              <Edit size={14}/>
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

          {/* Footer */}
          {totalPages > 1 && (
            <div className="p-3 border-t border-gray-100 text-sm flex items-center justify-between bg-gray-50">
              <div className="text-gray-600">
                Page {page} of {totalPages} • {filteredIncidents.length} items shown
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setPage(prev => Math.max(1, prev - 1))}
                  disabled={page === 1}
                  className={`px-3 py-1 border rounded-md text-sm ${
                    page === 1 
                      ? 'text-gray-400 border-gray-200 cursor-not-allowed' 
                      : 'text-gray-700 border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  Previous
                </button>
                <button className="px-3 py-1 bg-orange-600 text-white rounded-md text-sm">
                  {page}
                </button>
                <button 
                  onClick={() => setPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={page === totalPages}
                  className={`px-3 py-1 border rounded-md text-sm ${
                    page === totalPages
                      ? 'text-gray-400 border-gray-200 cursor-not-allowed' 
                      : 'text-gray-700 border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Mobile View */}
        <div className="md:hidden space-y-3 mb-4">
          {loading ? (
            <div className="text-center text-sm text-gray-500 py-8">
              <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-orange-500 mb-2"></div>
              <div>Loading incidents...</div>
            </div>
          ) : filteredIncidents.length === 0 ? (
            <div className="text-center text-sm text-gray-500 py-8">
              <AlertCircle size={32} className="mx-auto mb-2 text-gray-400" />
              <div>No incidents found</div>
              <button 
                onClick={() => {
                  setSearchTerm('');
                  setSelectedFilters({status: 'all', severity: 'all', type: 'all', dateRange: 'all'});
                }}
                className="mt-2 text-sm text-orange-600 hover:text-orange-700"
              >
                Clear filters
              </button>
            </div>
          ) : (
            filteredIncidents.map((incident, index) => {
              const incidentId = incident.id || incident.incident_id || `INC-${index + 1}`;
              const title = incident.title || incident.subject || incident.incident_title || 'Untitled';
              const description = incident.description || incident.incident_description || '';
              const type = incident.type || incident.incident_type || '';
              const severity = incident.severity || incident.incident_severity || '';
              const status = incident.status || incident.incident_status || '';
              const location = incident.location || incident.incident_location || '';
              const date = incident.date || incident.created_at || incident.incident_date || '';
              const reportedBy = incident.reported_by || incident.reportedBy || '';
              
              const typeConfig = getTypeConfig(type);
              const severityConfig = getSeverityConfig(severity);
              const statusConfig = getStatusConfig(status);
              
              return (
                <div key={incidentId} className="border border-gray-100 rounded-md p-3 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <div className="text-xs text-gray-500">#{incidentId}</div>
                          <div className={`text-xs px-2 py-0.5 rounded-full ${severityConfig.color}`}>
                            {severityConfig.label}
                          </div>
                        </div>
                        <div className={`text-xs px-2 py-0.5 rounded-full ${statusConfig.color}`}>
                          {statusConfig.label}
                        </div>
                      </div>

                      <div className="font-medium text-gray-900">{title}</div>
                      {description && (
                        <div className="text-sm text-gray-600 mt-1 line-clamp-2">{description}</div>
                      )}

                      <div className="mt-3 flex flex-wrap gap-2 items-center text-xs text-gray-600">
                        <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full ${typeConfig.color}`}>
                          {typeConfig.icon}
                          <span>{typeConfig.label}</span>
                        </div>
                        {reportedBy && (
                          <div className="inline-flex items-center gap-1">
                            <User size={12} /> {reportedBy}
                          </div>
                        )}
                      </div>

                      <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
                        {location && (
                          <div className="flex items-center gap-2">
                            <MapPin size={12} /> 
                            <span>{location}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-2">
                          <Calendar size={12} /> 
                          <span>{formatDate(date)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <button
                        onClick={() => toggleIncidentSelection(incidentId)}
                        className={`px-2 py-1 text-xs rounded-md border ${
                          selectedIncidents.includes(incidentId)
                            ? 'bg-orange-50 text-orange-700 border-orange-200'
                            : 'bg-white text-gray-700 border-gray-100 hover:bg-gray-50'
                        }`}
                      >
                        {selectedIncidents.includes(incidentId) ? 'Selected' : 'Select'}
                      </button>

                      <div className="flex gap-1">
                        <button 
                          className="p-1 text-gray-500 hover:text-orange-600 rounded-md hover:bg-gray-100"
                          title="View"
                        >
                          <Eye size={14} />
                        </button>
                        {(status.toLowerCase() === 'open' || status.toLowerCase() === 'pending') && (
                          <button 
                            onClick={() => handleUpdateStatus(incidentId, 'resolved')}
                            className="p-1 text-gray-500 hover:text-green-600 rounded-md hover:bg-gray-100"
                            title="Mark Resolved"
                          >
                            <CheckCircle size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Create Incident Modal */}
        {showCreateModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-800">Report New Incident</h3>
              </div>
              
              <div className="p-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Title *
                    </label>
                    <input
                      type="text"
                      value={newIncident.title}
                      onChange={e => setNewIncident({...newIncident, title: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      placeholder="Brief description of the incident"
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Description *
                    </label>
                    <textarea
                      value={newIncident.description}
                      onChange={e => setNewIncident({...newIncident, description: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      placeholder="Detailed description of what happened"
                      rows={3}
                      required
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Type *
                      </label>
                      <select
                        value={newIncident.type}
                        onChange={e => setNewIncident({...newIncident, type: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        required
                      >
                        <option value="">Select type</option>
                        {incidentTypes.map((type, index) => (
                          <option key={type.id || index} value={type.name || type}>
                            {type.name || type}
                          </option>
                        ))}
                        <option value="equipment">Equipment</option>
                        <option value="safety">Safety</option>
                        <option value="security">Security</option>
                        <option value="facility">Facility</option>
                        <option value="service">Service</option>
                        <option value="behavior">Behavior</option>
                        <option value="medical">Medical</option>
                        <option value="seat">Seat</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Severity *
                      </label>
                      <select
                        value={newIncident.severity}
                        onChange={e => setNewIncident({...newIncident, severity: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        required
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="critical">Critical</option>
                      </select>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Location
                      </label>
                      <input
                        type="text"
                        value={newIncident.location}
                        onChange={e => setNewIncident({...newIncident, location: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        placeholder="Building/Floor"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Room Number
                      </label>
                      <input
                        type="text"
                        value={newIncident.roomNumber}
                        onChange={e => setNewIncident({...newIncident, roomNumber: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        placeholder="Room number"
                      />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Reported By
                      </label>
                      <input
                        type="text"
                        value={newIncident.reportedBy}
                        onChange={e => setNewIncident({...newIncident, reportedBy: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        placeholder="Your name"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Affected People
                      </label>
                      <input
                        type="number"
                        value={newIncident.affectedPeople}
                        onChange={e => setNewIncident({...newIncident, affectedPeople: parseInt(e.target.value) || 1})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        min="1"
                      />
                    </div>
                  </div>
                </div>
                
                <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-200">
                  <button
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 text-sm border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCreateIncident}
                    disabled={loading || !newIncident.title || !newIncident.description || !newIncident.type}
                    className="px-4 py-2 text-sm bg-orange-600 text-white rounded-md hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Creating...' : 'Create Incident'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 text-sm text-center text-gray-500">
          Need help? incidents@coworkeys.com • Last updated: {new Date().toLocaleDateString()}
        </div>
      </div>
    </div>
  );
};

export default IncidentsPage;