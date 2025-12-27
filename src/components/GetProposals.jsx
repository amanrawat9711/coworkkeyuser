import React, { useState, useEffect } from 'react';
import { getCustomerProposals } from '../api';
import { 
  Clock,
  ChevronDown,
  DollarSign,
  FileText,
  Filter,
  RefreshCw,
  TrendingUp,
  Download,
  MapPin,
  Calendar,
  Building,
  Layers,
  Percent
} from 'lucide-react';

export default function ProposalsPage() {
  const [proposalsData, setProposalsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [showExportMenu, setShowExportMenu] = useState(false);

  useEffect(() => {
    fetchProposalsData();
  }, []);

  const fetchProposalsData = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getCustomerProposals();
      console.log("Customer proposals API response:", res);

      const payload = res?.body ?? res;

      if (res?.ok === false) {
        setError(`Request failed (HTTP ${res?.status || "?"})`);
        setProposalsData(null);
        return;
      }

      if (payload?.success && payload?.counts && Array.isArray(payload?.data)) {
        setProposalsData(payload);
      } else {
        setError("Failed to fetch proposals data or invalid response");
        console.log("Invalid payload shape:", payload);
        setProposalsData(null);
      }
    } catch (err) {
      setError("Error fetching proposals data: " + (err?.message || "Unknown error"));
      console.error("API Error:", err);
      setProposalsData(null);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadgeClass = (status) => {
    if (!status) return 'bg-orange-50 text-orange-800';
    
    switch (status.toLowerCase()) {
      case 'draft':
        return 'bg-gray-100 text-gray-800';
      case 'sent':
        return 'bg-orange-100 text-orange-800';
      case 'accepted':
        return 'bg-emerald-100 text-emerald-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-orange-50 text-orange-800';
    }
  };

  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case 'draft':
        return <Clock className="h-4 w-4 mr-1" />;
      case 'sent':
        return <Clock className="h-4 w-4 mr-1" />;
      case 'accepted':
        return <Clock className="h-4 w-4 mr-1" />;
      case 'rejected':
        return <Clock className="h-4 w-4 mr-1" />;
      default:
        return <Clock className="h-4 w-4 mr-1" />;
    }
  };

  const formatDate = (dateString) => {
    if (!dateString || dateString === '-' || dateString === null) return '-';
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
      return dateString;
    }
  };

  const exportToCSV = () => {
    if (!proposalsData?.data?.length) return;
    
    const headers = ['ID', 'Space Package', 'Building', 'Floor', 'Space Type', 'Area (sqft)', 'Duration (days)', 'Original Price', 'Negotiated Price', 'Discount', 'Status', 'Sent At', 'Accepted At', 'Rejected At'];
    const csvContent = [
      headers.join(','),
      ...proposalsData.data.map(p => [
        p.id,
        `"${p.space_name}"`,
        `"${p.building?.name || 'N/A'}"`,
        `"${p.floor?.name || 'N/A'}"`,
        `"${p.space_type?.name || 'N/A'}"`,
        p.area_sqft,
        p.duration_days,
        p.original_price,
        p.negotiated_price,
        p.discount_percent,
        p.status,
        `"${formatDate(p.sent_at)}"`,
        `"${formatDate(p.accepted_at)}"`,
        `"${formatDate(p.rejected_at)}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `my-proposals-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    setShowExportMenu(false);
  };

  const filteredProposals = proposalsData?.data?.filter(proposal => {
    if (selectedStatus === 'all') return true;
    return proposal.status?.toLowerCase() === selectedStatus.toLowerCase();
  }) || [];

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto"></div>
          <p className="mt-4 text-orange-700">Loading your proposals...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50 flex items-center justify-center px-4">
        <div className="bg-white p-8 rounded-2xl shadow-lg max-w-md w-full border border-orange-200">
          <div className="text-center">
            <Clock className="h-12 w-12 text-red-500 mx-auto" />
            <h3 className="mt-4 text-lg font-semibold text-gray-900">Error Loading Proposals</h3>
            <p className="mt-2 text-sm text-gray-600">{error}</p>
            <button
              onClick={fetchProposalsData}
              className="mt-6 w-full py-2.5 px-4 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition duration-200"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!proposalsData || !proposalsData.counts) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50 flex items-center justify-center px-4">
        <div className="bg-white p-8 rounded-2xl shadow-lg max-w-md w-full text-center border border-orange-200">
          <FileText className="h-12 w-12 text-orange-400 mx-auto" />
          <h3 className="mt-4 text-lg font-semibold text-gray-900">No Proposals Yet</h3>
          <p className="mt-2 text-sm text-gray-600">You don't have any proposals yet. Proposals sent to you will appear here.</p>
          <button
            onClick={fetchProposalsData}
            className="mt-6 w-full py-2.5 px-4 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition duration-200"
          >
            Refresh
          </button>
        </div>
      </div>
    );
  }

  const { counts, data: proposals = [] } = proposalsData;

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50">
      {/* Header */}
      <div className="bg-white border-b border-orange-200 px-4 py-6 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-orange-900">My Proposals</h1>
              <p className="mt-2 text-orange-700">View all proposals sent to you</p>
            </div>
            <div className="mt-4 sm:mt-0 flex space-x-3">
              <div className="relative">
                <button
                  onClick={() => setShowExportMenu(!showExportMenu)}
                  className="inline-flex items-center px-4 py-2.5 border border-orange-300 rounded-lg text-sm font-medium text-orange-700 bg-white hover:bg-orange-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Export
                  <ChevronDown className="h-4 w-4 ml-2" />
                </button>
                {showExportMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-orange-200 z-10">
                    <button
                      onClick={exportToCSV}
                      className="w-full text-left px-4 py-3 text-sm text-orange-700 hover:bg-orange-50 rounded-lg"
                    >
                      Export as CSV
                    </button>
                  </div>
                )}
              </div>
              <button 
                onClick={fetchProposalsData}
                className="inline-flex items-center px-4 py-2.5 border border-orange-300 text-orange-700 bg-white rounded-lg hover:bg-orange-50 transition duration-200 text-sm font-medium"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total', value: counts.total || 0, color: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' },
            { label: 'Pending', value: counts.sent || 0, color: 'bg-orange-100', text: 'text-orange-800', border: 'border-orange-300' },
            { label: 'Accepted', value: counts.accepted || 0, color: 'bg-emerald-50', text: 'text-emerald-800', border: 'border-emerald-200' },
            { label: 'Rejected', value: counts.rejected || 0, color: 'bg-red-50', text: 'text-red-800', border: 'border-red-200' },
          ].map((stat) => (
            <div key={stat.label} className={`${stat.color} ${stat.border} rounded-xl p-6 border`}>
              <p className="text-sm font-medium text-orange-600">{stat.label}</p>
              <p className={`text-3xl font-bold mt-2 ${stat.text}`}>{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-orange-200 mb-6 p-4">
          <div className="flex flex-col sm:flex-row sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
            <div className="flex-1">
              <div className="flex items-center mb-2">
                <Filter className="h-4 w-4 text-orange-500 mr-2" />
                <label className="block text-sm font-medium text-orange-700">Filter by Status</label>
              </div>
              <div className="flex flex-wrap gap-2">
                {['all', 'sent', 'accepted', 'rejected'].map((status) => (
                  <button
                    key={status}
                    onClick={() => setSelectedStatus(status)}
                    className={`px-4 py-2 text-sm font-medium rounded-lg transition duration-200 ${
                      selectedStatus === status
                        ? 'bg-orange-600 text-white'
                        : 'bg-orange-50 text-orange-700 hover:bg-orange-100'
                    }`}
                  >
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </button>
                ))}
              </div>
            </div>
            <div className="text-sm text-orange-600">
              Showing {filteredProposals.length} of {proposals.length} proposals
            </div>
          </div>
        </div>

        {/* Proposals Cards View */}
        {filteredProposals.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {filteredProposals.map((proposal) => (
              <div key={proposal.id} className="bg-white rounded-xl border border-orange-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-200">
                <div className="p-6">
                  {/* Header */}
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-bold text-orange-900">{proposal.space_name}</h3>
                      <div className="mt-1">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getStatusBadgeClass(proposal.status)}`}>
                          {getStatusIcon(proposal.status)}
                          {proposal.status}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Location Details */}
                  <div className="space-y-3 mb-4">
                    <div className="flex items-center text-sm text-gray-600">
                      <Building className="h-4 w-4 mr-2 text-orange-500" />
                      <span>{proposal.building?.name || 'N/A'}</span>
                    </div>
                    <div className="flex items-center text-sm text-gray-600">
                      <Layers className="h-4 w-4 mr-2 text-orange-500" />
                      <span>Floor: {proposal.floor?.name || 'N/A'}</span>
                    </div>
                    <div className="flex items-center text-sm text-gray-600">
                      <MapPin className="h-4 w-4 mr-2 text-orange-500" />
                      <span>Area: {proposal.area_sqft} sqft</span>
                    </div>
                    <div className="flex items-center text-sm text-gray-600">
                      <Calendar className="h-4 w-4 mr-2 text-orange-500" />
                      <span>Duration: {proposal.duration_days} days</span>
                    </div>
                  </div>

                  {/* Pricing */}
                  <div className="border-t border-orange-100 pt-4 mb-4">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm text-gray-600">Negotiated Price:</span>
                      <span className="text-xl font-bold text-orange-900">${proposal.negotiated_price}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500 line-through">Original: ${proposal.original_price}</span>
                      <div className="flex items-center text-emerald-600">
                        <Percent className="h-3 w-3 mr-1" />
                        <span className="text-sm font-medium">{proposal.discount_percent}% off</span>
                      </div>
                    </div>
                    <div className="mt-2 text-sm text-emerald-600 font-medium">
                      You save ${(parseFloat(proposal.original_price) - parseFloat(proposal.negotiated_price)).toFixed(2)}
                    </div>
                  </div>

                  {/* Security Deposit */}
                  {proposal.security_deposit && (
                    <div className="border-t border-orange-100 pt-4 mb-4">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Security Deposit:</span>
                        <span className="text-sm font-medium text-gray-900">${proposal.security_deposit}</span>
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        Status: {proposal.security_deposit_status}
                      </div>
                    </div>
                  )}

                  {/* Timeline */}
                  <div className="border-t border-orange-100 pt-4 mb-6">
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Sent:</span>
                        <span className="text-gray-900">{formatDate(proposal.sent_at)}</span>
                      </div>
                      {proposal.status === 'Accepted' && proposal.accepted_at && (
                        <div className="flex justify-between text-emerald-600">
                          <span>Accepted:</span>
                          <span>{formatDate(proposal.accepted_at)}</span>
                        </div>
                      )}
                      {proposal.status === 'Rejected' && proposal.rejected_at && (
                        <div className="flex justify-between text-red-600">
                          <span>Rejected:</span>
                          <span>{formatDate(proposal.rejected_at)}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Status Display */}
                  <div className="border-t border-orange-100 pt-4">
                    <div className="text-center">
                      <div className={`inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg ${
                        proposal.status === 'Sent' ? 'text-orange-700 bg-orange-50' :
                        proposal.status === 'Accepted' ? 'text-emerald-700 bg-emerald-50' :
                        proposal.status === 'Rejected' ? 'text-red-700 bg-red-50' :
                        'text-gray-700 bg-gray-50'
                      }`}>
                        <Clock className="h-4 w-4 mr-2" />
                        {proposal.status === 'Sent' ? 'Pending Response' :
                         proposal.status === 'Accepted' ? 'Accepted' :
                         proposal.status === 'Rejected' ? 'Rejected' :
                         proposal.status === 'Draft' ? 'Draft' : proposal.status}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <FileText className="h-12 w-12 text-orange-300 mx-auto" />
            <h3 className="mt-4 text-lg font-semibold text-gray-900">No proposals found</h3>
            <p className="mt-2 text-orange-600">Try changing your filters or check back later for new proposals.</p>
            <button
              onClick={() => setSelectedStatus('all')}
              className="mt-4 inline-flex items-center px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition"
            >
              Clear Filters
            </button>
          </div>
        )}

        {/* Stats Footer */}
        <div className="mt-8 bg-white rounded-xl border border-orange-200 p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div>
              <div className="flex items-center">
                <DollarSign className="h-5 w-5 text-orange-500 mr-2" />
                <h3 className="text-sm font-medium text-orange-600">Total Contract Value</h3>
              </div>
              <p className="text-2xl font-bold text-orange-900 mt-2">
                ${filteredProposals.reduce((sum, p) => sum + parseFloat(p.total_contract_value || 0), 0).toFixed(2)}
              </p>
            </div>
            <div>
              <div className="flex items-center">
                <TrendingUp className="h-5 w-5 text-emerald-500 mr-2" />
                <h3 className="text-sm font-medium text-emerald-600">Total Savings</h3>
              </div>
              <p className="text-2xl font-bold text-emerald-700 mt-2">
                ${filteredProposals.reduce((sum, p) => {
                  const discount = parseFloat(p.original_price || 0) - parseFloat(p.negotiated_price || 0);
                  return sum + discount;
                }, 0).toFixed(2)}
              </p>
            </div>
            <div>
              <div className="flex items-center">
                <Calendar className="h-5 w-5 text-blue-500 mr-2" />
                <h3 className="text-sm font-medium text-blue-600">Total Days</h3>
              </div>
              <p className="text-2xl font-bold text-blue-700 mt-2">
                {filteredProposals.reduce((sum, p) => sum + (parseInt(p.duration_days) || 0), 0)} days
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}