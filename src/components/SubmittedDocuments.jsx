import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  FileText, Download, Building, Calendar, User, 
  Mail, Phone, MapPin, File, CheckCircle, XCircle, 
  AlertCircle, ChevronRight, ChevronDown, RefreshCw,
  IndianRupeeIcon, Users, CreditCard, Shield, Clock,
  ArrowDownToLine
} from 'lucide-react';
import { getMyCoworkApplications } from '../api';
import { message } from 'antd';

// CSV Export Function
const exportApplicationsToCSV = (applications) => {
  if (!applications || applications.length === 0) {
    message.warning('No applications to export!');
    return;
  }

  // Define CSV headers
  const headers = [
    'Application ID',
    'Provider Company',
    'Provider CIN',
    'Client Entity',
    'Client PAN',
    'Total Seats',
    'Monthly Fee',
    'Security Deposit',
    'Advance Amount',
    'Car Parking Fee',
    'Agreement Date',
    'Commencement Date',
    'End Date',
    'Status',
    'Documents Submitted',
    'Total Documents'
  ];

  // Create CSV content
  const csvContent = [
    headers.join(','),
    ...applications.map(app => {
      const documentStatus = app.document_status || {};
      const totalDocs = Object.keys(documentStatus).length;
      const submittedDocs = Object.values(documentStatus).filter(status => 
        status?.toLowerCase() === 'submitted' || status?.toLowerCase() === 'approved'
      ).length;

      return [
        `"${app.id || ''}"`,
        `"${app.provider_company_name || ''}"`,
        `"${app.provider_cin || ''}"`,
        `"${app.client_entity_name || ''}"`,
        `"${app.client_pan || ''}"`,
        `"${app.total_seats || 0}"`,
        `"${app.total_monthly_fee || 0}"`,
        `"${app.security_deposit || 0}"`,
        `"${app.advance_amount || 0}"`,
        `"${app.car_parking_fee || 0}"`,
        `"${app.agreement_date || ''}"`,
        `"${app.commencement_date || ''}"`,
        `"${app.end_date || ''}"`,
        `"${app.status || ''}"`,
        `"${submittedDocs}"`,
        `"${totalDocs}"`
      ].join(',');
    })
  ].join('\n');

  // Create blob and download
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `applications_${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  
  message.success(`Exported ${applications.length} applications to CSV`);
};

const SubmittedDocuments = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [applications, setApplications] = useState([]);
  const [expandedApplication, setExpandedApplication] = useState(null);
  const [error, setError] = useState('');

  // Fetch applications data
  const fetchApplications = async ({ isRefresh = false } = {}) => {
    try {
      setError('');
      if (isRefresh) setRefreshing(true);
      if (!isRefresh) setLoading(true);

      const response = await getMyCoworkApplications();
      console.log('Applications response:', response);
      
      const apps = response?.body?.data || response?.data || [];
      setApplications(Array.isArray(apps) ? apps : []);
      
    } catch (err) {
      console.error('Failed to fetch applications:', err);
      setError(err?.message || 'Failed to load submitted documents');
      message.error('Failed to load documents');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  // Format currency
  const formatCurrency = (amount) => {
    if (!amount) return '₹ 0';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  // Get status color
  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'submitted':
      case 'approved':
      case 'completed':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'pending':
      case 'in-progress':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'rejected':
      case 'cancelled':
      case 'not submitted':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  // Get status icon
  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case 'submitted':
      case 'approved':
      case 'completed':
        return <CheckCircle size={14} />;
      case 'pending':
      case 'in-progress':
        return <Clock size={14} />;
      case 'rejected':
      case 'cancelled':
      case 'not submitted':
        return <XCircle size={14} />;
      default:
        return <AlertCircle size={14} />;
    }
  };

  // Handle document download
  const handleDownload = (fileName, fileUrl) => {
    if (!fileUrl) {
      message.warning('Document not available for download');
      return;
    }
    
    // Create a temporary link element
    const link = document.createElement('a');
    link.href = fileUrl;
    link.download = fileName || 'document';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    message.success('Download started');
  };

  // Toggle application details
  const toggleApplicationDetails = (id) => {
    setExpandedApplication(expandedApplication === id ? null : id);
  };

  // Calculate overall document status
  const calculateOverallStatus = (application) => {
    const statuses = Object.values(application.document_status || {});
    const total = statuses.length;
    const submitted = statuses.filter(status => 
      status?.toLowerCase() === 'submitted' || 
      status?.toLowerCase() === 'approved'
    ).length;
    
    return {
      total,
      submitted,
      percentage: total > 0 ? Math.round((submitted / total) * 100) : 0
    };
  };

  // Handle CSV Export
  const handleExportCSV = () => {
    exportApplicationsToCSV(applications);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-orange-50/20">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-sm border-b border-orange-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-gradient-to-r from-orange-500 to-orange-600 shadow-sm">
                <FileText className="text-white w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg md:text-xl font-semibold text-gray-900">Submitted Documents</h1>
                <p className="text-sm text-gray-500">
                  {loading ? 'Loading...' : `View and manage your coworking applications`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Export CSV Button */}
              <button
                onClick={handleExportCSV}
                disabled={applications.length === 0 || loading}
                className="inline-flex items-center gap-2 px-4 py-2 bg-white text-orange-600 border border-orange-200 rounded-lg hover:bg-orange-50 transition font-medium text-sm"
              >
                <ArrowDownToLine size={16} />
                Export CSV
              </button>

              {/* Refresh Button */}
              <button
                onClick={() => fetchApplications({ isRefresh: true })}
                className="p-2 rounded-md bg-orange-50 text-orange-600 hover:bg-orange-100 transition"
                disabled={refreshing || loading}
                aria-label="Refresh documents"
              >
                <RefreshCw size={18} className={refreshing ? 'animate-spin' : ''} />
              </button>

              {/* Back to Dashboard */}
              <Link
                to="/dashboard"
                className="px-4 py-2 bg-gradient-to-r from-orange-600 to-orange-700 text-white rounded-lg hover:from-orange-700 hover:to-orange-800 transition font-medium text-sm"
              >
                Back to Dashboard
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
            <div className="flex items-center gap-2">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Stats Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-xl border border-orange-100 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Applications</p>
                <p className="text-2xl font-bold text-gray-900">{applications.length}</p>
              </div>
              <div className="p-2 rounded-lg bg-orange-50">
                <FileText className="text-orange-600 w-6 h-6" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-orange-100 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Active Applications</p>
                <p className="text-2xl font-bold text-gray-900">
                  {applications.filter(app => app.status === 'active').length}
                </p>
              </div>
              <div className="p-2 rounded-lg bg-green-50">
                <CheckCircle className="text-green-600 w-6 h-6" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-orange-100 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Seats</p>
                <p className="text-2xl font-bold text-gray-900">
                  {applications.reduce((sum, app) => sum + (app.total_seats || 0), 0)}
                </p>
              </div>
              <div className="p-2 rounded-lg bg-purple-50">
                <Users className="text-purple-600 w-6 h-6" />
              </div>
            </div>
          </div>
        </div>

        {/* Applications List */}
        <div className="space-y-4">
          {loading ? (
            // Loading skeleton
            Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="bg-white rounded-xl border border-orange-100 p-6 shadow-sm">
                <div className="animate-pulse space-y-4">
                  <div className="h-6 w-3/4 bg-gray-200 rounded"></div>
                  <div className="h-4 w-1/2 bg-gray-200 rounded"></div>
                  <div className="h-20 bg-gray-200 rounded"></div>
                </div>
              </div>
            ))
          ) : applications.length === 0 ? (
            // Empty state
            <div className="bg-white rounded-xl border border-orange-100 p-8 shadow-sm text-center">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <FileText className="text-gray-400 w-8 h-8" />
              </div>
              <h3 className="text-lg font-semibold text-gray-800 mb-2">No Applications Found</h3>
              <p className="text-gray-600 mb-4">You haven't submitted any coworking applications yet.</p>
              <Link
                to="/agreement-form"
                className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-orange-600 to-orange-700 text-white rounded-lg hover:from-orange-700 hover:to-orange-800 transition font-medium"
              >
                <FileText size={16} />
                Create New Application
              </Link>
            </div>
          ) : (
            // Applications list
            applications.map((application) => {
              const overallStatus = calculateOverallStatus(application);
              const isExpanded = expandedApplication === application.id;
              
              return (
                <div key={application.id} className="bg-white rounded-xl border border-orange-100 shadow-sm overflow-hidden">
                  {/* Application Header */}
                  <div 
                    className="p-4 md:p-6 cursor-pointer hover:bg-gray-50 transition"
                    onClick={() => toggleApplicationDetails(application.id)}
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <div className="p-2 rounded-lg bg-orange-50">
                            <Building className="text-orange-600 w-5 h-5" />
                          </div>
                          <div>
                            <h3 className="text-lg font-semibold text-gray-900">
                              {application.provider_company_name || 'Unnamed Application'}
                            </h3>
                            <div className="flex flex-wrap items-center gap-2 mt-1">
                              <span className="text-sm text-gray-600">
                                Application ID: #{application.id}
                              </span>
                              <span className="text-gray-400">•</span>
                              <span className="text-sm text-gray-600">
                                Submitted: {formatDate(application.created_at)}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Quick Stats */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-4 mt-4">
                          <div className="flex items-center gap-2">
                            <Users size={16} className="text-gray-400" />
                            <span className="text-sm text-gray-700">
                              <span className="font-medium">{application.total_seats || 0}</span> Seats
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <IndianRupeeIcon size={16} className="text-gray-400" />
                            <span className="text-sm text-gray-700">
                              <span className="font-medium">{formatCurrency(application.total_monthly_fee)}</span>/month
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Calendar size={16} className="text-gray-400" />
                            <span className="text-sm text-gray-700">
                              {formatDate(application.commencement_date)} to {formatDate(application.end_date)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Shield size={16} className="text-gray-400" />
                            <span className="text-sm text-gray-700">
                              Security: {formatCurrency(application.security_deposit)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-2">
                        {/* Document Status Progress */}
                        <div className="text-right">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm text-gray-600">Documents</span>
                            <span className="text-sm font-medium text-gray-900">
                              {overallStatus.submitted}/{overallStatus.total}
                            </span>
                          </div>
                          <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-gradient-to-r from-orange-400 to-orange-500 rounded-full"
                              style={{ width: `${overallStatus.percentage}%` }}
                            />
                          </div>
                        </div>

                        {/* Expand/Collapse Button */}
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-orange-600 font-medium">
                            {isExpanded ? 'Show Less' : 'View Details'}
                          </span>
                          <ChevronRight 
                            size={18} 
                            className={`text-orange-600 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Expanded Details */}
                  {isExpanded && (
                    <div className="border-t border-orange-100">
                      <div className="p-4 md:p-6">
                        {/* Two Column Layout for Details */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                          {/* Left Column - Provider Details */}
                          <div className="space-y-4">
                            <h4 className="font-semibold text-gray-800 flex items-center gap-2">
                              <Building size={18} className="text-orange-600" />
                              Provider Details
                            </h4>
                            <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                              <div className="flex justify-between">
                                <span className="text-sm text-gray-600">Company Name</span>
                                <span className="text-sm font-medium text-gray-900">{application.provider_company_name}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-sm text-gray-600">CIN</span>
                                <span className="text-sm font-medium text-gray-900">{application.provider_cin}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-sm text-gray-600">Address</span>
                                <span className="text-sm font-medium text-gray-900 text-right">{application.provider_address}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-sm text-gray-600">Email</span>
                                <span className="text-sm font-medium text-gray-900">{application.provider_email}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-sm text-gray-600">Contact</span>
                                <span className="text-sm font-medium text-gray-900">{application.provider_contact}</span>
                              </div>
                            </div>
                          </div>

                          {/* Right Column - Client Details */}
                          <div className="space-y-4">
                            <h4 className="font-semibold text-gray-800 flex items-center gap-2">
                              <User size={18} className="text-orange-600" />
                              Your Details
                            </h4>
                            <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                              <div className="flex justify-between">
                                <span className="text-sm text-gray-600">Entity Name</span>
                                <span className="text-sm font-medium text-gray-900">{application.client_entity_name}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-sm text-gray-600">PAN</span>
                                <span className="text-sm font-medium text-gray-900">{application.client_pan}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-sm text-gray-600">GSTIN</span>
                                <span className="text-sm font-medium text-gray-900">{application.client_gstin}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-sm text-gray-600">Contact</span>
                                <span className="text-sm font-medium text-gray-900">{application.client_contact}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-sm text-gray-600">Signatory</span>
                                <span className="text-sm font-medium text-gray-900">{application.client_signatory}</span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Financial Details */}
                        <div className="mb-6">
                          <h4 className="font-semibold text-gray-800 flex items-center gap-2 mb-4">
                            <CreditCard size={18} className="text-orange-600" />
                            Financial Details
                          </h4>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            <div className="bg-orange-50 border border-orange-100 rounded-lg p-3">
                              <p className="text-xs text-orange-600 font-medium mb-1">Monthly Fee</p>
                              <p className="text-lg font-bold text-orange-800">{formatCurrency(application.total_monthly_fee)}</p>
                            </div>
                            <div className="bg-green-50 border border-green-100 rounded-lg p-3">
                              <p className="text-xs text-green-600 font-medium mb-1">Advance Amount</p>
                              <p className="text-lg font-bold text-green-800">{formatCurrency(application.advance_amount)}</p>
                            </div>
                            <div className="bg-yellow-50 border border-yellow-100 rounded-lg p-3">
                              <p className="text-xs text-yellow-600 font-medium mb-1">Security Deposit</p>
                              <p className="text-lg font-bold text-yellow-800">{formatCurrency(application.security_deposit)}</p>
                            </div>
                            <div className="bg-purple-50 border border-purple-100 rounded-lg p-3">
                              <p className="text-xs text-purple-600 font-medium mb-1">Car Parking</p>
                              <p className="text-lg font-bold text-purple-800">{formatCurrency(application.car_parking_fee)}</p>
                            </div>
                          </div>
                        </div>

                        {/* Documents Section */}
                        <div>
                          <h4 className="font-semibold text-gray-800 flex items-center gap-2 mb-4">
                            <FileText size={18} className="text-orange-600" />
                            Required Documents
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {Object.entries(application.document_status || {}).map(([docType, status]) => {
                              const fileKey = docType;
                              const fileName = docType.split('_').map(word => 
                                word.charAt(0).toUpperCase() + word.slice(1)
                              ).join(' ');
                              const fileUrl = application.documents?.[fileKey];
                              const hasFile = !!fileUrl;
                              
                              return (
                                <div 
                                  key={docType} 
                                  className="bg-gray-50 border border-gray-200 rounded-lg p-4 hover:shadow-sm transition"
                                >
                                  <div className="flex items-start justify-between mb-3">
                                    <div className="flex items-center gap-2">
                                      <div className={`p-2 rounded-lg ${getStatusColor(status).replace('border-', 'bg-').split(' ')[0]}`}>
                                        <File className={`${status?.toLowerCase() === 'submitted' || status?.toLowerCase() === 'approved' ? 'text-green-600' : 'text-gray-600'} w-4 h-4`} />
                                      </div>
                                      <div>
                                        <h5 className="font-medium text-gray-900 text-sm">{fileName}</h5>
                                        <div className="flex items-center gap-1 mt-0.5">
                                          <div className={`text-xs px-2 py-0.5 rounded-full ${getStatusColor(status)}`}>
                                            {status}
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                  
                                  <button
                                    onClick={() => handleDownload(fileName, fileUrl)}
                                    disabled={!hasFile}
                                    className={`w-full flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition ${
                                      hasFile 
                                        ? 'bg-orange-50 text-orange-700 hover:bg-orange-100' 
                                        : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                    }`}
                                  >
                                    <Download size={14} />
                                    {hasFile ? 'Download Document' : 'No Document'}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Agreement Timeline */}
                        <div className="mt-6 pt-6 border-t border-gray-200">
                          <h4 className="font-semibold text-gray-800 flex items-center gap-2 mb-4">
                            <Calendar size={18} className="text-orange-600" />
                            Agreement Timeline
                          </h4>
                          <div className="flex flex-col md:flex-row md:items-center justify-between bg-gray-50 rounded-lg p-4">
                            <div className="text-center md:text-left mb-3 md:mb-0">
                              <p className="text-xs text-gray-600 mb-1">Agreement Date</p>
                              <p className="font-medium text-gray-900">{formatDate(application.agreement_date)}</p>
                            </div>
                            <div className="hidden md:block text-gray-300">
                              <ChevronRight />
                            </div>
                            <div className="text-center md:text-left mb-3 md:mb-0">
                              <p className="text-xs text-gray-600 mb-1">Commencement Date</p>
                              <p className="font-medium text-gray-900">{formatDate(application.commencement_date)}</p>
                            </div>
                            <div className="hidden md:block text-gray-300">
                              <ChevronRight />
                            </div>
                            <div className="text-center md:text-left">
                              <p className="text-xs text-gray-600 mb-1">End Date</p>
                              <p className="font-medium text-gray-900">{formatDate(application.end_date)}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer Info */}
        <div className="mt-8 pt-6 border-t border-orange-100">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-sm text-gray-600">
              <p className="flex items-center gap-2">
                <Shield size={16} className="text-green-500" />
                <span>Your documents are securely stored</span>
              </p>
            </div>
            <div className="text-sm text-gray-600">
              <p className="flex items-center gap-2">
                <Clock size={16} className="text-orange-500" />
                <span>Last updated: {applications.length > 0 ? formatDate(applications[0].updated_at) : 'N/A'}</span>
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default SubmittedDocuments;