import React, { useState, useEffect, useMemo } from "react";
import {
  FileText,
  Download,
  RefreshCw,
  Search,
  Calendar,
  Building2,
  Users,
  BadgeCheck,
  AlertCircle,
} from "lucide-react";
import { getAgreementsByCustomer } from "../api";

const safeParse = (v) => {
  try {
    return JSON.parse(v);
  } catch {
    return null;
  }
};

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

const formatDate = (d) => {
  const dt = parseBackendDate(d);
  if (!dt) return "—";
  return dt.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const statusBadge = (status) => {
  const s = (status || "").toLowerCase();
  if (s.includes("active")) return "bg-green-50 text-green-700 border-green-200";
  if (s.includes("pending")) return "bg-yellow-50 text-yellow-700 border-yellow-200";
  if (s.includes("expired") || s.includes("inactive"))
    return "bg-gray-50 text-gray-700 border-gray-200";
  return "bg-blue-50 text-blue-700 border-blue-200";
};

// Try to pick filename from Content-Disposition, else fallback
const getFilenameFromHeaders = (headers, fallback) => {
  try {
    const cd =
      headers?.get?.("content-disposition") || headers?.get?.("Content-Disposition");
    if (!cd) return fallback;

    // filename*=UTF-8''...
    const fnStar = cd.match(/filename\*\s*=\s*UTF-8''([^;]+)/i);
    if (fnStar?.[1]) return decodeURIComponent(fnStar[1].replace(/"/g, ""));

    // filename="..."
    const fn = cd.match(/filename\s*=\s*"?([^"]+)"?/i);
    if (fn?.[1]) return fn[1];
  } catch {}
  return fallback;
};

// CSV Export Functions
const exportToCSV = (data, customerName = "Agreements") => {
  if (!data || data.length === 0) {
    alert("No data to export!");
    return;
  }

  // Define CSV headers
  const headers = [
    "Agreement ID",
    "Space Type",
    "Business Centre",
    "Status",
    "No. of Seats",
    "Execution Date",
    "Commencement Date",
    "End Date",
    "Monthly Fee",
    "Security Deposit",
    "Created At"
  ];

  // Create CSV content
  const csvContent = [
    headers.join(","),
    ...data.map(item => [
      `"${item.agreement_id || ""}"`,
      `"${item.space_type || ""}"`,
      `"${item.business_centre || ""}"`,
      `"${item.status || ""}"`,
      `"${item.no_of_seats || ""}"`,
      `"${formatDate(item.execution_date)}"`,
      `"${formatDate(item.commencement_date)}"`,
      `"${formatDate(item.end_date)}"`,
      `"${item.monthly_fee || ""}"`,
      `"${item.security_deposit || ""}"`,
      `"${item.created_at || ""}"`
    ].join(","))
  ].join("\n");

  // Create blob and download
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${customerName.replace(/[^a-z0-9]/gi, '_')}_agreements_${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const AgreementForm = ({ customerId: customerIdProp }) => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [downloadingId, setDownloadingId] = useState(null);
  const [dateRange, setDateRange] = useState("all");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Customer ID: prop -> localStorage -> fallback
  const customerId = useMemo(() => {
    if (customerIdProp) return customerIdProp;
    const u = safeParse(localStorage.getItem("user"));
    return u?.id ?? u?.customer_id ?? 2;
  }, [customerIdProp]);

  const token = useMemo(() => {
    const u = safeParse(localStorage.getItem("user"));
    return u?.token || localStorage.getItem("token") || "";
  }, []);

  const fetchAgreements = async ({ isRefresh = false } = {}) => {
    try {
      setError("");
      if (isRefresh) setRefreshing(true);
      setLoading(true);

      const res = await getAgreementsByCustomer(customerId);
      const payload = res?.body ?? res;
      const isOk = res?.ok === true;

      if (!isOk || payload?.success === false) {
        throw new Error(
          payload?.message || `Failed to fetch agreements (status ${res?.status ?? "?"})`
        );
      }

      setData(payload);
    } catch (e) {
      console.error("Agreements fetch error:", e);
      setData(null);
      setError(e?.message || "Failed to fetch agreements from backend.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAgreements();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customerId]);

  const customer = data?.customer || null;
  const agreements = Array.isArray(data?.agreements) ? data.agreements : [];

  const getAgreementDate = (a) => {
    const dateSources = [
      a?.created_at,
      a?.execution_date, 
      a?.commencement_date,
      a?.updated_at,
      a?.end_date
    ];
    
    for (const dateStr of dateSources) {
      if (dateStr) {
        const dt = parseBackendDate(dateStr);
        if (dt && !isNaN(dt.getTime())) {
          return dt;
        }
      }
    }
    
    return new Date(0);
  };

  const filtered = useMemo(() => {
    let list = [...agreements];

    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter((a) => {
        const id = String(a.agreement_id ?? "");
        const space = String(a.space_type ?? "").toLowerCase();
        const centre = String(a.business_centre ?? "").toLowerCase();
        const status = String(a.status ?? "").toLowerCase();
        return (
          id.includes(q) ||
          space.includes(q) ||
          centre.includes(q) ||
          status.includes(q)
        );
      });
    }

    if (statusFilter !== "all") {
      list = list.filter(
        (a) => (a.status || "").toLowerCase() === statusFilter.toLowerCase()
      );
    }

    if (dateRange !== "all") {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      
      const getDateAtMidnight = (date) => {
        return new Date(date.getFullYear(), date.getMonth(), date.getDate());
      };

      const getAgreementDateAtMidnight = (a) => {
        const d = getAgreementDate(a);
        if (!d) return null;
        return getDateAtMidnight(d);
      };

      if (dateRange === "today") {
        list = list.filter((a) => {
          const agreementDate = getAgreementDateAtMidnight(a);
          return agreementDate && agreementDate.getTime() === today.getTime();
        });
      } else if (dateRange === "week") {
        const weekAgo = new Date(today);
        weekAgo.setDate(weekAgo.getDate() - 7);
        
        list = list.filter((a) => {
          const agreementDate = getAgreementDateAtMidnight(a);
          return agreementDate && 
                 agreementDate >= weekAgo && 
                 agreementDate <= today;
        });
      } else if (dateRange === "month") {
        const monthAgo = new Date(today);
        monthAgo.setDate(monthAgo.getDate() - 30);
        
        list = list.filter((a) => {
          const agreementDate = getAgreementDateAtMidnight(a);
          return agreementDate && 
                 agreementDate >= monthAgo && 
                 agreementDate <= today;
        });
      }
    }

    // Default sorting by created_at (newest first)
    list.sort((a, b) => {
      const dateA = parseBackendDate(a.created_at) || new Date(0);
      const dateB = parseBackendDate(b.created_at) || new Date(0);
      return dateB.getTime() - dateA.getTime(); // Newest first
    });

    return list;
  }, [agreements, query, statusFilter, dateRange]);

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(page, totalPages);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage]);

  useEffect(() => {
    setPage(1);
  }, [query, statusFilter, dateRange]);

  const downloadDocx = async (agreement) => {
    const url = agreement?.download_docx;
    if (!url) {
      alert("DOCX link not available for this agreement.");
      return;
    }

    setDownloadingId(agreement.agreement_id);

    try {
      const res = await fetch(url, {
        method: "GET",
        headers: {
          Accept:
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/octet-stream",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!res.ok) {
        throw new Error(`Download failed (${res.status})`);
      }

      const blob = await res.blob();
      const fallbackName = `Agreement_${agreement.agreement_id}.docx`;
      const filename = getFilenameFromHeaders(res.headers, fallbackName);

      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch (e) {
      console.warn("DOCX fetch download failed, trying open in new tab:", e);
      window.open(url, "_blank", "noopener,noreferrer");
    } finally {
      setDownloadingId(null);
    }
  };

  const handleExportCSV = () => {
    exportToCSV(filtered, customer?.name || "Agreements");
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-orange-600 text-white flex items-center justify-center shadow-sm">
              <FileText size={18} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">
                Agreements
              </h1>
              <p className="text-sm text-gray-500">Download DOCX agreements</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchAgreements({ isRefresh: true })}
              className="inline-flex items-center justify-center gap-2 px-3 py-2 text-sm rounded-lg border border-gray-200 bg-white hover:bg-gray-50 active:scale-[0.99] transition"
              disabled={refreshing}
            >
              <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
              Refresh
            </button>
            
            <button
              onClick={handleExportCSV}
              className="inline-flex items-center justify-center gap-2 px-3 py-2 text-sm rounded-lg border border-gray-200 bg-white hover:bg-gray-50 active:scale-[0.99] transition"
              disabled={filtered.length === 0}
            >
              <Download size={16} />
              Export CSV
            </button>
          </div>
        </div>

        {/* Error */}
        {error ? (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 flex items-start gap-2">
            <AlertCircle size={18} className="mt-0.5" />
            <div>
              <div className="font-semibold">Failed</div>
              <div className="opacity-90">{error}</div>
            </div>
          </div>
        ) : null}

        {/* Customer Card */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 shadow-sm mb-4">
          {loading ? (
            <div className="animate-pulse space-y-3">
              <div className="h-5 w-52 bg-gray-100 rounded" />
              <div className="h-4 w-80 bg-gray-100 rounded" />
              <div className="h-4 w-64 bg-gray-100 rounded" />
            </div>
          ) : customer ? (
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-semibold text-gray-900">
                    {customer.name || "Customer"}
                  </h2>
                  <span className="text-xs px-2 py-1 rounded-full border bg-gray-50 text-gray-700 border-gray-200">
                    ID: {customer.id}
                  </span>
                </div>

                <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-600">
                  <div>
                    <span className="text-gray-500">Email:</span>{" "}
                    <span className="text-gray-800">{customer.email || "—"}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Phone:</span>{" "}
                    <span className="text-gray-800">{customer.phone || "—"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users size={14} className="text-gray-400" />
                    <span className="text-gray-500">Total seats:</span>
                    <span className="text-gray-900 font-medium">
                      {customer.total_seats ?? "—"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <BadgeCheck size={14} className="text-gray-400" />
                    <span className="text-gray-500">Active agreements:</span>
                    <span className="text-gray-900 font-medium">
                      {customer.active_agreements ?? "—"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 w-full lg:w-auto">
                <div className="text-xs text-gray-500">Total agreements</div>
                <div className="text-xl font-semibold text-gray-900">
                  {data?.total_agreements ?? agreements.length}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-sm text-gray-600">No customer data.</div>
          )}
        </div>

        {/* Controls */}
        <div className="rounded-2xl border border-gray-200 bg-white p-3 sm:p-4 shadow-sm mb-4">
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="flex-1 relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by id, space type, centre, status..."
                className="w-full pl-10 pr-3 py-2 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-300"
              />
            </div>

            <div className="w-full md:w-52">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full py-2 px-3 border border-gray-200 rounded-xl text-sm bg-white outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-300"
              >
                <option value="all">All status</option>
                <option value="Active">Active</option>
                <option value="Pending">Pending</option>
                <option value="Expired">Expired</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div className="w-full md:w-52">
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="w-full py-2 px-3 border border-gray-200 rounded-xl text-sm bg-white outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-300"
              >
                <option value="all">All time</option>
                <option value="today">Today</option>
                <option value="week">Last 7 days</option>
                <option value="month">Last 30 days</option>
              </select>
            </div>
          </div>

          <div className="mt-3 text-xs text-gray-500 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              Showing{" "}
              <span className="font-medium text-gray-800">{paginated.length}</span>{" "}
              of{" "}
              <span className="font-medium text-gray-800">{filtered.length}</span>{" "}
              (filtered) •{" "}
              <span className="font-medium text-gray-800">{agreements.length}</span>{" "}
              total
            </div>
            <div className="text-xs text-gray-500">
              Page <span className="font-medium text-gray-800">{currentPage}</span> of{" "}
              <span className="font-medium text-gray-800">{totalPages}</span>
            </div>
          </div>
        </div>

        {/* List */}
        <div className="space-y-3">
          {loading ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="animate-pulse space-y-3">
                <div className="h-5 w-56 bg-gray-100 rounded" />
                <div className="h-4 w-full bg-gray-100 rounded" />
                <div className="h-4 w-3/4 bg-gray-100 rounded" />
            </div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
              <div className="mx-auto w-12 h-12 rounded-2xl bg-gray-100 flex items-center justify-center mb-3">
                <FileText className="text-gray-400" />
              </div>
              <div className="text-sm font-medium text-gray-900">No agreements found</div>
              <div className="text-sm text-gray-500 mt-1">
                Try clearing filters or changing your search.
              </div>
            </div>
          ) : (
            paginated.map((a) => (
              <div
                key={a.agreement_id}
                className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 shadow-sm hover:shadow-md transition"
              >
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs px-2 py-1 rounded-full border bg-gray-50 text-gray-700 border-gray-200">
                        Agreement #{a.agreement_id}
                      </span>
                      <span className={`text-xs px-2 py-1 rounded-full border ${statusBadge(a.status)}`}>
                        {a.status || "—"}
                      </span>
                    </div>

                    <div className="mt-2 text-lg font-semibold text-gray-900">
                      {a.space_type || "Space"}{" "}
                      <span className="text-sm font-medium text-gray-500">
                        • {a.no_of_seats ?? "—"} seats
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <Calendar size={14} className="text-gray-400" />
                        <span className="text-gray-500">Execution:</span>
                        <span className="text-gray-900 font-medium">{formatDate(a.execution_date)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar size={14} className="text-gray-400" />
                        <span className="text-gray-500">Commencement:</span>
                        <span className="text-gray-900 font-medium">{formatDate(a.commencement_date)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar size={14} className="text-gray-400" />
                        <span className="text-gray-500">End:</span>
                        <span className="text-gray-900 font-medium">{formatDate(a.end_date)}</span>
                      </div>

                      <div className="sm:col-span-2 flex items-start gap-2">
                        <Building2 size={14} className="text-gray-400 mt-0.5" />
                        <div className="min-w-0">
                          <div className="text-gray-500">Business centre</div>
                          <div className="text-gray-900 font-medium break-words">
                            {a.business_centre || "—"}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2 text-sm">
                      <span className="px-3 py-1 rounded-xl border border-gray-200 bg-gray-50 text-gray-800">
                        Monthly: <b>{a.monthly_fee || "—"}</b>
                      </span>
                      <span className="px-3 py-1 rounded-xl border border-gray-200 bg-gray-50 text-gray-800">
                        Deposit: <b>{a.security_deposit || "—"}</b>
                      </span>
                    </div>

                    <div className="mt-2 text-xs text-gray-500">
                      Created: {a.created_at || "—"}
                    </div>
                  </div>

                  {/* Only DOCX Download */}
                  <div className="flex flex-col gap-2 lg:min-w-[220px]">
                    <button
                      onClick={() => downloadDocx(a)}
                      disabled={!a.download_docx || downloadingId === a.agreement_id}
                      className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-orange-600 text-white text-sm hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
                      title="Download DOCX"
                    >
                      <Download size={16} />
                      {downloadingId === a.agreement_id ? "Downloading..." : "Download DOCX"}
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Pagination controls */}
        {!loading && filtered.length > 0 ? (
          <div className="mt-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="text-xs text-gray-500">
              Showing items{" "}
              <span className="font-medium text-gray-800">
                {(currentPage - 1) * pageSize + 1}
              </span>{" "}
              -{" "}
              <span className="font-medium text-gray-800">
                {Math.min(currentPage * pageSize, totalItems)}
              </span>{" "}
              of <span className="font-medium text-gray-800">{totalItems}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className={`px-3 py-2 text-sm rounded-lg border transition ${
                  currentPage === 1
                    ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed"
                    : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                }`}
              >
                Previous
              </button>

              <div className="px-3 py-2 text-sm rounded-lg border border-gray-200 bg-white">
                {currentPage} / {totalPages}
              </div>

              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className={`px-3 py-2 text-sm rounded-lg border transition ${
                  currentPage === totalPages
                    ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed"
                    : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                }`}
              >
                Next
              </button>
            </div>
          </div>
        ) : null}

        <div className="mt-6 text-center text-xs text-gray-500">
          Customer ID used: <span className="font-medium">{customerId}</span>
        </div>
      </div>
    </div>
  );
};

export default AgreementForm;