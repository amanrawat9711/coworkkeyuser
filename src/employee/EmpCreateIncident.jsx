import React, { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import Swal from 'sweetalert2';
import { getIncidentTypes, createIncident, fetchSeverities } from '../api';

// Utility function to get user info from localStorage
const getEmployeeInfo = () => {
  try {
    const userDataStr = localStorage.getItem('user');
    if (!userDataStr) {
      console.warn('No user data found in localStorage');
      return null;
    }
    
    const user = JSON.parse(userDataStr);
    console.log('👤 Employee data from localStorage:', user);
    
    // Extract employee info
    return {
      id: user.id,
      personnel_id: user.personnel_id || user.personnelId || user.employee_id,
      name: user.name || user.full_name,
      email: user.email,
      role: user.role || user.type || 'employee',
      roles: user.roles || [user.role || user.type || 'employee']
    };
  } catch (error) {
    console.error('Error parsing employee data:', error);
    return null;
  }
};

export default function EmployeeCreateIncidentForm() {
  const [employeeInfo, setEmployeeInfo] = useState(null);
  const [incidentTypes, setIncidentTypes] = useState([]);
  const [severities, setSeverities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    incident_type_id: '',
    severity: '',
    priority: 'normal',
    department: '',
    location: '',
  });

  const [isFetchingData, setIsFetchingData] = useState(false);

  // Check authentication and get employee info on mount
  useEffect(() => {
    const checkAuth = () => {
      const info = getEmployeeInfo();
      
      if (!info) {
        Swal.fire({
          title: 'Authentication Required',
          text: 'Please log in to report incidents',
          icon: 'warning',
          confirmButtonText: 'Login',
        }).then(() => {
          window.location.href = '/login';
        });
        return;
      }
      
      // Check if user is employee
      const isEmployee = info.role === 'employee' || 
                        info.roles?.includes('employee') || 
                        info.role?.toLowerCase().includes('employee');
      
      if (!isEmployee) {
        Swal.fire({
          title: 'Access Denied',
          text: 'This feature is only available for employees',
          icon: 'error',
          confirmButtonText: 'OK',
        }).then(() => {
          window.location.href = '/dashboard';
        });
        return;
      }
      
      console.log('✅ Employee authenticated:', info);
      setEmployeeInfo(info);
    };
    
    checkAuth();
  }, []);

  // Fetch all required data dynamically from APIs
  const fetchAllData = useCallback(async () => {
    if (!employeeInfo) return;
    
    setLoading(true);
    setError(null);
    setIsFetchingData(true);
    
    try {
      console.log('📡 Fetching incident data for employee:', employeeInfo.personnel_id);
      
      // Fetch data sequentially with better error handling
      let incidentTypesData = [];
      let severitiesData = [];

      // 1. Fetch Incident Types
      try {
        const incidentTypesResponse = await getIncidentTypes();
        console.log('📥 Incident Types Response:', incidentTypesResponse);
        
        // Handle different API response structures
        if (incidentTypesResponse?.success) {
          incidentTypesData = incidentTypesResponse.data || incidentTypesResponse.body?.data || [];
        } else if (incidentTypesResponse?.data) {
          incidentTypesData = incidentTypesResponse.data;
        } else if (incidentTypesResponse?.body?.data) {
          incidentTypesData = incidentTypesResponse.body.data;
        } else if (Array.isArray(incidentTypesResponse)) {
          incidentTypesData = incidentTypesResponse;
        }
        
        // Ensure we have an array
        if (!Array.isArray(incidentTypesData)) {
          if (incidentTypesData && typeof incidentTypesData === 'object') {
            incidentTypesData = Object.values(incidentTypesData);
          } else {
            incidentTypesData = [];
          }
        }
        
        // Process incident types
        const processedIncidentTypes = incidentTypesData
          .filter(item => item && (item.id || item.incident_type_id || item._id))
          .map(item => ({
            id: String(item.incident_type_id || item.id || item._id),
            name: item.name || item.type_name || item.title || 'Unnamed Type',
            description: item.description || ''
          }));
        
        console.log('📊 Processed Incident Types:', processedIncidentTypes);
        setIncidentTypes(processedIncidentTypes);
        
        // Set default incident type if available
        if (processedIncidentTypes.length > 0 && !formData.incident_type_id) {
          setFormData(prev => ({
            ...prev,
            incident_type_id: processedIncidentTypes[0].id
          }));
        }
      } catch (incidentError) {
        console.error('❌ Error fetching incident types:', incidentError);
        // Continue with other data fetches
      }

      // 2. Fetch Severities
      try {
        const severitiesResponse = await fetchSeverities();
        console.log('📥 Severities Response:', severitiesResponse);
        
        // Handle different API response structures
        if (severitiesResponse?.success) {
          severitiesData = severitiesResponse.data || severitiesResponse.body?.data || [];
        } else if (severitiesResponse?.data) {
          severitiesData = severitiesResponse.data;
        } else if (severitiesResponse?.body?.data) {
          severitiesData = severitiesResponse.body.data;
        } else if (Array.isArray(severitiesResponse)) {
          severitiesData = severitiesResponse;
        }
        
        // Ensure we have an array
        if (!Array.isArray(severitiesData)) {
          if (severitiesData && typeof severitiesData === 'object') {
            severitiesData = Object.values(severitiesData);
          } else {
            severitiesData = [];
          }
        }
        
        // Process severities - handle different field names
        const processedSeverities = severitiesData.length > 0 
          ? severitiesData
              .filter(item => item && (item.type || item.name || item.severity_level))
              .map(item => ({
                id: String(item.id || item._id || Math.random().toString(36).substr(2, 9)),
                type: (item.type || item.name || item.severity_level || 'medium').toLowerCase(),
                label: item.label || 
                      item.display_name || 
                      (item.type || item.name || 'Medium').charAt(0).toUpperCase() + 
                      (item.type || item.name || 'Medium').slice(1)
              }))
          : [
              { id: '1', type: 'low', label: 'Low' },
              { id: '2', type: 'medium', label: 'Medium' },
              { id: '3', type: 'high', label: 'High' },
              { id: '4', type: 'critical', label: 'Critical' }
            ];
        
        console.log('📊 Processed Severities:', processedSeverities);
        setSeverities(processedSeverities);
        
        // Set default severity if available
        if (processedSeverities.length > 0 && !formData.severity) {
          setFormData(prev => ({
            ...prev,
            severity: processedSeverities[0].type
          }));
        }
      } catch (severityError) {
        console.error('❌ Error fetching severities:', severityError);
        // Use default severities
        const defaultSeverities = [
          { id: '1', type: 'low', label: 'Low' },
          { id: '2', type: 'medium', label: 'Medium' },
          { id: '3', type: 'high', label: 'High' },
          { id: '4', type: 'critical', label: 'Critical' }
        ];
        setSeverities(defaultSeverities);
        if (!formData.severity) {
          setFormData(prev => ({ ...prev, severity: 'medium' }));
        }
      }

    } catch (err) {
      console.error('❌ Error in fetchAllData:', err);
      setError('Failed to load form data. Please refresh the page or contact support.');
    } finally {
      setLoading(false);
      setIsFetchingData(false);
    }
  }, [employeeInfo, formData.incident_type_id, formData.severity]);

  useEffect(() => {
    if (employeeInfo) {
      fetchAllData();
    }
  }, [employeeInfo, fetchAllData]);

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

 const handleCreateIncident = async (e) => {
  e.preventDefault();
  
  if (!employeeInfo) {
    Swal.fire({
      title: 'Authentication Error',
      text: 'Please log in again',
      icon: 'error',
      confirmButtonText: 'OK',
    }).then(() => {
      window.location.href = '/login';
    });
    return;
  }

  // Validation based on API requirements
  const errors = [];
  
  if (!formData.title.trim()) {
    errors.push('Incident title is required');
  }
  
  if (!formData.description.trim()) {
    errors.push('Description is required');
  }
  
  if (!formData.incident_type_id) {
    errors.push('Incident type is required');
  }
  
  if (!formData.severity) {
    errors.push('Severity level is required');
  }
  
  if (errors.length > 0) {
    Swal.fire({
      title: 'Validation Error',
      html: `<div class="text-left">${errors.map(err => `<p class="mb-1">• ${err}</p>`).join('')}</div>`,
      icon: 'error',
      confirmButtonText: 'OK',
    });
    return;
  }

  setSubmitting(true);
  
  try {
    // Prepare incident data according to API requirements
    // The backend has a typo in validation rule (nullabel instead of nullable)
    // We need to send data that bypasses this validation issue
    
    const incidentData = {
      title: formData.title.trim(),
      description: formData.description.trim(),
      incident_type_id: formData.incident_type_id,
      severity: formData.severity,
      
      // Try different approaches for asset_id to work around the backend validation error
      // Option 1: Omit the asset_id field completely (if backend allows it)
      // Option 2: Send an empty string
      // Option 3: Send a valid number (like 0 or 1)
      
      // First, let's try omitting it completely
      // If that doesn't work, we'll try with different values
      
      // Optional fields - only include if they have values
      ...(formData.priority && formData.priority.trim() !== '' && { priority: formData.priority }),
      ...(formData.department && formData.department.trim() !== '' && { department: formData.department }),
      ...(formData.location && formData.location.trim() !== '' && { location: formData.location }),
      
      // Reporter information
      reported_by: employeeInfo.personnel_id,
      reported_by_name: employeeInfo.name,
      reported_by_email: employeeInfo.email,
      reported_by_role: 'employee',
      status: 'open'
    };

    console.log('📤 Creating incident with data (without asset_id):', incidentData);

    // First attempt: Try without asset_id
    let response = await createIncident(incidentData);
    
    // If first attempt fails with asset error, try with asset_id
    if (!response?.success && !response?.status?.toString().startsWith('2')) {
      const errorText = JSON.stringify(response).toLowerCase();
      
      if (errorText.includes('asset') || errorText.includes('no query')) {
        console.log('⚠️ First attempt failed, trying with asset_id...');
        
        // Try different asset_id values
        const attempts = [
          { asset_id: 0 },      // Try with 0
          { asset_id: 1 },      // Try with 1
          { asset_id: "" },     // Try with empty string
          { asset_id: null },   // Try with null
        ];
        
        for (let attempt of attempts) {
          try {
            console.log(`🔄 Trying with asset_id: ${attempt.asset_id}`);
            response = await createIncident({
              ...incidentData,
              ...attempt
            });
            
            // Check if this attempt was successful
            if (response?.success || response?.status?.toString().startsWith('2')) {
              console.log(`✅ Success with asset_id: ${attempt.asset_id}`);
              break; // Exit the loop if successful
            }
          } catch (attemptError) {
            console.log(`❌ Failed with asset_id: ${attempt.asset_id}`, attemptError);
            continue; // Try next attempt
          }
        }
      }
    }

    console.log('✅ Final incident creation response:', response);

    // Handle response properly based on your API structure
    if (response?.success || response?.status === 201 || response?.status === 200 || response?.status === 'success') {
      // Get incident ID from response
      const incidentId = response?.data?.id || 
                        response?.body?.id || 
                        response?.id || 
                        response?.incident_id ||
                        response?.data?.incident_id ||
                        'N/A';
      
      await Swal.fire({
        title: 'Success!',
        html: `
          <div class="text-left">
            <p class="mb-3 font-medium">Incident reported successfully!</p>
            <div class="bg-gray-50 p-3 rounded-lg mb-3">
              <p class="text-sm text-gray-600">Incident ID: <span class="font-semibold text-gray-800">${incidentId}</span></p>
              <p class="text-sm text-gray-600 mt-1">Title: <span class="font-medium">${formData.title}</span></p>
              <p class="text-sm text-gray-600 mt-1">Severity: <span class="font-medium capitalize">${formData.severity}</span></p>
            </div>
            <p class="text-sm text-gray-600">You will receive updates about this incident.</p>
          </div>
        `,
        icon: 'success',
        confirmButtonText: 'View Incidents',
        showCancelButton: true,
        cancelButtonText: 'Report Another',
        confirmButtonColor: '#3b82f6',
        cancelButtonColor: '#6b7280',
      }).then((result) => {
        if (result.isConfirmed) {
          window.location.href = '/employee/incidents';
        } else {
          // Reset form but keep basic selections
          setFormData(prev => ({
            ...prev,
            title: '',
            description: '',
            severity: severities.length > 0 ? severities[0].type : 'medium',
            priority: 'normal',
            department: '',
            location: '',
          }));
        }
      });
    } else {
      // Handle validation errors from the response
      let errorMessage = 'Failed to create incident';
      
      if (response?.message) {
        // If the response has a message object with validation errors
        if (typeof response.message === 'object') {
          const errorMessages = Object.entries(response.message)
            .flatMap(([field, messages]) => 
              Array.isArray(messages) 
                ? messages.map(msg => `${field}: ${msg}`)
                : [`${field}: ${messages}`]
            );
          errorMessage = errorMessages.join(', ');
        } else {
          errorMessage = response.message;
        }
      } else if (response?.body?.message) {
        const validationErrors = response.body.message;
        if (typeof validationErrors === 'object') {
          const errorMessages = Object.entries(validationErrors)
            .flatMap(([field, messages]) => 
              Array.isArray(messages) 
                ? messages.map(msg => `${field}: ${msg}`)
                : [`${field}: ${messages}`]
            );
          errorMessage = errorMessages.join(', ');
        } else {
          errorMessage = validationErrors;
        }
      } else if (response?.errors) {
        const errorMessages = Object.values(response.errors).flat();
        errorMessage = errorMessages.join(', ');
      } else if (response?.error) {
        errorMessage = response.error;
      }
      
      // Special handling for the validation rule typo
      if (errorMessage.includes('validateNullabel')) {
        errorMessage = 'Backend validation error: There is a typo in validation rules. Please contact IT support.';
      }
      
      throw new Error(errorMessage);
    }
    
  } catch (err) {
    console.error('❌ Incident creation error:', err);
    
    let errorMessage = err.message || 'Failed to report incident. Please try again.';
    
    // Handle specific error cases
    if (errorMessage.toLowerCase().includes('token') || 
        errorMessage.includes('401') || 
        errorMessage.includes('unauthorized')) {
      errorMessage = 'Your session has expired. Please log in again.';
      localStorage.clear();
      setTimeout(() => {
        window.location.href = '/login';
      }, 2000);
    } else if (errorMessage.includes('403') || errorMessage.includes('forbidden')) {
      errorMessage = 'You do not have permission to report incidents.';
    } else if (errorMessage.includes('validateNullabel')) {
      errorMessage = 'System Error: Backend validation rule has a typo. Please contact IT support immediately.';
    } else if (errorMessage.includes('asset') || errorMessage.includes('Asset')) {
      errorMessage = 'System requires asset information. Please contact IT support to fix backend validation.';
    }
    
    await Swal.fire({
      title: 'Report Failed',
      html: `
        <div class="text-left">
          <p class="mb-2 text-red-600 font-medium">${errorMessage}</p>
          <p class="text-sm text-gray-600 mt-2">Please try again or contact IT support.</p>
          ${errorMessage.includes('validateNullabel') ? 
            '<p class="text-sm text-red-600 mt-2 font-medium">⚠️ This is a backend system error that needs to be fixed by IT support.</p>' 
            : ''}
        </div>
      `,
      icon: 'error',
      confirmButtonText: 'OK',
      confirmButtonColor: '#ef4444',
    });
  } finally {
    setSubmitting(false);
  }
};
  const handleClearForm = () => {
    Swal.fire({
      title: 'Clear Form?',
      text: 'All entered data will be lost.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, clear it',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#6b7280',
      cancelButtonColor: '#3b82f6',
    }).then((result) => {
      if (result.isConfirmed) {
        setFormData({
          title: '',
          description: '',
          incident_type_id: incidentTypes.length > 0 ? incidentTypes[0].id : '',
          severity: severities.length > 0 ? severities[0].type : 'medium',
          priority: 'normal',
          department: '',
          location: '',
        });
      }
    });
  };

  const handleRefreshData = async () => {
    setError(null);
    await fetchAllData();
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-blue-500 mx-auto mb-6"></div>
          <p className="text-gray-800 font-semibold text-lg mb-2">Loading Incident Reporting System</p>
          <p className="text-gray-600 max-w-md mx-auto">
            Fetching incident types and severity levels from the server...
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={handleRefreshData}
              className="px-4 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors text-sm font-medium"
            >
              Refresh Data
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm font-medium"
            >
              Reload Page
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Not authenticated state
  if (!employeeInfo) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-lg p-8 max-w-md w-full">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-6">
              <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m0 0v2m0-2h2m-2 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Authentication Required</h2>
            <p className="text-gray-600 mb-6">Please log in to access the incident reporting system.</p>
            <button
              onClick={() => window.location.href = '/login'}
              className="w-full bg-blue-600 text-white font-medium py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Go to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Report Incident</h1>
              <p className="text-gray-600 mt-2">Report any issues or incidents for quick resolution</p>
            </div>
            <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-200">
              <div className="text-right">
                <div className="text-xs text-gray-500 uppercase tracking-wide">Employee ID</div>
                <div className="font-semibold text-gray-900 text-lg">{employeeInfo.personnel_id}</div>
                <div className="text-sm text-gray-600">{employeeInfo.name}</div>
                <div className="text-xs text-gray-500 mt-1">{employeeInfo.email}</div>
              </div>
            </div>
          </div>
          
          {/* Stats Bar */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-200">
              <div className="text-sm text-gray-500">Incident Types</div>
              <div className="text-2xl font-bold text-gray-900">{incidentTypes.length}</div>
            </div>
            <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-200">
              <div className="text-sm text-gray-500">Severity Levels</div>
              <div className="text-2xl font-bold text-gray-900">{severities.length}</div>
            </div>
            <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-200">
              <div className="text-sm text-gray-500">Last Updated</div>
              <div className="text-lg font-semibold text-gray-900">
                {isFetchingData ? 'Updating...' : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-start">
              <svg className="w-5 h-5 text-red-500 mr-3 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <div className="flex-1">
                <p className="text-red-800 font-medium">Data Loading Error</p>
                <p className="text-red-700 text-sm mt-1">{error}</p>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={handleRefreshData}
                    className="px-3 py-1 bg-red-100 text-red-700 text-sm rounded hover:bg-red-200 transition-colors"
                  >
                    Retry Loading
                  </button>
                  <button
                    onClick={() => setError(null)}
                    className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded hover:bg-gray-200 transition-colors"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Incident Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200"
        >
          <div className="p-6 md:p-8">
            <form onSubmit={handleCreateIncident} className="space-y-8">
              {/* Incident Details */}
              <div>
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-200">
                  <h2 className="text-xl font-semibold text-gray-900">Incident Details</h2>
                  <span className="text-xs text-red-500 font-medium">* Required Fields</span>
                </div>
                
                <div className="space-y-6">
                  <div>
                    <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
                      Incident Title <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      id="title"
                      name="title"
                      value={formData.title}
                      onChange={handleFormChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                      placeholder="Brief description of the incident"
                      required
                      maxLength={200}
                    />
                    <div className="mt-2 flex justify-between text-xs text-gray-500">
                      <span>Be concise but descriptive (e.g., "Software issue", "Access problem", "Hardware malfunction")</span>
                      <span>{formData.title.length}/200</span>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
                      Detailed Description <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      id="description"
                      name="description"
                      value={formData.description}
                      onChange={handleFormChange}
                      rows={6}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                      placeholder="Describe the incident in detail. What happened? When did it start? What have you tried? Any error messages?"
                      required
                    />
                    <div className="mt-2 text-xs text-gray-500">
                      Include as much detail as possible to help us resolve the issue quickly.
                    </div>
                  </div>
                </div>
              </div>

              {/* Classification */}
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-4 pb-3 border-b border-gray-200">Classification</h2>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Incident Type */}
                  <div>
                    <label htmlFor="incident_type_id" className="block text-sm font-medium text-gray-700 mb-2">
                      Incident Type <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="incident_type_id"
                      name="incident_type_id"
                      value={formData.incident_type_id}
                      onChange={handleFormChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white transition-colors"
                      required
                      disabled={incidentTypes.length === 0 || isFetchingData}
                    >
                      <option value="">
                        {incidentTypes.length === 0 ? 'Loading incident types...' : 'Select Incident Type'}
                      </option>
                      {incidentTypes.map(type => (
                        <option key={`type-${type.id}-${type.name}`} value={type.id} title={type.description}>
                          {type.name}
                        </option>
                      ))}
                    </select>
                    {incidentTypes.length === 0 ? (
                      <div className="mt-2 p-2 bg-gray-50 rounded">
                        <p className="text-xs text-gray-600">Loading incident types from server...</p>
                      </div>
                    ) : (
                      <div className="mt-2 text-xs text-gray-500">
                        Select the category that best describes this incident.
                      </div>
                    )}
                  </div>

                  {/* Severity Level */}
                  <div>
                    <label htmlFor="severity" className="block text-sm font-medium text-gray-700 mb-2">
                      Severity Level <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="severity"
                      name="severity"
                      value={formData.severity}
                      onChange={handleFormChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white transition-colors"
                      required
                    >
                      <option value="">Select Severity Level</option>
                      {severities.map(severity => (
                        <option key={`severity-${severity.id}-${severity.type}`} value={severity.type}>
                          {severity.label}
                        </option>
                      ))}
                    </select>
                    
                    {/* Severity Description */}
                    {formData.severity && (
                      <div className={`mt-3 p-3 rounded-lg border ${
                        formData.severity === 'critical' 
                          ? 'bg-red-50 border-red-200 text-red-800' 
                          : formData.severity === 'high' 
                          ? 'bg-orange-50 border-orange-200 text-orange-800'
                          : formData.severity === 'medium' 
                          ? 'bg-yellow-50 border-yellow-200 text-yellow-800'
                          : 'bg-green-50 border-green-200 text-green-800'
                      }`}>
                        <div className="flex items-center">
                          <div className={`flex-shrink-0 w-3 h-3 rounded-full mr-2 ${
                            formData.severity === 'critical' ? 'bg-red-500' :
                            formData.severity === 'high' ? 'bg-orange-500' :
                            formData.severity === 'medium' ? 'bg-yellow-500' :
                            'bg-green-500'
                          }`}></div>
                          <span className="font-medium capitalize">{formData.severity} Priority</span>
                        </div>
                        <p className="text-xs mt-1">
                          {formData.severity === 'critical' 
                            ? 'System completely down, affecting multiple users'
                            : formData.severity === 'high' 
                            ? 'Significant impact on work, needs immediate attention'
                            : formData.severity === 'medium' 
                            ? 'Moderate impact, can wait for normal working hours'
                            : 'Minor issue, no impact on productivity'
                          }
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

         

              {/* Form Actions */}
              <div className="pt-8 border-t border-gray-200">
                <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                  
                  <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={handleClearForm}
                      disabled={submitting || isFetchingData}
                      className="px-5 py-3 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Clear Form
                    </button>
                    
                    <button
                      type="submit"
                      disabled={submitting || incidentTypes.length === 0}
                      className="px-5 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white font-medium rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center min-w-[160px] shadow-sm"
                    >
                      {submitting ? (
                        <>
                          <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                          Submitting...
                        </>
                      ) : (
                        <>
                          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m0 0v2m0-2h2m-2 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          Submit Incident
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </motion.div>

        {/* Footer Help */}
        <div className="mt-8 text-center">
          <p className="text-sm text-gray-500">
            Need help? Contact IT Support at 
            <a href="mailto:it-support@company.com" className="text-blue-600 hover:text-blue-800 ml-1">
              it-support@company.com
            </a>
            {' '}or call extension 5555.
          </p>
        </div>
      </div>
    </div>
  );
}