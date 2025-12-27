import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Swal from 'sweetalert2';
import { getIncidentTypes, createIncident, fetchSeverities } from '../api';

export default function CreateIncidentForm() {
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [userId, setUserId] = useState(null);
    const [token, setToken] = useState(null);
    const [userData, setUserData] = useState(null);
    const [incidentTypes, setIncidentTypes] = useState([]);
    const [severities, setSeverities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        incident_type_id: '',
        severity: 'medium',
    });

    // Get user data from localStorage on mount - dynamic handling
    useEffect(() => {
        const checkAuthentication = () => {
            console.log('🔍 Checking authentication...');
            
            // Try multiple possible storage keys for user data
            const possibleUserKeys = ['user', 'authUser', 'currentUser', 'userData'];
            let foundUser = null;
            
            for (const key of possibleUserKeys) {
                const data = localStorage.getItem(key);
                if (data) {
                    try {
                        const parsed = JSON.parse(data);
                        console.log(`🔍 Found user data in key "${key}":`, parsed);
                        foundUser = parsed;
                        break;
                    } catch (e) {
                        console.log(`⚠️ Could not parse data from key "${key}"`);
                    }
                }
            }
            
            // Get token from common locations
            const token = localStorage.getItem('token') || 
                          localStorage.getItem('access_token') || 
                          localStorage.getItem('authToken');
            
            console.log('🔍 Found token:', token ? 'Yes' : 'No');
            
            if (foundUser) {
                setUserData(foundUser);
                
                // Try to extract user ID from different possible field names
                const userId = foundUser.id || 
                               foundUser.userId || 
                               foundUser.personnel_id || 
                               foundUser.personnelId || 
                               foundUser.employee_id || 
                               foundUser.employeeId;
                
                console.log('🔍 Extracted userId:', userId);
                setUserId(userId);
                
                // Set token if not already set
                if (!token && foundUser.token) {
                    setToken(foundUser.token);
                    console.log('✅ Using token from user data');
                } else if (token) {
                    setToken(token);
                    console.log('✅ Using token from localStorage');
                }
                
                if (!userId) {
                    console.log('⚠️ Warning: Could not find user ID in user data');
                    Swal.fire({
                        text: 'User ID not found in profile',
                        icon: 'warning',
                        timer: 2000,
                        showConfirmButton: false,
                    });
                }
            } else if (token) {
                console.log('✅ Token found but no user data');
                setToken(token);
                
                // Try to decode JWT token to get user info
                try {
                    const payload = JSON.parse(atob(token.split('.')[1]));
                    console.log('🔍 Decoded token payload:', payload);
                    
                    // Extract user ID from token payload
                    const userIdFromToken = payload.sub || 
                                           payload.userId || 
                                           payload.id || 
                                           payload.personnel_id;
                    
                    if (userIdFromToken) {
                        setUserId(userIdFromToken);
                        console.log('✅ Extracted userId from token:', userIdFromToken);
                    }
                } catch (e) {
                    console.log('⚠️ Could not decode token or extract user ID');
                }
            } else {
                console.log('❌ No authentication data found');
                Swal.fire({
                    title: 'Authentication Required',
                    text: 'Please log in to create incidents',
                    icon: 'warning',
                    confirmButtonText: 'OK',
                }).then(() => {
                    // Redirect to login page or refresh
                    window.location.href = '/login';
                });
            }
        };
        
        checkAuthentication();
    }, []);

    // Fetch incident types and severities
    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                // Check if we have a token before making API calls
                const currentToken = token || localStorage.getItem('token');
                
                if (!currentToken) {
                    setError('Authentication token not found');
                    setLoading(false);
                    return;
                }
                
                const [incidentTypesResponse, severitiesResponse] = await Promise.all([
                    getIncidentTypes(),
                    fetchSeverities(),
                ]);

                console.log('📥 Incident Types Response:', incidentTypesResponse);
                console.log('📥 Severities Response:', severitiesResponse);

                // Process incident types - handle different response structures
                let incidentDataArray = [];
                
                if (incidentTypesResponse?.body?.data) {
                    const rawData = incidentTypesResponse.body.data;
                    
                    // Handle array response
                    if (Array.isArray(rawData)) {
                        incidentDataArray = rawData;
                    } 
                    // Handle object response (could be key-value pairs)
                    else if (typeof rawData === 'object') {
                        incidentDataArray = Object.values(rawData).filter(item => 
                            item && typeof item === 'object'
                        );
                    }
                } else if (Array.isArray(incidentTypesResponse?.data)) {
                    incidentDataArray = incidentTypesResponse.data;
                } else if (Array.isArray(incidentTypesResponse?.body)) {
                    incidentDataArray = incidentTypesResponse.body;
                }
                
                const processedIncidentTypes = incidentDataArray
                    .filter(item => item && (item.incident_type_id || item.id || item.type_id))
                    .map(item => ({
                        incident_type_id: item.incident_type_id || item.id || item.type_id,
                        name: item.name || item.type_name || item.label || 'Unnamed Type',
                    }));
                    
                console.log('📊 Processed Incident Types:', processedIncidentTypes);
                setIncidentTypes(processedIncidentTypes);

                // Process severities - handle different response structures
                let severityDataArray = [];
                
                if (severitiesResponse?.body?.data) {
                    const rawData = severitiesResponse.body.data;
                    
                    if (Array.isArray(rawData)) {
                        severityDataArray = rawData;
                    } else if (typeof rawData === 'object') {
                        severityDataArray = Object.values(rawData).filter(item => 
                            item && typeof item === 'object'
                        );
                    }
                } else if (Array.isArray(severitiesResponse?.data)) {
                    severityDataArray = severitiesResponse.data;
                } else if (Array.isArray(severitiesResponse?.body)) {
                    severityDataArray = severitiesResponse.body;
                }
                
                const processedSeverities = severityDataArray
                    .filter(item => item && (item.type || item.name || item.severity_level))
                    .map(item => ({
                        id: item.id || item.severity_id || Math.random(),
                        type: item.type || item.name || item.severity_level,
                    }));
                    
                console.log('📊 Processed Severities:', processedSeverities);
                setSeverities(processedSeverities);

                // Set default values
                if (processedIncidentTypes.length > 0) {
                    setFormData(prev => ({
                        ...prev,
                        incident_type_id: processedIncidentTypes[0].incident_type_id.toString(),
                    }));
                }
                
                if (processedSeverities.length > 0) {
                    setFormData(prev => ({
                        ...prev,
                        severity: processedSeverities[0].type,
                    }));
                }

                setError(null);
            } catch (err) {
                console.error('❌ Error fetching data:', err);
                setError('Failed to fetch incident types or severities. Please try again.');
                setIncidentTypes([]);
                setSeverities([]);
                setFormData(prev => ({ 
                    ...prev, 
                    severity: 'medium',
                    incident_type_id: ''
                }));
            } finally {
                setLoading(false);
            }
        };

        // Only fetch data if we have authentication
        if (userId || token) {
            fetchData();
        } else {
            setLoading(false);
            setError('Please log in to access this feature');
        }
    }, [userId, token]);

    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleCreateIncident = async (e) => {
        e.preventDefault();
        
        if (!userId) {
            Swal.fire({
                title: 'Authentication Required',
                text: 'User ID not found. Please log in again.',
                icon: 'error',
                confirmButtonText: 'OK',
            }).then(() => {
                localStorage.clear();
                window.location.href = '/login';
            });
            return;
        }

        // Validation
        if (!formData.title.trim()) {
            Swal.fire({
                text: 'Title is required',
                icon: 'error',
                timer: 1500,
                showConfirmButton: false,
            });
            return;
        }

        if (!formData.incident_type_id || !incidentTypes.some(type => 
            String(type.incident_type_id) === String(formData.incident_type_id))) {
            Swal.fire({
                text: 'Please select a valid incident type',
                icon: 'error',
                timer: 1500,
                showConfirmButton: false,
            });
            return;
        }

        if (!formData.severity || !severities.some(s => s.type === formData.severity)) {
            Swal.fire({
                text: 'Please select a valid severity',
                icon: 'error',
                timer: 1500,
                showConfirmButton: false,
            });
            return;
        }

        try {
            // Prepare incident data based on backend expectations
            const incidentData = {
                title: formData.title,
                description: formData.description,
                incident_type_id: parseInt(formData.incident_type_id),
                severity: formData.severity,
                // Include user ID if backend expects it
                ...(userId && { reported_by: userId }),
                // Include current user data if available
                ...(userData && { user_data: userData }),
                status: 'open',
                created_at: new Date().toISOString(),
            };

            console.log('📤 Sending incident data:', incidentData);

            const response = await createIncident(incidentData);
            console.log('✅ Incident creation response:', response);

            if (response && (response.success || response.status === 201 || response.status === 200)) {
                Swal.fire({
                    title: 'Success!',
                    text: 'Incident created successfully!',
                    icon: 'success',
                    timer: 2000,
                    showConfirmButton: false,
                });
                
                // Reset form
                setFormData({
                    title: '',
                    description: '',
                    incident_type_id: incidentTypes.length > 0 ? incidentTypes[0].incident_type_id.toString() : '',
                    severity: severities.length > 0 ? severities[0].type : 'medium',
                });
            } else {
                const errorMsg = response?.body?.message || response?.message || 'Failed to create incident';
                throw new Error(errorMsg);
            }
        } catch (err) {
            console.error('❌ Incident creation error:', err);
            
            let errorMessage = err.message || 'Failed to create incident';
            
            // Handle specific error cases
            if (errorMessage.includes('token') || errorMessage.includes('auth') || errorMessage.includes('401')) {
                errorMessage = 'Your session has expired. Please log in again.';
                localStorage.clear();
                setTimeout(() => {
                    window.location.href = '/login';
                }, 2000);
            }
            
            Swal.fire({
                title: 'Error',
                text: errorMessage,
                icon: 'error',
                confirmButtonText: 'OK',
            });
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br mb-10 from-orange-50 via-orange-50 to-yellow-50">
            <style>
                {`
                    .action-button {
                        transition: all 0.2s ease;
                    }
                    .action-button:hover {
                        transform: translateY(-1px);
                        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
                    }
                    .form-input:focus, .form-select:focus {
                        box-shadow: 0 0 0 3px rgba(249, 115, 22, 0.1);
                    }
                `}
            </style>

            <main className={`transition-all duration-300 pt-20 px-4 sm:px-6 lg:px-8 ${sidebarCollapsed ? 'lg:ml-20' : 'lg:ml-64'} lg:pl-0`}>
                <div className="flex justify-center lg:justify-start">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                        className="bg-white rounded-2xl shadow-xl p-4 sm:p-6 lg:p-8 max-w-sm sm:max-w-md md:max-w-lg lg:max-w-2xl w-full mx-auto lg:mx-0"
                    >
                        <div className="mb-6 sm:mb-8">
                            <div className="flex items-center justify-center sm:justify-start mb-4">
                                <div className="p-2 sm:p-3 bg-orange-100 rounded-full mr-2 sm:mr-3 flex-shrink-0">
                                    <svg
                                        className="w-5 h-5 sm:w-6 sm:h-6 text-orange-600"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                        xmlns="http://www.w3.org/2000/svg"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth="2"
                                            d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z"
                                        />
                                    </svg>
                                </div>
                                <h1 className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-bold text-gray-900">
                                    Create Incident
                                </h1>
                            </div>
                        </div>

                        {!userId && !loading && (
                            <motion.div
                                initial={{ opacity: 0, y: -20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.3 }}
                                className="mb-6 sm:mb-8 bg-yellow-50 border border-yellow-200 rounded-xl p-4"
                            >
                                <div className="flex items-start">
                                    <div className="flex-shrink-0 pt-0.5">
                                        <svg className="h-5 w-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                                            <path
                                                fillRule="evenodd"
                                                d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                                                clipRule="evenodd"
                                            />
                                        </svg>
                                    </div>
                                    <div className="ml-3 flex-1">
                                        <p className="text-sm text-yellow-800 mb-2">
                                            Please log in to create incidents.
                                        </p>
                                        <button 
                                            onClick={() => window.location.href = '/login'}
                                            className="text-orange-600 hover:text-orange-800 text-sm underline focus:outline-none focus:ring-2 focus:ring-orange-500 rounded"
                                        >
                                            Click here to login
                                        </button>
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {loading && (
                            <div className="flex justify-center items-center py-8 sm:py-12">
                                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-orange-500"></div>
                                <span className="ml-3 text-gray-600 font-medium">Loading form data...</span>
                            </div>
                        )}

                        {error && !loading && (
                            <motion.div
                                initial={{ opacity: 0, y: -20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.3 }}
                                className="mb-6 sm:mb-8 bg-red-50 border border-red-200 rounded-xl p-4"
                            >
                                <div className="flex items-center">
                                    <svg className="h-5 w-5 text-red-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                        <path
                                            fillRule="evenodd"
                                            d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 0 101.414 1.414L10 11.414l1.293 1.293a1 0 001.414-1.414L11.414 10l1.293-1.293a1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                                            clipRule="evenodd"
                                        />
                                    </svg>
                                    <p className="ml-3 text-sm text-red-800 font-medium">{error}</p>
                                </div>
                            </motion.div>
                        )}

                        {!loading && userId && !error && (
                            <form onSubmit={handleCreateIncident} className="space-y-4 sm:space-y-6">
                                <div>
                                    <label htmlFor="title" className="block text-sm font-semibold text-gray-700 mb-2">
                                        Title <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        id="title"
                                        name="title"
                                        value={formData.title}
                                        onChange={handleFormChange}
                                        className="form-input block w-full border border-gray-300 rounded-xl shadow-sm py-2.5 px-3 sm:py-3 focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm placeholder-gray-500"
                                        placeholder="Enter a concise incident title"
                                        required
                                    />
                                </div>

                                <div>
                                    <label htmlFor="description" className="block text-sm font-semibold text-gray-700 mb-2">
                                        Description
                                    </label>
                                    <textarea
                                        id="description"
                                        name="description"
                                        value={formData.description}
                                        onChange={handleFormChange}
                                        rows="3 sm:rows-4"
                                        className="form-input resize-y block w-full border border-gray-300 rounded-xl shadow-sm py-2.5 px-3 sm:py-3 focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm placeholder-gray-500"
                                        placeholder="Provide details about the incident..."
                                    />
                                </div>

                                <div>
                                    <label htmlFor="incident_type_id" className="block text-sm font-semibold text-gray-700 mb-2">
                                        Incident Type <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        id="incident_type_id"
                                        name="incident_type_id"
                                        value={formData.incident_type_id}
                                        onChange={handleFormChange}
                                        className="form-select block w-full border border-gray-300 rounded-xl shadow-sm py-2.5 px-3 sm:py-3 focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm bg-white"
                                        required
                                        disabled={incidentTypes.length === 0}
                                    >
                                        <option value="">Select an incident type</option>
                                        {incidentTypes.map(type => (
                                            <option key={type.incident_type_id} value={type.incident_type_id}>
                                                {type.name}
                                            </option>
                                        ))}
                                    </select>
                                    {incidentTypes.length === 0 && (
                                        <p className="text-xs text-red-500 mt-1 font-medium">No incident types available</p>
                                    )}
                                </div>

                                <div>
                                    <label htmlFor="severity" className="block text-sm font-semibold text-gray-700 mb-2">
                                        Severity <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        id="severity"
                                        name="severity"
                                        value={formData.severity}
                                        onChange={handleFormChange}
                                        className="form-select block w-full border border-gray-300 rounded-xl shadow-sm py-2.5 px-3 sm:py-3 focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm bg-white"
                                        required
                                        disabled={severities.length === 0}
                                    >
                                        <option value="">Select severity level</option>
                                        {severities.map(severity => (
                                            <option key={severity.id || severity.type} value={severity.type}>
                                                {severity.type.charAt(0).toUpperCase() + severity.type.slice(1)}
                                            </option>
                                        ))}
                                    </select>
                                    {severities.length === 0 && (
                                        <p className="text-xs text-red-500 mt-1 font-medium">No severities available</p>
                                    )}
                                </div>

                                <div className="flex flex-col sm:flex-row justify-end gap-3 pt-2 sm:pt-4">
                                    <button
                                        type="button"
                                        onClick={() => setFormData({
                                            title: '',
                                            description: '',
                                            incident_type_id: incidentTypes.length > 0 ? incidentTypes[0].incident_type_id.toString() : '',
                                            severity: severities.length > 0 ? severities[0].type : 'medium',
                                        })}
                                        className="action-button bg-gray-200 text-gray-700 px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl hover:bg-gray-300 font-medium text-sm w-full sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed"
                                        disabled={loading}
                                    >
                                        Clear Form
                                    </button>
                                    <button
                                        type="submit"
                                        className="action-button bg-orange-600 text-white px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl hover:bg-orange-700 font-medium text-sm w-full sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-orange-500"
                                        disabled={loading || incidentTypes.length === 0}
                                    >
                                        {loading ? (
                                            <span className="flex items-center justify-center">
                                                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                                </svg>
                                                Submitting...
                                            </span>
                                        ) : (
                                            'Create Incident'
                                        )}
                                    </button>
                                </div>
                            </form>
                        )}
                    </motion.div>
                </div>
            </main>
        </div>
    );
}