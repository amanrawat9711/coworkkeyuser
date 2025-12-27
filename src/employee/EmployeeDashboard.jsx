import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { getMyLeads } from '../api';
import { message, Spin, Empty } from 'antd';

const LeadsDashboard = () => {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isMobile, setIsMobile] = useState(false);

  // Check screen size
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const fetchLeads = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await getMyLeads();
      
      // Check if response is undefined or has unexpected structure
      if (!response) {
        throw new Error('No response from server');
      }
      
      // Check if response has the expected structure
      if (response.success === true && Array.isArray(response.data)) {
        setLeads(response.data);
        message.success('Leads loaded successfully');
      } else if (response.success === false) {
        throw new Error(response.message || 'API returned success: false');
      } else if (response.body && Array.isArray(response.body.data)) {
        // Handle if response is wrapped in body property
        if (response.body.success === true) {
          setLeads(response.body.data);
          message.success('Leads loaded successfully');
        } else {
          throw new Error(response.body.message || 'API error');
        }
      } else if (Array.isArray(response)) {
        // Handle if response is directly an array
        setLeads(response);
        message.success('Leads loaded successfully');
      } else {
        throw new Error('Unexpected response format from server');
      }
    } catch (err) {
      let errorMessage = 'Failed to load leads. Please try again.';
      
      if (err.message.includes('timeout')) {
        errorMessage = 'Request timeout. Please check your internet connection.';
      } else if (err.message.includes('Network')) {
        errorMessage = 'Network error. Please check your internet connection.';
      } else if (err.message.includes('401') || err.message.includes('token')) {
        errorMessage = 'Authentication failed. Please log in again.';
      } else if (err.message.includes('403')) {
        errorMessage = 'Access denied. You do not have permission to view leads.';
      } else if (err.message.includes('404')) {
        errorMessage = 'Leads endpoint not found. Please check the API URL.';
      } else {
        errorMessage = err.message || 'Failed to load leads. Please try again.';
      }
      
      setError(errorMessage);
      message.error(errorMessage);
      
      // Load mock data for development/testing
      if (process.env.NODE_ENV === 'development') {
        setLeads([
          {
            id: 11,
            customer_id: 5,
            lead_source: "Website",
            lead_status: "Converted",
            assigned_to: 2,
            customer_name: "Info Tech Solutions",
            customer_type: "Individual",
            pan_number: "KLZPS0322Y",
            contact_number: "9876543210",
            address: "123 Tech Street",
            city: "South West Delhi",
            state: "Delhi",
            pincode: "110022",
            country: "India",
            contact_person_name: "John Doe",
            contact_email: "john@example.com",
            contact_phone: "9876543210",
            is_active: 1,
            created_at: "2025-12-08T01:28:09.000000Z",
            updated_at: "2025-12-08T02:03:03.000000Z",
            assignee: { id: 2, name: "Nitin" }
          },
          {
            id: 12,
            customer_id: 6,
            lead_source: "Referral",
            lead_status: "New",
            assigned_to: 3,
            customer_name: "Tech Innovators Pvt Ltd",
            customer_type: "Company",
            pan_number: "ABCPD1234F",
            contact_number: "9876543211",
            address: "456 Innovation Road, Tech Park",
            city: "Bangalore",
            state: "Karnataka",
            pincode: "560001",
            country: "India",
            contact_person_name: "Jane Smith",
            contact_email: "jane@techinnovators.com",
            contact_phone: "9876543211",
            is_active: 1,
            created_at: "2025-12-07T10:15:30.000000Z",
            updated_at: "2025-12-07T10:15:30.000000Z",
            assignee: { id: 3, name: "Rohit Sharma" }
          },
          {
            id: 13,
            customer_id: 7,
            lead_source: "Social Media",
            lead_status: "Contacted",
            assigned_to: 2,
            customer_name: "Startup Hub Inc",
            customer_type: "Startup",
            pan_number: "DEFQ5678G",
            contact_number: "9876543212",
            address: "789 Startup Lane, Innovation District",
            city: "Mumbai",
            state: "Maharashtra",
            pincode: "400001",
            country: "India",
            contact_person_name: "Alex Johnson",
            contact_email: "alex@startuphub.com",
            contact_phone: "9876543212",
            is_active: 1,
            created_at: "2025-12-06T14:20:45.000000Z",
            updated_at: "2025-12-06T14:20:45.000000Z",
            assignee: { id: 2, name: "Nitin" }
          }
        ]);
        message.info('Showing mock data for development');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, []);

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      return isMobile 
        ? date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        : date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          });
    } catch {
      return 'Invalid Date';
    }
  };

  // Status badge color
  const getStatusColor = (status) => {
    if (!status) return 'bg-gray-100 text-gray-800 border-gray-200';
    
    switch (status.toLowerCase()) {
      case 'converted':
        return 'bg-green-50 text-green-700 border-green-200';
      case 'new':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'contacted':
        return 'bg-yellow-50 text-yellow-700 border-yellow-200';
      case 'qualified':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'proposal sent':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      default:
        return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-gray-50">
        <Spin size="large" />
        <p className="mt-4 text-gray-600 text-sm md:text-base">Loading leads...</p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="min-h-screen bg-gray-50 w-full"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 py-4 md:py-6 w-full">
        {/* Header */}
        <div className="mb-6 md:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex-1 min-w-0 text-center sm:text-left">
              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 mb-1">
                My Leads Dashboard
              </h1>
              <p className="text-gray-600 text-sm md:text-base">
                Manage and track all your leads in one place
              </p>
            </div>
          </div>
          
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mt-3 sm:mt-4 p-3 sm:p-4 bg-red-50 border border-red-200 rounded-lg"
            >
              <div className="flex items-start">
                <svg className="w-4 h-4 sm:w-5 sm:h-5 text-red-500 mr-2 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="min-w-0">
                  <p className="text-red-700 font-medium text-sm sm:text-base">Error: {error}</p>
                  <p className="text-red-600 text-xs sm:text-sm mt-0.5 sm:mt-1">
                    Check your network connection and ensure you're logged in.
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </div>

        {/* Stats Summary - 2 per row on mobile */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6 md:mb-8">
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="bg-white p-3 sm:p-4 md:p-6 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center justify-center text-center"
          >
            <div className="text-xs sm:text-sm font-medium mb-1 text-gray-500 truncate w-full">Total Leads</div>
            <div className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900">{leads.length || 0}</div>
          </motion.div>
          
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="bg-white p-3 sm:p-4 md:p-6 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center justify-center text-center"
          >
            <div className="text-xs sm:text-sm font-medium mb-1 text-gray-500 truncate w-full">Converted</div>
            <div className="text-xl sm:text-2xl md:text-3xl font-bold text-green-700">
              {leads.filter(lead => lead.lead_status === 'Converted').length}
            </div>
          </motion.div>
          
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="bg-white p-3 sm:p-4 md:p-6 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center justify-center text-center"
          >
            <div className="text-xs sm:text-sm font-medium mb-1 text-gray-500 truncate w-full">Active</div>
            <div className="text-xl sm:text-2xl md:text-3xl font-bold text-blue-700">
              {leads.filter(lead => lead.is_active === 1).length}
            </div>
          </motion.div>
          
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="bg-white p-3 sm:p-4 md:p-6 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center justify-center text-center"
          >
            <div className="text-xs sm:text-sm font-medium mb-1 text-gray-500 truncate w-full">Latest Lead</div>
            <div className="text-base sm:text-lg md:text-2xl font-semibold text-gray-900 truncate w-full">
              {leads[0]?.customer_name?.split(' ')[0] || 'N/A'}
            </div>
          </motion.div>
        </div>

        {/* Leads Container */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          {/* Table Header */}
          <div className="px-4 sm:px-5 md:px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-orange-50 to-orange-50">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-lg sm:text-xl font-semibold text-gray-900 text-center sm:text-left">All Leads</h2>
              <div className="flex flex-col xs:flex-row items-center justify-center sm:justify-end gap-2">
                <span className="text-sm text-gray-600 text-center">
                  Last updated: {new Date().toLocaleDateString()}
                </span>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={fetchLeads}
                  className="px-3 sm:px-4 py-1.5 text-sm bg-white border border-orange-300 text-orange-700 rounded-lg hover:bg-orange-50 transition-colors flex items-center justify-center"
                >
                  <svg className="w-3 h-3 sm:w-4 sm:h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Refresh
                </motion.button>
              </div>
            </div>
          </div>

          {/* Leads Content */}
          {leads.length === 0 ? (
            <div className="py-12 sm:py-16 px-4">
              <Empty 
                description={
                  <div className="text-center">
                    <p className="text-gray-600 text-sm sm:text-base mb-4">No leads found</p>
                    <button
                      onClick={fetchLeads}
                      className="px-4 sm:px-5 py-2.5 bg-orange-600 text-white text-sm sm:text-base rounded-lg hover:bg-orange-700 transition-colors shadow-sm"
                    >
                      Try Again
                    </button>
                  </div>
                }
              />
            </div>
          ) : (
            <>
              {/* Mobile View - Cards */}
              <div className="block sm:hidden">
                <div className="divide-y divide-gray-200 px-3 py-2">
                  {leads.map((lead) => (
                    <motion.div
                      key={lead.id || Math.random()}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      whileHover={{ backgroundColor: 'rgba(249, 250, 251, 0.8)' }}
                      className="p-3 transition-colors bg-white rounded-lg my-1.5 border border-gray-200"
                    >
                      <div className="flex items-start gap-3 mb-2">
                        <div className="flex-shrink-0 w-10 h-10 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">
                          {lead.customer_name?.charAt(0) || 'L'}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex justify-between items-start">
                            <h3 className="font-semibold text-gray-900 text-sm truncate">
                              {lead.customer_name || 'N/A'}
                            </h3>
                            <span className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(lead.lead_status)} ml-1 flex-shrink-0`}>
                              {lead.lead_status?.charAt(0).toUpperCase() || 'U'}
                            </span>
                          </div>
                          <p className="text-gray-500 text-xs mt-0.5">
                            {lead.customer_type || 'Individual'} • ID: {lead.id || 'N/A'}
                          </p>
                        </div>
                      </div>
                      
                      <div className="space-y-1.5 mb-2">
                        {lead.contact_email && (
                          <div className="flex items-center text-xs text-gray-600">
                            <svg className="w-3.5 h-3.5 text-gray-400 mr-1.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                            </svg>
                            <span className="truncate">{lead.contact_email}</span>
                          </div>
                        )}
                        {lead.contact_phone && (
                          <div className="flex items-center text-xs text-gray-600">
                            <svg className="w-3.5 h-3.5 text-gray-400 mr-1.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                            </svg>
                            <span>{lead.contact_phone}</span>
                          </div>
                        )}
                      </div>
                      
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <div className="flex items-center gap-1.5 flex-1 min-w-0">
                          <span className="truncate">{`Source: ${lead.lead_source || 'N/A'}`}</span>
                          <span>•</span>
                          <span className="truncate">{formatDate(lead.created_at)}</span>
                        </div>
                        {lead.assignee && (
                          <div className="flex-shrink-0 flex items-center text-xs text-gray-500 ml-2">
                            <div className="w-5 h-5 rounded-full bg-gradient-to-br from-orange-400 to-orange-500 flex items-center justify-center text-[10px] text-white mr-1">
                              {lead.assignee.name?.charAt(0) || 'A'}
                            </div>
                            <span className="truncate max-w-[80px]">{lead.assignee.name}</span>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Desktop View - Table */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-5 md:px-6 py-3 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">
                        Lead Details
                      </th>
                      <th className="px-5 md:px-6 py-3 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">
                        Contact Info
                      </th>
                      <th className="px-5 md:px-6 py-3 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">
                        Status & Source
                      </th>
                      <th className="px-5 md:px-6 py-3 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">
                        Created
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {leads.map((lead) => (
                      <motion.tr
                        key={lead.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        whileHover={{ backgroundColor: 'rgba(249, 250, 251, 0.8)' }}
                        className="transition-colors duration-200"
                      >
                        <td className="px-5 md:px-6 py-4">
                          <div className="flex items-center">
                            <div className="flex-shrink-0 w-10 h-10 md:w-12 md:h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center text-white font-bold text-base md:text-lg">
                              {lead.customer_name?.charAt(0) || 'L'}
                            </div>
                            <div className="ml-4 min-w-0">
                              <div className="text-base font-medium text-gray-900 truncate">
                                {lead.customer_name || 'N/A'}
                              </div>
                              <div className="text-sm text-gray-500">
                                {lead.customer_type || 'Individual'} • ID: {lead.id || 'N/A'}
                              </div>
                              {lead.company_details && (
                                <div className="text-xs text-gray-400 mt-1 truncate">
                                  {lead.company_details}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        
                        <td className="px-5 md:px-6 py-4">
                          <div className="space-y-2">
                            <div className="flex items-center text-sm text-gray-900">
                              <svg className="w-4 h-4 mr-2 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                              </svg>
                              <span className="truncate">{lead.contact_email || lead.customer_email || 'No email'}</span>
                            </div>
                            <div className="flex items-center text-sm text-gray-500">
                              <svg className="w-4 h-4 mr-2 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                              </svg>
                              <span>{lead.contact_phone || lead.contact_number || 'No phone'}</span>
                            </div>
                            {lead.contact_person_name && (
                              <div className="flex items-center text-sm text-gray-500">
                                <svg className="w-4 h-4 mr-2 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                </svg>
                                <span>Contact: {lead.contact_person_name}</span>
                              </div>
                            )}
                          </div>
                        </td>
                        
                        <td className="px-5 md:px-6 py-4">
                          <div className="space-y-3">
                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(lead.lead_status)}`}>
                              {lead.lead_status || 'Unknown'}
                            </span>
                            <div className="text-sm text-gray-500">
                              Source: {lead.lead_source || 'N/A'}
                            </div>
                            {lead.assignee && (
                              <div className="flex items-center text-sm text-gray-500">
                                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-orange-400 to-orange-500 flex items-center justify-center text-xs text-white mr-2">
                                  {lead.assignee.name?.charAt(0) || 'A'}
                                </div>
                                Assigned to: {lead.assignee.name}
                              </div>
                            )}
                          </div>
                        </td>
                        
                        <td className="px-5 md:px-6 py-4">
                          <div className="space-y-2">
                            <div className="text-base text-gray-900 font-medium">{formatDate(lead.created_at)}</div>
                            {lead.address && (
                              <div className="text-sm text-gray-400 truncate max-w-[150px]">
                                {lead.address}, {lead.city}
                              </div>
                            )}
                            {lead.pan_number && (
                              <div className="text-xs bg-gray-100 px-2 py-1 rounded inline-block mt-1">
                                PAN: {lead.pan_number}
                              </div>
                            )}
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-sm text-gray-500 text-center sm:text-left">
            Showing {leads.length} lead{leads.length !== 1 ? 's' : ''}
          </div>
          <div className="flex justify-center sm:justify-end">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="px-5 sm:px-6 py-2.5 bg-orange-600 text-white text-sm sm:text-base rounded-lg hover:bg-orange-700 transition-colors shadow-sm flex items-center justify-center"
            >
              <svg className="w-4 h-4 sm:w-5 sm:h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Add New Lead
            </motion.button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default LeadsDashboard;