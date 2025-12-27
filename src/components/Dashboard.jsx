import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText, Calendar, AlertTriangle,
  ArrowUpRight, ArrowDownRight, RefreshCw,
  User, Mail, Phone, MapPin, Briefcase,
  Shield, Award, MessageSquare, LogOut, ChevronDown,
  CheckCircle, Calendar1, Clock, AlertCircle, Bell,
  X, Home, Settings, HelpCircle, Users, Eye, ExternalLink,
  Book
} from 'lucide-react';
import {
  getAgreementsByCustomer,
  getMyBookings,
  getUserDetails,
  getIncidentsByUserId,
  getCustomerProposals
} from '../api';

const UserDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showRenewalPopup, setShowRenewalPopup] = useState(false);
  const [error, setError] = useState('');
  const [isMobile, setIsMobile] = useState(false);

  // State for all dynamic data
  const [agreementsData, setAgreementsData] = useState(null);
  const [bookingsData, setBookingsData] = useState(null);
  const [bookingsList, setBookingsList] = useState([]);
  const [userDetails, setUserDetails] = useState(null);
  const [incidentsData, setIncidentsData] = useState(null);
  const [incidentsList, setIncidentsList] = useState([]);

  // NEW: proposals
  const [proposalsData, setProposalsData] = useState(null);
  const [proposalsList, setProposalsList] = useState([]);

  // Check if mobile on mount and resize
  useEffect(() => {
    const checkIfMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkIfMobile();
    window.addEventListener('resize', checkIfMobile);

    return () => {
      window.removeEventListener('resize', checkIfMobile);
    };
  }, []);

  // Helper function to safely parse JSON
  const safeParse = (v) => {
    try {
      return JSON.parse(v);
    } catch {
      return null;
    }
  };

  // Get user ID from localStorage
  const getUserId = () => {
    const u = safeParse(localStorage.getItem("user"));
    return u?.id || 2; // Default to 2 if not found
  };

  // Get customer ID from localStorage
  const getCustomerId = () => {
    const u = safeParse(localStorage.getItem("user"));
    return u?.id ?? u?.customer_id ?? 2;
  };

  // Format date function
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  // Parse backend date
  const parseBackendDate = (value) => {
    if (!value) return null;
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;

    const s = String(value).trim();
    if (!s) return null;

    // Try ISO format first
    const isoDate = new Date(s);
    if (!Number.isNaN(isoDate.getTime())) return isoDate;

    // Try "16 Dec 2025" format
    const match = s.match(/^(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})$/);
    if (match) {
      const day = parseInt(match[1], 10);
      const monthStr = match[2].toLowerCase().substring(0, 3);
      const year = parseInt(match[3], 10);

      const monthMap = {
        jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
        jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11
      };

      if (monthMap[monthStr] !== undefined) {
        const date = new Date(year, monthMap[monthStr], day);
        return !Number.isNaN(date.getTime()) ? date : null;
      }
    }

    // Try other common formats
    const formats = [
      s, // original
      s.replace(/(\d{2})-(\d{2})-(\d{4})/, '$3-$2-$1'), // DD-MM-YYYY to YYYY-MM-DD
      s.replace(/(\d{2})\/(\d{2})\/(\d{4})/, '$3-$2-$1'), // DD/MM/YYYY to YYYY-MM-DD
    ];

    for (const format of formats) {
      const date = new Date(format);
      if (!Number.isNaN(date.getTime())) {
        return date;
      }
    }

    return null;
  };

  // Calculate days remaining until agreement expiry
  const calculateDaysRemaining = (endDateStr) => {
    const endDate = parseBackendDate(endDateStr);
    if (!endDate) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const end = new Date(endDate);
    end.setHours(0, 0, 0, 0);

    const diffTime = end.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    return diffDays;
  };

  // Calculate agreement statistics
  const calculateAgreementStats = (agreements) => {
    if (!agreements || !Array.isArray(agreements)) {
      return {
        total: 0,
        active: 0,
        expiringSoon: 0,
        urgentExpiring: 0
      };
    }

    const activeAgreements = agreements.filter(a =>
      (a.status || "").toLowerCase().includes("active")
    );

    // CHANGED: From 60 days to 45 days for expiring soon
    const expiringSoon = activeAgreements.filter(a => {
      const daysRemaining = calculateDaysRemaining(a.end_date);
      return daysRemaining !== null && daysRemaining <= 45 && daysRemaining >= 0;
    });

    // CHANGED: From 50 days to 7 days for urgent expiring
    const urgentExpiring = expiringSoon.filter(a => {
      const daysRemaining = calculateDaysRemaining(a.end_date);
      return daysRemaining !== null && daysRemaining <= 7;
    });

    return {
      total: agreements.length,
      active: activeAgreements.length,
      expiringSoon: expiringSoon.length,
      urgentExpiring: urgentExpiring.length
    };
  };

  // Get agreements expiring soon for display
  const getExpiringAgreementsList = (agreements) => {
    if (!agreements || !Array.isArray(agreements)) return [];

    return agreements
      .filter(a => (a.status || "").toLowerCase().includes("active"))
      .map(a => ({
        ...a,
        daysRemaining: calculateDaysRemaining(a.end_date)
      }))
      // CHANGED: From 60 days to 45 days
      .filter(a => a.daysRemaining !== null && a.daysRemaining <= 45 && a.daysRemaining >= 0)
      .sort((a, b) => a.daysRemaining - b.daysRemaining)
      .slice(0, 3); // Show only top 3
  };

  // Get status badge color
  const getStatusColor = (status) => {
    switch ((status || '').toLowerCase()) {
      case 'confirmed':
      case 'active':
      case 'resolved':
      case 'closed':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'pending':
      case 'in-progress':
      case 'open':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'cancelled':
      case 'rejected':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  // Get severity color
  const getSeverityColor = (severity) => {
    switch ((severity || '').toLowerCase()) {
      case 'high':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  // Get agreement urgency color
  const getAgreementUrgencyColor = (days) => {
    // CHANGED: From 50 days to 7 days for urgent (red)
    if (days <= 7) return 'bg-red-100 text-red-800 border-red-200';
    // CHANGED: From 60 days to 45 days for warning (yellow)
    if (days <= 45) return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    // Normal: More than 45 days (blue)
    return 'bg-blue-100 text-blue-800 border-blue-200';
  };

  // Format time remaining
  const formatTimeRemaining = (days) => {
    if (days === 0) return "Expires Today";
    if (days === 1) return "Expires Tomorrow";
    if (days < 7) return `Expires in ${days} days`;
    if (days < 30) return `Expires in ${Math.floor(days / 7)} week${Math.floor(days / 7) !== 1 ? 's' : ''}`;
    if (days < 45) return `Expires in ${Math.floor(days / 30)} month${Math.floor(days / 30) !== 1 ? 's' : ''}`;
    return "Expires in more than 45 days";
  };

  // Format short time remaining
  const formatShortTimeRemaining = (days) => {
    if (days === 0) return "Today";
    if (days === 1) return "Tomorrow";
    if (days < 7) return `${days}d`;
    if (days < 30) return `${Math.floor(days / 7)}w`;
    if (days < 45) return `${Math.floor(days / 30)}m`;
    return `${Math.floor(days / 30)}m`;
  };

  // Fetch all dashboard data
  const fetchDashboardData = async ({ isRefresh = false } = {}) => {
    try {
      setError('');
      if (isRefresh) setRefreshing(true);
      if (!isRefresh) setLoading(true);

      const userId = getUserId();
      const customerId = getCustomerId();

      // Fetch user details first
      const userDetailsResponse = await getUserDetails();
      const userDetails = userDetailsResponse?.body || userDetailsResponse;
      setUserDetails(userDetails);

      // Fetch agreements, bookings, incidents, proposals data in parallel
      const [agreementsResponse, bookingsResponse, incidentsResponse, proposalsResponse] = await Promise.allSettled([
        getAgreementsByCustomer(customerId),
        getMyBookings(),
        getIncidentsByUserId(userId),
        getCustomerProposals()
      ]);

      // Handle agreements data
      if (agreementsResponse.status === 'fulfilled') {
        const agreements = agreementsResponse.value?.body || agreementsResponse.value;
        setAgreementsData(agreements);

        // Check for expiring agreements and show popup if needed
        const agreementsList = agreements?.agreements || [];
        const expiringAgreements = getExpiringAgreementsList(agreementsList);

        if (expiringAgreements.length > 0) {
          const hasSeenPopup = localStorage.getItem('agreementPopupSeen');
          if (!hasSeenPopup && !isRefresh) {
            setTimeout(() => {
              setShowRenewalPopup(true);
            }, 2000);
          }
        }
      } else {
        console.error('Agreements fetch failed:', agreementsResponse.reason);
      }

      // Handle bookings data
      if (bookingsResponse.status === 'fulfilled') {
        const bookings = bookingsResponse.value?.body || bookingsResponse.value;

        // Store the complete response to access counts
        setBookingsData(bookings);

        // Extract bookings array for list display
        let bookingsArray = [];

        if (bookings?.data && Array.isArray(bookings.data)) {
          bookingsArray = bookings.data;
        } else if (Array.isArray(bookings)) {
          bookingsArray = bookings;
        } else if (bookings?.counts) {
          bookingsArray = bookings.data || [];
        }

        setBookingsList(Array.isArray(bookingsArray) ? bookingsArray : []);
      } else {
        console.error('Bookings fetch failed:', bookingsResponse.reason);
      }

      // Handle incidents data
      if (incidentsResponse.status === 'fulfilled') {
        const incidents = incidentsResponse.value?.body || incidentsResponse.value;

        // Store the complete incidents response
        setIncidentsData(incidents);

        // Extract incidents array for list display
        let incidentsArray = [];

        if (incidents?.data?.incidents && Array.isArray(incidents.data.incidents)) {
          incidentsArray = incidents.data.incidents;
        } else if (Array.isArray(incidents)) {
          incidentsArray = incidents;
        }

        setIncidentsList(Array.isArray(incidentsArray) ? incidentsArray : []);
      } else {
        console.error('Incidents fetch failed:', incidentsResponse.reason);
      }

      // Handle proposals data (NEW)
      if (proposalsResponse.status === 'fulfilled') {
        const proposals = proposalsResponse.value?.body || proposalsResponse.value;
        setProposalsData(proposals);

        let proposalsArray = [];
        if (proposals?.data && Array.isArray(proposals.data)) {
          proposalsArray = proposals.data;
        } else if (Array.isArray(proposals)) {
          proposalsArray = proposals;
        } else {
          proposalsArray = [];
        }
        setProposalsList(Array.isArray(proposalsArray) ? proposalsArray : []);
      } else {
        console.error('Proposals fetch failed:', proposalsResponse.reason);
      }

    } catch (e) {
      console.error('Dashboard fetch error:', e);
      setError(e?.message || 'Failed to fetch dashboard data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Calculate dynamic metrics from API data
  const calculateMetrics = () => {
    const agreements = agreementsData?.agreements || [];
    const agreementStats = calculateAgreementStats(agreements);

    // Get bookings count and stats from API response
    const bookingsCount = bookingsData?.counts?.total || 0;
    const confirmedBookings = bookingsData?.counts?.confirmed || 0;
    const pendingBookings = bookingsData?.counts?.pending || 0;

    // Get incidents count and stats
    const incidentsCount = incidentsList.length || 0;
    const openIncidents = incidentsList.filter(incident =>
      (incident.status || '').toLowerCase() === 'open'
    ).length || 0;

    // NEW: proposals counts
    const proposalsCount = proposalsData?.counts?.total || 0;
    const proposalsSent = proposalsData?.counts?.sent || 0;
    const proposalsAccepted = proposalsData?.counts?.accepted || 0;
    const proposalsRejected = proposalsData?.counts?.rejected || 0;

    return {
      agreements: {
        value: agreementStats.total.toString(),
        label: 'Agreements',
        change: agreementStats.active > 0
          ? `${agreementStats.active} active`
          : 'No active',
        trend: agreementStats.active > 0 ? 'up' : 'down',
        icon: <FileText className="text-blue-600" />,
        description: `${agreementStats.expiringSoon} expiring soon`,
        activeCount: agreementStats.active,
        expiringSoon: agreementStats.expiringSoon,
        urgentExpiring: agreementStats.urgentExpiring
      },
      bookings: {
        value: bookingsCount.toString(),
        label: 'Bookings',
        change: confirmedBookings > 0 ? `${confirmedBookings} confirmed` : 'No confirmed',
        trend: confirmedBookings > 0 ? 'up' : 'down',
        icon: <Calendar className="text-green-600" />,
        description: `${pendingBookings} pending`
      },
      incidents: {
        value: incidentsCount.toString(),
        label: 'Incidents',
        change: openIncidents > 0 ? `${openIncidents} open` : 'All resolved',
        trend: openIncidents > 0 ? 'down' : 'up',
        icon: <AlertTriangle className="text-red-600" />,
        description: `${incidentsCount - openIncidents} resolved`
      },
      records: {
        value: proposalsCount.toString(),
        label: 'Proposals',
        change: proposalsAccepted > 0 ? `${proposalsAccepted} accepted` : (proposalsSent > 0 ? `${proposalsSent} sent` : '+0'),
        trend: proposalsCount > 0 ? 'up' : 'down',
        icon: <FileText className="text-purple-600" />,
        description: `${proposalsSent} sent • ${proposalsRejected} rejected`
      },
    };
  };

  // Get user profile data from localStorage and API
  const getUserProfile = () => {
    const user = safeParse(localStorage.getItem('user')) || {};
    const apiUser = userDetails || {};

    return {
      name: apiUser.name || user.name || 'User',
      email: apiUser.email || user.email || '',
      role: apiUser.role || user.role || 'Member',
      memberSince: user.created_at ? new Date(user.created_at).toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric'
      }) : 'Recently',
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${apiUser.name || user.name || 'User'}`,
      membershipLevel: apiUser.membership_level || 'Standard',
      membershipExpiry: apiUser.membership_expiry || '',
      company: apiUser.company || user.company || '',
      phone: apiUser.phone || user.phone || '',
      location: apiUser.location || user.location || '',
      membershipPoints: apiUser.points || 0,
      nextRenewal: apiUser.next_renewal || ''
    };
  };

  const userProfile = getUserProfile();
  const userMetrics = calculateMetrics();
  const expiringAgreements = getExpiringAgreementsList(agreementsData?.agreements || []);
  const agreementStats = calculateAgreementStats(agreementsData?.agreements || []);

  // Get active incidents (open status)
  const getActiveIncidents = () => {
    return incidentsList
      .filter(incident =>
        (incident.status || '').toLowerCase() === 'open'
      )
      .slice(0, 5);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
  };

  const handleCloseRenewalPopup = () => {
    setShowRenewalPopup(false);
    localStorage.setItem('agreementPopupSeen', 'true');
  };

  const handleRenewAgreement = (agreementId) => {
    console.log(`Renew agreement ${agreementId}`);
    alert(`Renewal process for agreement ${agreementId} would start here.`);
    // In a real application, you would navigate to a renewal page or open a modal
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-orange-50/20">
      {/* Renewal Popup Modal */}
      {showRenewalPopup && agreementStats.expiringSoon > 0 && (
        <>
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100]" onClick={handleCloseRenewalPopup} />
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md md:max-w-2xl max-h-[95vh] md:max-h-[90vh] overflow-hidden animate-in slide-in-from-bottom-10 mx-2">
              {/* Header - Mobile Optimized */}
              <div className="sticky top-0 bg-gradient-to-r from-orange-500 to-orange-600 text-white p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 md:gap-3 flex-1 min-w-0">
                    <AlertCircle size={20} className="flex-shrink-0 md:w-6 md:h-6" />
                    <div className="min-w-0">
                      <h3 className="text-base md:text-lg lg:text-xl font-bold truncate">Agreement Renewal Required</h3>
                      <p className="text-orange-100 text-xs md:text-sm truncate">
                        {agreementStats.expiringSoon} agreement{agreementStats.expiringSoon !== 1 ? 's' : ''} expiring within 45 days
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={handleCloseRenewalPopup}
                    className="p-1.5 ml-2 flex-shrink-0 hover:bg-white/20 rounded-lg transition"
                  >
                    <X size={18} className="md:w-5 md:h-5" />
                  </button>
                </div>
              </div>

              {/* Body - Mobile Optimized */}
              <div className="p-4 md:p-6 overflow-y-auto max-h-[calc(95vh-200px)] md:max-h-[60vh]">
                {/* Important Alert */}
                <div className="mb-4 md:mb-6 p-3 bg-blue-50 border border-blue-200 rounded-xl">
                  <div className="flex items-start gap-2 md:gap-3">
                    <AlertCircle className="text-blue-600 flex-shrink-0 mt-0.5" size={18} />
                    <div>
                      <p className="text-xs md:text-sm text-blue-800">
                        <strong className="font-semibold">Important:</strong> Renew your agreements before they expire to avoid service interruption.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Expiring Agreements List - Mobile Optimized */}
                <div className="space-y-3 md:space-y-4">
                  {expiringAgreements.map((agreement) => (
                    <div
                      key={agreement.agreement_id}
                      className="border border-gray-200 rounded-xl p-3 md:p-4 hover:bg-gray-50 transition"
                    >
                      {/* Agreement Header */}
                      <div className="mb-3">
                        <div className="flex flex-col gap-2 mb-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-gray-800 truncate">
                              Agreement #{agreement.agreement_id}
                            </span>
                            <span className={`px-2 py-1 text-xs rounded-full border flex-shrink-0 ${getAgreementUrgencyColor(agreement.daysRemaining)}`}>
                              {agreement.daysRemaining <= 7 ? 'Urgent' : 'Expiring Soon'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full ${agreement.daysRemaining <= 7 ? 'bg-red-500 animate-pulse' : 'bg-yellow-500'}`} />
                            <span className="text-xs md:text-sm text-gray-600">
                              <span className="font-medium">{formatTimeRemaining(agreement.daysRemaining)}</span>
                            </span>
                          </div>
                        </div>

                        {/* Agreement Details Grid */}
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <FileText size={14} className="text-gray-400 flex-shrink-0" />
                            <span className="text-xs text-gray-500">Type:</span>
                            <span className="text-sm font-medium text-gray-800 ml-auto">{agreement.space_type || '—'}</span>
                          </div>

                          <div className="flex items-center gap-2">
                            <Calendar size={14} className="text-gray-400 flex-shrink-0" />
                            <span className="text-xs text-gray-500">End Date:</span>
                            <span className="text-sm font-medium text-gray-800 ml-auto">
                              {agreement.end_date ? formatDate(agreement.end_date) : '—'}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-xs text-gray-500">Centre:</span>
                            <span className="text-sm font-medium text-gray-800 ml-auto truncate">{agreement.business_centre || '—'}</span>
                          </div>

                          {agreement.no_of_seats && (
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-gray-500">Seats:</span>
                              <span className="text-sm font-medium text-gray-800 ml-auto">{agreement.no_of_seats}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Action Section */}
                      <div className="pt-3 border-t border-gray-100">
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full ${agreement.daysRemaining <= 7 ? 'bg-red-500 animate-pulse' : 'bg-yellow-500'}`} />
                            <span className="text-xs md:text-sm text-gray-600">
                              <span className="font-semibold text-gray-800">
                                {agreement.daysRemaining === 0 ? 'Today' :
                                  agreement.daysRemaining === 1 ? '1 day left' :
                                    `${agreement.daysRemaining} days left`}
                              </span>
                            </span>
                          </div>
                          <button
                            onClick={() => handleRenewAgreement(agreement.agreement_id)}
                            className="px-4 py-2.5 bg-orange-600 text-white text-sm font-semibold rounded-lg hover:bg-orange-700 transition active:scale-95 w-full sm:w-auto"
                          >
                            Renew Now
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Summary Stats - Mobile Optimized */}
                <div className="mt-4 md:mt-6 p-3 md:p-4 bg-gray-50 rounded-xl">
                  <h4 className="text-sm font-semibold text-gray-800 mb-3 text-center">Summary</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="text-center p-2 bg-white rounded-lg border border-gray-200">
                      <div className="text-lg md:text-2xl font-bold text-gray-900">{agreementStats.expiringSoon}</div>
                      <div className="text-xs text-gray-600 mt-1">Total Expiring</div>
                      <div className="text-xs text-gray-400">(≤45 days)</div>
                    </div>

                    <div className="text-center p-2 bg-white rounded-lg border border-gray-200">
                      <div className="text-lg md:text-2xl font-bold text-red-600">
                        {agreementStats.urgentExpiring}
                      </div>
                      <div className="text-xs text-gray-600 mt-1">Urgent</div>
                      <div className="text-xs text-gray-400">(≤7 days)</div>
                    </div>

                    <div className="text-center p-2 bg-white rounded-lg border border-gray-200">
                      <div className="text-lg md:text-2xl font-bold text-yellow-600">
                        {agreementStats.expiringSoon - agreementStats.urgentExpiring}
                      </div>
                      <div className="text-xs text-gray-600 mt-1">Upcoming</div>
                      <div className="text-xs text-gray-400">(8-45 days)</div>
                    </div>

                    <div className="text-center p-2 bg-white rounded-lg border border-gray-200">
                      <div className="text-lg md:text-2xl font-bold text-green-600">
                        {agreementStats.active}
                      </div>
                      <div className="text-xs text-gray-600 mt-1">Total Active</div>
                      <div className="text-xs text-gray-400">Agreements</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer - Mobile Optimized */}
              <div className="border-t border-gray-200 p-4 bg-gray-50">
                <div className="space-y-4">
                  <p className="text-xs md:text-sm text-gray-600 text-center">
                    You will receive email reminders as the expiry date approaches.
                  </p>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <button
                      onClick={handleCloseRenewalPopup}
                      className="px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition active:scale-95 font-medium text-sm flex-1"
                    >
                      Remind Me Later
                    </button>
                    <button
                      onClick={() => {
                        window.location.href = '/view-agreement';
                      }}
                      className="px-4 py-3 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition active:scale-95 font-semibold text-sm flex-1"
                    >
                      View All Agreements
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Header - Responsive */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-sm border-b border-orange-100">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2 sm:py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center bg-gradient-to-r from-orange-500 to-orange-600 shadow-sm">
                <User className="text-white w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div>
                <h1 className="text-base sm:text-lg md:text-xl font-semibold text-gray-900">My Dashboard</h1>
                <p className="text-xs sm:text-sm text-gray-500">
                  {loading ? 'Loading...' : `Welcome, ${userProfile.name}!`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              {/* Refresh Button */}
              <button
                onClick={() => fetchDashboardData({ isRefresh: true })}
                className="p-1.5 sm:p-2 rounded-md bg-orange-50 text-orange-600 hover:bg-orange-100 transition"
                disabled={refreshing || loading}
                aria-label="Refresh dashboard"
              >
                <RefreshCw size={16} className={`${refreshing ? 'animate-spin' : ''} sm:w-5 sm:h-5`} />
              </button>

              {/* Profile Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                  className="flex items-center gap-1 sm:gap-2 p-1 sm:p-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 transition"
                  aria-label="User profile"
                >
                  <img
                    src={userProfile.avatar}
                    alt={userProfile.name}
                    className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 border-orange-200"
                  />
                  <ChevronDown size={14} className="text-orange-600 hidden sm:block" />
                </button>

                {showProfileDropdown && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setShowProfileDropdown(false)}
                    />
                    <div className="fixed inset-x-0 top-16 sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:mt-2 z-50 bg-white rounded-xl shadow-lg border border-orange-100 overflow-hidden w-full sm:w-80 max-h-[80vh] overflow-y-auto">
                      {/* Profile Header */}
                      <div className="bg-gradient-to-r from-orange-500 to-orange-600 p-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={userProfile.avatar}
                            alt={userProfile.name}
                            className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border-4 border-white/20"
                          />
                          <div>
                            <h3 className="text-white font-semibold text-base sm:text-lg">{userProfile.name}</h3>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="px-2 py-1 bg-white/20 text-white text-xs rounded-full">
                                {userProfile.membershipLevel}
                              </span>
                              <span className="text-white/80 text-xs">Since {userProfile.memberSince}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Profile Details */}
                      <div className="p-3 sm:p-4">
                        <div className="grid grid-cols-2 gap-2 sm:gap-3 mb-4">
                          <div className="col-span-2 flex items-center gap-2 text-xs sm:text-sm p-2 bg-gray-50 rounded-md">
                            <Mail size={16} className="text-gray-400" />
                            <span className="text-gray-700 truncate">{userProfile.email || 'Not provided'}</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs sm:text-sm p-2 bg-gray-50 rounded-md">
                            <Phone size={16} className="text-gray-400" />
                            <span className="text-gray-700 truncate">{userProfile.phone || 'Not provided'}</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs sm:text-sm p-2 bg-gray-50 rounded-md">
                            <MapPin size={16} className="text-gray-400" />
                            <span className="text-gray-700 truncate">{userProfile.location || 'Not provided'}</span>
                          </div>
                        </div>

                        {/* Dashboard Stats */}
                        <div className="border-t border-orange-100 pt-4 mb-4">
                          <h4 className="text-sm font-semibold text-gray-800 mb-3">My Stats</h4>
                          <div className="space-y-2">
                            <div className="flex justify-between items-center p-2 bg-gray-50 rounded-md">
                              <span className="text-sm text-gray-600">Agreements</span>
                              <span className="text-sm font-medium text-blue-600">{userMetrics.agreements.value}</span>
                            </div>
                            <div className="flex justify-between items-center p-2 bg-gray-50 rounded-md">
                              <span className="text-sm text-gray-600">Bookings</span>
                              <span className="text-sm font-medium text-green-600">{userMetrics.bookings.value}</span>
                            </div>
                            <div className="flex justify-between items-center p-2 bg-gray-50 rounded-md">
                              <span className="text-sm text-gray-600">Incidents</span>
                              <span className="text-sm font-medium text-red-600">{userMetrics.incidents.value}</span>
                            </div>
                            <div className="flex justify-between items-center p-2 bg-gray-50 rounded-md">
                              <span className="text-sm text-gray-600">Proposals</span>
                              <span className="text-sm font-medium text-purple-600">{userMetrics.records.value}</span>
                            </div>
                          </div>
                        </div>

                        {/* Logout Button */}
                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center justify-center gap-2 p-3 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg transition font-medium text-sm sm:text-base"
                        >
                          <LogOut size={16} />
                          Logout
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
        {/* Error Message */}
        {error && (
          <div className="mb-4 sm:mb-6 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}

        {/* Simplified Agreement Renewal Alert Banner with Type and End Date */}
        {!loading && agreementStats.expiringSoon > 0 && (
          <div className="mb-4 sm:mb-6 bg-gradient-to-r from-orange-50 to-orange-100 border border-orange-200 rounded-xl p-3 sm:p-4 animate-in slide-in-from-top">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0">
              <div className="flex items-center gap-3 flex-1">
                <div className="p-1.5 sm:p-2 bg-white border border-orange-200 rounded-lg">
                  <Bell className="text-orange-600 w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-800 text-sm sm:text-base">Agreement Renewal Alert</h4>
                  <p className="text-xs sm:text-sm text-gray-600 mb-2">
                    {agreementStats.expiringSoon} active agreement{agreementStats.expiringSoon !== 1 ? 's' : ''} expiring within 45 days
                    {agreementStats.urgentExpiring > 0 && ` (${agreementStats.urgentExpiring} urgent)`}
                  </p>

                  {/* Simple Type and End Date Display */}
                  <div className="mt-2 space-y-1">
                    {expiringAgreements.slice(0, 2).map((agreement, index) => (
                      <div key={agreement.agreement_id} className="text-xs sm:text-sm">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-gray-700">{agreement.space_type || 'Agreement'}</span>
                          <span className="text-gray-400">•</span>
                          <span className="text-gray-600">
                            Ends: {agreement.end_date ? formatDate(agreement.end_date) : 'N/A'}
                          </span>
                          <span className={`px-1.5 py-0.5 text-xs rounded-full ${getAgreementUrgencyColor(agreement.daysRemaining)}`}>
                            {agreement.daysRemaining <= 7 ? 'Urgent' : 'Soon'}
                          </span>
                        </div>
                      </div>
                    ))}
                    {expiringAgreements.length > 2 && (
                      <div className="text-xs text-gray-500">
                        +{expiringAgreements.length - 2} more agreement{expiringAgreements.length - 2 !== 1 ? 's' : ''}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 self-stretch sm:self-auto mt-2 sm:mt-0">
                <span className={`px-2 sm:px-3 py-1 text-white text-xs sm:text-sm rounded-lg font-medium ${agreementStats.urgentExpiring > 0 ? 'bg-red-600' : 'bg-orange-600'
                  }`}>
                  {agreementStats.urgentExpiring > 0 ? 'URGENT' : 'PENDING'}
                </span>
                <button
                  onClick={() => setShowRenewalPopup(true)}
                  className="text-xs sm:text-sm text-orange-600 hover:text-orange-700 cursor-pointer font-medium px-2 py-1"
                >
                  View Details
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Quick Actions - Mobile Only - Cleaned up version */}
        <div className="lg:hidden mb-4 sm:mb-6">
          <div className="bg-white rounded-xl border border-orange-100 p-3 shadow-sm">
            <h3 className="text-sm sm:text-base font-semibold text-gray-800 mb-3">Quick Actions</h3>
            <div className="grid grid-cols-4 gap-2">
              <Link
                to="/book-room"
                className="group p-2 sm:p-3 bg-gradient-to-r from-purple-50 to-purple-100 border border-purple-200 text-purple-700 rounded-lg hover:shadow-sm transition"
              >
                <div className="flex flex-col items-center">
                  <div className="p-1.5 sm:p-2 bg-white border border-purple-100 rounded-md group-hover:scale-105 transition mb-1 sm:mb-2">
                    <Calendar size={16} className="sm:w-5 sm:h-5" />
                  </div>
                  <span className="font-medium text-xs text-center leading-tight">Book Room</span>
                </div>
              </Link>

              <Link
                to="/create-incident"
                className="group p-2 sm:p-3 bg-gradient-to-r from-red-50 to-red-100 border border-red-200 text-red-700 rounded-lg hover:shadow-sm transition"
              >
                <div className="flex flex-col items-center">
                  <div className="p-1.5 sm:p-2 bg-white border border-red-100 rounded-md group-hover:scale-105 transition mb-1 sm:mb-2">
                    <AlertTriangle size={16} className="sm:w-5 sm:h-5" />
                  </div>
                  <span className="font-medium text-xs text-center leading-tight">Create Incident</span>
                </div>
              </Link>

              <Link
                to="/my-bookings"
                className="group p-2 sm:p-3 bg-gradient-to-r from-blue-50 to-blue-100 border border-blue-200 text-blue-700 rounded-lg hover:shadow-sm transition"
              >
                <div className="flex flex-col items-center">
                  <div className="p-1.5 sm:p-2 bg-white border border-blue-100 rounded-md group-hover:scale-105 transition mb-1 sm:mb-2">
                    <Calendar1 size={16} className="sm:w-5 sm:h-5" />
                  </div>
                  <span className="font-medium text-xs text-center leading-tight">My Bookings</span>
                </div>
              </Link>

              <Link
                to="/view-agreement"
                className="group p-2 sm:p-3 bg-gradient-to-r from-green-50 to-green-100 border border-green-200 text-green-700 rounded-lg hover:shadow-sm transition"
              >
                <div className="flex flex-col items-center">
                  <div className="p-1.5 sm:p-2 bg-white border border-green-100 rounded-md group-hover:scale-105 transition mb-1 sm:mb-2">
                    <FileText size={16} className="sm:w-5 sm-h-5" />
                  </div>
                  <span className="font-medium text-xs text-center leading-tight">View Agreements</span>
                </div>
              </Link>
            </div>
          </div>
        </div>

        {/* Main Dashboard Content - Responsive Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Left Column - Metrics and Status Cards */}
          <div className="lg:col-span-2">
            {/* User Metrics Grid - Responsive */}
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6">
              {loading ? (
                Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="bg-white rounded-xl border border-orange-100 p-3 sm:p-4 shadow-sm">
                    <div className="animate-pulse space-y-2 sm:space-y-3">
                      <div className="h-5 sm:h-6 w-16 sm:w-24 bg-gray-200 rounded"></div>
                      <div className="h-3 sm:h-4 w-12 sm:w-20 bg-gray-200 rounded"></div>
                      <div className="h-2 bg-gray-200 rounded"></div>
                    </div>
                  </div>
                ))
              ) : (
                <>
                  {/* Agreements Card with Navigation */}
                  <Link
                    to="/view-agreement"
                    className="bg-white rounded-xl border border-orange-100 p-3 sm:p-4 shadow-sm hover:shadow-md transition hover:scale-[1.02] cursor-pointer group"
                  >
                    <div className="flex items-center justify-between mb-2 sm:mb-3">
                      <div className="flex items-center gap-2 sm:gap-3">
                        <div className="p-1.5 sm:p-2 rounded-lg bg-orange-50 group-hover:bg-blue-50 transition">
                          <FileText className="text-blue-600 w-4 h-4 sm:w-5 sm:h-5" />
                        </div>
                        <div>
                          <p className="text-xs sm:text-sm font-medium text-gray-600">{userMetrics.agreements.label}</p>
                          <p className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900">{userMetrics.agreements.value}</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-0">
                      <p className="text-xs text-gray-500">{userMetrics.agreements.description}</p>
                      <div className={`flex items-center gap-1 text-xs font-medium ${userMetrics.agreements.trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
                        {userMetrics.agreements.trend === 'up' ?
                          <ArrowUpRight size={12} className="sm:w-3 sm:h-3" /> :
                          <ArrowDownRight size={12} className="sm:w-3 sm:h-3" />}
                        <span>{userMetrics.agreements.change}</span>
                      </div>
                    </div>

                    {agreementStats.expiringSoon > 0 && (
                      <div className="mt-2 sm:mt-3 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-orange-400 to-orange-500 rounded-full"
                          style={{ width: `${Math.min(100, (agreementStats.expiringSoon / Math.max(1, agreementStats.active)) * 100)}%` }}
                        />
                      </div>
                    )}
                  </Link>

                  {/* Bookings Card with Navigation */}
                  <Link
                    to="/my-bookings"
                    className="bg-white rounded-xl border border-orange-100 p-3 sm:p-4 shadow-sm hover:shadow-md transition hover:scale-[1.02] cursor-pointer group"
                  >
                    <div className="flex items-center justify-between mb-2 sm:mb-3">
                      <div className="flex items-center gap-2 sm:gap-3">
                        <div className="p-1.5 sm:p-2 rounded-lg bg-orange-50 group-hover:bg-green-50 transition">
                          <Calendar className="text-green-600 w-4 h-4 sm:w-5 sm:h-5" />
                        </div>
                        <div>
                          <p className="text-xs sm:text-sm font-medium text-gray-600">{userMetrics.bookings.label}</p>
                          <p className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900">{userMetrics.bookings.value}</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-0">
                      <p className="text-xs text-gray-500">{userMetrics.bookings.description}</p>
                      <div className={`flex items-center gap-1 text-xs font-medium ${userMetrics.bookings.trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
                        {userMetrics.bookings.trend === 'up' ?
                          <ArrowUpRight size={12} className="sm:w-3 sm:h-3" /> :
                          <ArrowDownRight size={12} className="sm:w-3 sm:h-3" />}
                        <span>{userMetrics.bookings.change}</span>
                      </div>
                    </div>

                    <div className="mt-2 sm:mt-3 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-orange-400 to-orange-500 rounded-full"
                        style={{ width: `${Math.min(100, (parseInt(userMetrics.bookings.value) / 10) * 100)}%` }}
                      />
                    </div>
                  </Link>

                  {/* Incidents Card with Navigation */}
                  <Link
                    to="/incidents"
                    className="bg-white rounded-xl border border-orange-100 p-3 sm:p-4 shadow-sm hover:shadow-md transition hover:scale-[1.02] cursor-pointer group"
                  >
                    <div className="flex items-center justify-between mb-2 sm:mb-3">
                      <div className="flex items-center gap-2 sm:gap-3">
                        <div className="p-1.5 sm:p-2 rounded-lg bg-orange-50 group-hover:bg-red-50 transition">
                          <AlertTriangle className="text-red-600 w-4 h-4 sm:w-5 sm:h-5" />
                        </div>
                        <div>
                          <p className="text-xs sm:text-sm font-medium text-gray-600">{userMetrics.incidents.label}</p>
                          <p className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900">{userMetrics.incidents.value}</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-0">
                      <p className="text-xs text-gray-500">{userMetrics.incidents.description}</p>
                      <div className={`flex items-center gap-1 text-xs font-medium ${userMetrics.incidents.trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
                        {userMetrics.incidents.trend === 'up' ?
                          <ArrowUpRight size={12} className="sm:w-3 sm:h-3" /> :
                          <ArrowDownRight size={12} className="sm:w-3 sm:h-3" />}
                        <span>{userMetrics.incidents.change}</span>
                      </div>
                    </div>

                    <div className="mt-2 sm:mt-3 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-orange-400 to-orange-500 rounded-full"
                        style={{ width: `${Math.min(100, (parseInt(userMetrics.incidents.value) / 10) * 100)}%` }}
                      />
                    </div>
                  </Link>

                  {/* Proposals Card (same structure as old Records card) */}
                  <div className="bg-white rounded-xl border border-orange-100 p-3 sm:p-4 shadow-sm">
                    <div className="flex items-center justify-between mb-2 sm:mb-3">
                      <div className="flex items-center gap-2 sm:gap-3">
                        <div className="p-1.5 sm:p-2 rounded-lg bg-orange-50">
                          <FileText className="text-purple-600 w-4 h-4 sm:w-5 sm:h-5" />
                        </div>
                        <div>
                          <p className="text-xs sm:text-sm font-medium text-gray-600">{userMetrics.records.label}</p>
                          <p className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900">{userMetrics.records.value}</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-0">
                      <p className="text-xs text-gray-500">{userMetrics.records.description}</p>
                      <div className={`flex items-center gap-1 text-xs font-medium ${userMetrics.records.trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
                        {userMetrics.records.trend === 'up' ?
                          <ArrowUpRight size={12} className="sm:w-3 sm:h-3" /> :
                          <ArrowDownRight size={12} className="sm:w-3 sm:h-3" />}
                        <span>{userMetrics.records.change}</span>
                      </div>
                    </div>

                    <div className="mt-2 sm:mt-3 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-orange-400 to-orange-500 rounded-full"
                        style={{ width: `${Math.min(100, (parseInt(userMetrics.records.value) / 20) * 100)}%` }}
                      />
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Detailed Status Cards - Responsive */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              {/* Agreement Status Card */}
              <div className="bg-white rounded-xl border border-orange-100 p-4 sm:p-5 shadow-sm">
                <div className="flex items-center gap-2 mb-3 sm:mb-4">
                  <div className="p-1.5 sm:p-2 rounded-lg bg-blue-50">
                    <FileText className="text-blue-600 w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <h3 className="text-base sm:text-lg font-semibold text-gray-800">Agreement Status</h3>
                </div>

                <div className="space-y-2 sm:space-y-3 mb-3 sm:mb-4">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 sm:w-3 sm:h-3 rounded-full bg-green-500"></div>
                      <span className="text-xs sm:text-sm text-gray-600">Active</span>
                    </div>
                    <span className="text-base sm:text-lg font-semibold text-green-600">
                      {agreementStats.active || 0}
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 sm:w-3 sm:h-3 rounded-full bg-red-500"></div>
                      <span className="text-xs sm:text-sm text-gray-600">Expiring Soon (≤45 days)</span>
                    </div>
                    <span className="text-base sm:text-lg font-semibold text-red-600">
                      {agreementStats.expiringSoon || 0}
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 sm:w-3 sm:h-3 rounded-full bg-orange-500"></div>
                      <span className="text-xs sm:text-sm text-gray-600">Urgent (≤7 days)</span>
                    </div>
                    <span className="text-base sm:text-lg font-semibold text-orange-600">
                      {agreementStats.urgentExpiring || 0}
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 sm:w-3 sm:h-3 rounded-full bg-gray-500"></div>
                      <span className="text-xs sm:text-sm text-gray-600">Total</span>
                    </div>
                    <span className="text-base sm:text-lg font-semibold text-gray-600">
                      {agreementStats.total || 0}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs sm:text-sm text-gray-600 mb-2">
                    <span>Active Rate</span>
                    <span>
                      {agreementStats.total > 0
                        ? `${Math.round((agreementStats.active / agreementStats.total) * 100)}% active`
                        : 'No agreements'
                      }
                    </span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-green-400 to-green-500 rounded-full"
                      style={{
                        width: `${agreementStats.total > 0
                          ? (agreementStats.active / agreementStats.total) * 100
                          : 0}%`
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Bookings Status Card */}
              <div className="bg-white rounded-xl border border-orange-100 p-4 sm:p-5 shadow-sm">
                <div className="flex items-center gap-2 mb-3 sm:mb-4">
                  <div className="p-1.5 sm:p-2 rounded-lg bg-green-50">
                    <Calendar className="text-green-600 w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <h3 className="text-base sm:text-lg font-semibold text-gray-800">Booking Status</h3>
                </div>

                <div className="space-y-2 sm:space-y-3 mb-3 sm:mb-4">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 sm:w-3 sm:h-3 rounded-full bg-green-500"></div>
                      <span className="text-xs sm:text-sm text-gray-600">Confirmed</span>
                    </div>
                    <span className="text-base sm:text-lg font-semibold text-green-600">
                      {bookingsData?.counts?.confirmed || 0}
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 sm:w-3 sm:h-3 rounded-full bg-yellow-500"></div>
                      <span className="text-xs sm:text-sm text-gray-600">Pending</span>
                    </div>
                    <span className="text-base sm:text-lg font-semibold text-yellow-600">
                      {bookingsData?.counts?.pending || 0}
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 sm:w-3 sm:h-3 rounded-full bg-red-500"></div>
                      <span className="text-xs sm:text-sm text-gray-600">Cancelled</span>
                    </div>
                    <span className="text-base sm:text-lg font-semibold text-red-600">
                      {bookingsData?.counts?.cancelled || 0}
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 sm:w-3 sm:h-3 rounded-full bg-gray-500"></div>
                      <span className="text-xs sm:text-sm text-gray-600">Rejected</span>
                    </div>
                    <span className="text-base sm:text-lg font-semibold text-gray-600">
                      {bookingsData?.counts?.rejected || 0}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs sm:text-sm text-gray-600 mb-2">
                    <span>Total: {bookingsData?.counts?.total || 0}</span>
                    <span>
                      {bookingsData?.counts?.total > 0
                        ? `${Math.round(((bookingsData?.counts?.confirmed || 0) / bookingsData?.counts?.total) * 100)}% confirmed`
                        : 'No bookings'
                      }
                    </span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-green-400 to-green-500 rounded-full"
                      style={{
                        width: `${bookingsData?.counts?.total > 0
                          ? ((bookingsData?.counts?.confirmed || 0) / bookingsData?.counts?.total) * 100
                          : 0}%`
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Actions - Desktop Only (Hidden on mobile) */}
            <div className="hidden lg:block bg-white rounded-xl border border-orange-100 p-5 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Quick Actions</h3>
              <div className="grid grid-cols-4 gap-3">
                <Link to="/book-room" className="group p-4 bg-gradient-to-r from-purple-50 to-purple-100 border border-purple-200 text-purple-700 rounded-xl hover:shadow-md transition">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-white border border-purple-100 rounded-lg group-hover:scale-110 transition">
                        <Calendar size={20} />
                      </div>
                      <span className="font-semibold text-sm">Book a Room</span>
                    </div>
                    <ArrowUpRight size={18} className="text-purple-500 group-hover:translate-x-1 group-hover:-translate-y-1 transition" />
                  </div>
                </Link>
                <Link to="/my-bookings" className="group p-4 bg-gradient-to-r from-purple-50 to-purple-100 border border-purple-200 text-purple-700 rounded-xl hover:shadow-md transition">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-white border border-purple-100 rounded-lg group-hover:scale-110 transition">
                        <Calendar1 size={20} />
                      </div>
                      <span className="font-semibold text-sm">My Bookings</span>
                    </div>
                    <ArrowUpRight size={18} className="text-purple-500 group-hover:translate-x-1 group-hover:-translate-y-1 transition" />
                  </div>
                </Link>

                <Link to="/create-incident" className="group p-4 bg-gradient-to-r from-red-50 to-red-100 border border-red-200 text-red-700 rounded-xl hover:shadow-md transition">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-white border border-red-100 rounded-lg group-hover:scale-110 transition">
                        <AlertTriangle size={20} />
                      </div>
                      <span className="font-semibold text-sm">Create Incident</span>
                    </div>
                    <ArrowUpRight size={18} className="text-red-500 group-hover:translate-x-1 group-hover:-translate-y-1 transition" />
                  </div>
                </Link>

                <Link to="/view-agreement" className="group p-4 bg-gradient-to-r from-orange-50 to-orange-100 border border-orange-200 text-orange-700 rounded-xl hover:shadow-md transition">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-white border border-orange-100 rounded-lg group-hover:scale-110 transition">
                        <FileText size={20} />
                      </div>
                      <span className="font-semibold text-sm">View Agreements</span>
                    </div>
                    <ArrowUpRight size={18} className="text-orange-500 group-hover:translate-x-1 group-hover:-translate-y-1 transition" />
                  </div>
                </Link>
              </div>
            </div>
          </div>

          {/* Right Column - Active Incidents & Expiring Agreements */}
          <div className="lg:col-span-1">
            {/* Active Incidents Card */}
            <div className="bg-white rounded-xl border border-orange-100 shadow-sm">
              <div className="p-4 sm:p-5 border-b border-orange-100">
                <div className="flex items-center justify-between">
                  <h3 className="text-base sm:text-lg font-semibold text-gray-800">Active Incidents</h3>
                  <Link to="/my-incidents" className="text-xs sm:text-sm text-orange-600 hover:text-orange-700 font-medium">
                    View all
                  </Link>
                </div>
              </div>

              <div className="p-3 sm:p-4">
                {loading ? (
                  Array.from({ length: 3 }).map((_, index) => (
                    <div key={index} className="animate-pulse p-3 sm:p-4 border border-gray-100 rounded-lg mb-2 sm:mb-3">
                      <div className="h-3 sm:h-4 w-3/4 bg-gray-200 rounded mb-2 sm:mb-3"></div>
                      <div className="h-2 sm:h-3 w-1/2 bg-gray-200 rounded"></div>
                    </div>
                  ))
                ) : getActiveIncidents().length > 0 ? (
                  <div className="space-y-2 sm:space-y-3">
                    {getActiveIncidents().map((incident) => (
                      <div key={incident.incident_id} className="p-3 sm:p-4 border border-gray-100 rounded-lg hover:bg-gray-50 transition">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <AlertTriangle size={14} className="text-red-400 flex-shrink-0 sm:w-4 sm:h-4" />
                              <h4 className="text-xs sm:text-sm font-semibold text-gray-900 truncate">
                                {incident.title || `Incident #${incident.incident_id}`}
                              </h4>
                            </div>
                            <p className="text-xs text-gray-600 line-clamp-2 mb-2 sm:mb-3">
                              {incident.description || 'No description provided'}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1 sm:gap-2 mb-2 sm:mb-3">
                          <span className={`text-xs px-2 py-1 rounded-full border ${getStatusColor(incident.status)}`}>
                            {incident.status || 'Open'}
                          </span>
                          <span className={`text-xs px-2 py-1 rounded-full border ${getSeverityColor(incident.severity)}`}>
                            {incident.severity || 'Medium'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-xs text-gray-500">
                          <span className="truncate mr-2">{incident.created_at ? formatDate(incident.created_at) : 'Date not set'}</span>
                          <span className="truncate">{incident.incident_type?.name || 'General'}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 sm:py-8">
                    <CheckCircle size={32} className="mx-auto text-green-300 mb-2 sm:mb-3 sm:w-10 sm:h-10" />
                    <p className="text-sm text-gray-500">No active incidents</p>
                    <p className="text-xs text-gray-400 mt-1">All incidents are resolved</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer - Responsive */}
        <footer className="mt-6 sm:mt-8 pt-4 sm:pt-6 border-t border-orange-100">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
            <div className="flex items-center gap-2 text-xs sm:text-sm text-gray-600">
              <Shield size={14} className="text-green-500 sm:w-4 sm:h-4" />
              <span>Account security: Active</span>
            </div>
            <div className="hidden sm:block text-gray-300">•</div>
            <div className="flex items-center gap-2 text-xs sm:text-sm text-gray-600">
              <Award size={14} className="text-orange-500 sm:w-4 sm:h-4" />
              <span>Member level: {userProfile.membershipLevel}</span>
            </div>
            <div className="hidden sm:block text-gray-300">•</div>
            <div className="flex items-center gap-2 text-xs sm:text-sm text-gray-600">
              <MessageSquare size={14} className="text-blue-500 sm:w-4 sm:h-4" />
              <span>Need help? Contact support</span>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
};

export default UserDashboard;
