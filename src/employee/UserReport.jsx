import React, { useEffect, useState, useMemo } from "react";
import { getMyLeads, updateLeadStatus } from "../api";
import {
  Modal,
  Button,
  Select,
  Input,
  message,
  Table,
  Tag,
  Typography,
  Card,
  Row,
  Col,
  Form,
  DatePicker,
  Space,
  Tooltip,
  Badge,
  Grid,
} from "antd";
import {
  DownloadOutlined,
  FilterOutlined,
  ReloadOutlined,
  EyeOutlined,
  EditOutlined,
  SearchOutlined,
  UserOutlined,
  PhoneOutlined,
  MailOutlined,
  BarChartOutlined,
  CheckCircleOutlined,
  FireOutlined,
  RiseOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";

const { Title, Text } = Typography;
const { Option } = Select;
const { useBreakpoint } = Grid;

// ✅ Status values MUST match backend exactly
const statusOptions = [
  "New",
  "Contacted",
  "Lost",
  "Qualified",
  "Converted",
  "Proposal Created",
  "Proposal Send",
  "Proposal Accepted",
  "Proposal Rejected",
];

// ✅ Status colors
const statusColors = {
  New: "blue",
  Converted: "green",
  Qualified: "purple",
  "Proposal Created": "orange",
  "Proposal Send": "gold",
  "Proposal Accepted": "lime",
  "Proposal Rejected": "red",
};

// ✅ Normalize only for legacy/old values coming from DB
const normalizeStatus = (status) => {
  if (!status) return "New";

  const statusMap = {
    Contacted: "Qualified",
    Proposal: "Proposal Created",
    Negotiation: "Proposal Send",
    Won: "Proposal Accepted",
    Lost: "Proposal Rejected",
  };

  return statusMap[status] || status;
};

// ✅ Backend missing field labels -> payload keys
const missingFieldKeyMap = {
  Address: "address",
  City: "city",
  State: "state",
  Pincode: "pincode",
  "Aadhaar Number": "aadhaar_number",
  "PAN Number": "pan_number",
};

const UserLeadReport = () => {
  const [leads, setLeads] = useState([]);
  const [filteredLeads, setFilteredLeads] = useState([]);
  const [loading, setLoading] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);
  const [newStatus, setNewStatus] = useState("");
  const [remark, setRemark] = useState("");
  const [updatingLeadId, setUpdatingLeadId] = useState(null);

  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    status: [],
    search: "",
    startDate: null,
    endDate: null,
    customerType: "",
    source: "",
  });

  const [form] = Form.useForm();

  // ✅ Required fields modal state
  const [isReqModalOpen, setIsReqModalOpen] = useState(false);
  const [missingFields, setMissingFields] = useState([]); // labels
  const [pendingConvert, setPendingConvert] = useState(null); // { leadId, status, msg }
  const [reqForm] = Form.useForm();

  const screens = useBreakpoint();
  const isMobile = !screens.md;
  const isTablet = screens.md && !screens.lg;

  // ---------------------------
  // ✅ Response helpers (handles your exact shape: { body: {...}, status: 422 })
  // ---------------------------
  const getBody = (x) => x?.body || x?.data || x?.response?.data || x;

  const getStatus = (x) => x?.status || x?.response?.status;

  const getMsg = (x) => {
    const b = getBody(x);
    return b?.message || x?.message || "";
  };

  const getMissingFields = (x) => {
    const b = getBody(x);
    return b?.missing_fields || b?.missingFields || x?.missing_fields || [];
  };

  const isConvertMissingFieldsError = (x) => {
    const status = getStatus(x);
    const msg = String(getMsg(x) || "").toLowerCase();
    return (
      status === 422 ||
      msg.includes("required fields before converting") ||
      msg.includes("complete required fields")
    );
  };

  // ---------------------------
  // ✅ Compute missing fields from lead (ONLY missing ones)
  // ---------------------------
  const getMissingRequiredFieldsFromLead = (lead) => {
    const missing = [];
    const isEmpty = (v) =>
      v === undefined || v === null || String(v).trim() === "";

    if (isEmpty(lead?.address)) missing.push("Address");
    if (isEmpty(lead?.city)) missing.push("City");
    if (isEmpty(lead?.state)) missing.push("State");

    // Pincode empty OR invalid
    if (isEmpty(lead?.pincode) || !/^\d{6}$/.test(String(lead?.pincode))) {
      missing.push("Pincode");
    }

    // Aadhaar empty OR invalid
    if (
      isEmpty(lead?.aadhaar_number) ||
      !/^\d{12}$/.test(String(lead?.aadhaar_number))
    ) {
      missing.push("Aadhaar Number");
    }

    // PAN empty OR invalid
    if (
      isEmpty(lead?.pan_number) ||
      !/^[A-Z]{5}\d{4}[A-Z]$/i.test(String(lead?.pan_number))
    ) {
      missing.push("PAN Number");
    }

    return missing;
  };

  // ✅ Stats
  const stats = useMemo(() => {
    const total = leads.length;

    const byStatus = leads.reduce((acc, lead) => {
      const status = normalizeStatus(lead.lead_status);
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {});

    const convertedCount =
      (byStatus["Proposal Accepted"] || 0) + (byStatus["Converted"] || 0);

    const conversionRate =
      total > 0 ? ((convertedCount / total) * 100).toFixed(1) : 0;

    const activeStatuses = [
      "New",
      "Qualified",
      "Proposal Created",
      "Proposal Send",
    ];
    const activeLeads = leads.filter((lead) =>
      activeStatuses.includes(normalizeStatus(lead.lead_status))
    ).length;

    const hotLeads = leads.filter((lead) =>
      ["Qualified", "Proposal Created", "Proposal Send"].includes(
        normalizeStatus(lead.lead_status)
      )
    ).length;

    return {
      total,
      byStatus,
      conversionRate,
      activeLeads,
      hotLeads,
      convertedCount,
    };
  }, [leads]);

  // ✅ Fetch leads
  const fetchLeads = async () => {
    try {
      setLoading(true);
      const res = await getMyLeads();
      const leadsData = res?.body?.data || res?.data || res?.body || res || [];
      const safe = Array.isArray(leadsData) ? leadsData : [];
      setLeads(safe);
      setFilteredLeads(safe);
    } catch (err) {
      console.error(err);
      message.error("Failed to load leads");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, []);

  // ✅ Apply filters
  useEffect(() => {
    let result = [...leads];

    if (filters.status.length > 0) {
      result = result.filter((lead) => {
        const leadStatus = normalizeStatus(lead.lead_status);
        return filters.status.includes(leadStatus);
      });
    }

    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      result = result.filter(
        (lead) =>
          (lead.customer_name || "").toLowerCase().includes(searchLower) ||
          (lead.contact_person_name || "").toLowerCase().includes(searchLower) ||
          (lead.contact_email || lead.customer_email || "")
            .toLowerCase()
            .includes(searchLower) ||
          (lead.contact_phone || lead.contact_number || "")
            .toLowerCase()
            .includes(searchLower) ||
          (lead.lead_source || "").toLowerCase().includes(searchLower) ||
          (lead.city || "").toLowerCase().includes(searchLower) ||
          (lead.state || "").toLowerCase().includes(searchLower)
      );
    }

    if (filters.startDate && filters.endDate) {
      result = result.filter((lead) => {
        if (!lead.created_at) return false;
        const leadDate = dayjs(lead.created_at);
        return (
          leadDate.isAfter(filters.startDate.startOf("day")) &&
          leadDate.isBefore(filters.endDate.endOf("day"))
        );
      });
    }

    if (filters.customerType) {
      result = result.filter((lead) => lead.customer_type === filters.customerType);
    }

    if (filters.source) {
      result = result.filter((lead) => lead.lead_source === filters.source);
    }

    setFilteredLeads(result);
  }, [filters, leads]);

  // ---------------------------
  // ✅ Required fields modal
  // ---------------------------
  const openRequiredFieldsModal = ({ leadId, status, msg, missing }) => {
    setPendingConvert({ leadId, status, msg });

    const leadObj = leads.find((l) => l.id === leadId) || selectedLead || {};

    // ✅ Prefer backend missing_fields if available, else compute from lead
    const computedMissing = getMissingRequiredFieldsFromLead(leadObj);

    const list =
      Array.isArray(missing) && missing.length > 0 ? missing : computedMissing;

    // ✅ if nothing missing, don't open modal
    if (!list || list.length === 0) return;

    setMissingFields(list);

    // close update modal so req modal is visible
    setIsModalOpen(false);

    // prefill from existing lead data for shown fields
    const initial = {};
    list.forEach((label) => {
      const key = missingFieldKeyMap[label];
      if (!key) return;
      const val = leadObj?.[key];
      if (val !== undefined && val !== null && String(val).trim() !== "") {
        initial[key] = val;
      }
    });
    reqForm.setFieldsValue(initial);

    setIsReqModalOpen(true);
  };

  const renderMissingFieldInput = (label) => {
    const key = missingFieldKeyMap[label] || label;

    if (label === "Pincode") {
      return (
        <Form.Item
          key={label}
          name={key}
          label={label}
          rules={[
            { required: true, message: `${label} is required` },
            { pattern: /^\d{6}$/, message: "Pincode must be 6 digits" },
          ]}
        >
          <Input placeholder="Enter Pincode" inputMode="numeric" maxLength={6} />
        </Form.Item>
      );
    }

    if (label === "Aadhaar Number") {
      return (
        <Form.Item
          key={label}
          name={key}
          label={label}
          rules={[
            { required: true, message: `${label} is required` },
            { pattern: /^\d{12}$/, message: "Aadhaar must be 12 digits" },
          ]}
        >
          <Input
            placeholder="Enter Aadhaar Number"
            inputMode="numeric"
            maxLength={12}
          />
        </Form.Item>
      );
    }

    if (label === "PAN Number") {
      return (
        <Form.Item
          key={label}
          name={key}
          label={label}
          rules={[
            { required: true, message: `${label} is required` },
            { pattern: /^[A-Z]{5}\d{4}[A-Z]$/i, message: "PAN format looks invalid" },
          ]}
        >
          <Input placeholder="Enter PAN Number" maxLength={10} />
        </Form.Item>
      );
    }

    return (
      <Form.Item
        key={label}
        name={key}
        label={label}
        rules={[{ required: true, message: `${label} is required` }]}
      >
        <Input placeholder={`Enter ${label}`} />
      </Form.Item>
    );
  };

  const handleSubmitRequiredFields = async () => {
    if (!pendingConvert?.leadId) {
      message.error("No lead selected");
      return;
    }

    try {
      const values = await reqForm.validateFields();

      const payload = {
        lead_status: pendingConvert.status, // "Converted"
        message: pendingConvert.msg, // remark
      };

      // ✅ add ONLY fields that were missing
      missingFields.forEach((label) => {
        const key = missingFieldKeyMap[label];
        if (!key) return;
        payload[key] = values?.[key];
      });

      setUpdatingLeadId(pendingConvert.leadId);

      const res = await updateLeadStatus(pendingConvert.leadId, payload);
      const body = getBody(res);

      if (body?.success === true) {
        message.success(body?.message || "Lead status updated successfully");

        setIsReqModalOpen(false);
        setMissingFields([]);
        setPendingConvert(null);
        reqForm.resetFields();

        setSelectedLead(null);
        setNewStatus("");
        setRemark("");

        fetchLeads();
        return;
      }

      const mf = getMissingFields(res);
      if (Array.isArray(mf) && mf.length > 0) {
        setMissingFields(mf);
        message.warning(getMsg(res) || "Please complete required fields.");
        return;
      }

      message.success(body?.message || "Lead updated successfully");
      setIsReqModalOpen(false);
      setMissingFields([]);
      setPendingConvert(null);
      reqForm.resetFields();
      fetchLeads();
    } catch (err) {
      console.error(err);

      const mf = getMissingFields(err);
      if (Array.isArray(mf) && mf.length > 0) {
        setMissingFields(mf);
        message.warning(getMsg(err) || "Please complete required fields.");
        return;
      }

      message.error(getMsg(err) || err?.message || "Failed to update lead");
    } finally {
      setUpdatingLeadId(null);
    }
  };

  // ✅ Update Status
  const handleUpdateStatus = async () => {
    if (!selectedLead?.id) {
      message.error("No lead selected");
      return;
    }

    if (!newStatus) {
      message.warning("Please select a status");
      return;
    }

    const finalMessage = String(remark || "").trim();
    if (!finalMessage) {
      message.warning("Please enter remark/message");
      return;
    }

    const payload = {
      lead_status: String(newStatus).trim(),
      message: finalMessage,
    };

    const isConvert = payload.lead_status === "Converted";

    setUpdatingLeadId(selectedLead.id);

    try {
      const res = await updateLeadStatus(selectedLead.id, payload);
      const body = getBody(res);

      const mf = getMissingFields(res);
      if (Array.isArray(mf) && mf.length > 0) {
        openRequiredFieldsModal({
          leadId: selectedLead.id,
          status: payload.lead_status,
          msg: payload.message,
          missing: mf,
        });
        message.warning(getMsg(res) || "Please complete required fields before converting.");
        return;
      }

      message.success(body?.message || `Lead #${selectedLead.id} status updated`);
      setIsModalOpen(false);
      setSelectedLead(null);
      setNewStatus("");
      setRemark("");
      fetchLeads();
    } catch (err) {
      console.error(err);

      if (isConvert && isConvertMissingFieldsError(err)) {
        openRequiredFieldsModal({
          leadId: selectedLead.id,
          status: payload.lead_status,
          msg: payload.message,
          missing: getMissingFields(err),
        });
        message.warning(getMsg(err) || "Please complete required fields before converting.");
        return;
      }

      message.error(getMsg(err) || err?.message || "Failed to update lead status");
    } finally {
      setUpdatingLeadId(null);
    }
  };

  const exportToCSV = () => {
    if (filteredLeads.length === 0) {
      message.warning("No data to export");
      return;
    }

    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent +=
      "Lead ID,Customer Name,Contact Person,Contact Email,Contact Phone,Status,Source,Customer Type,Created Date,Address,City,State,Notes\n";

    filteredLeads.forEach((lead) => {
      const row = [
        lead.id || "",
        lead.customer_name || "",
        lead.contact_person_name || "",
        lead.contact_email || lead.customer_email || "",
        lead.contact_phone || lead.contact_number || "",
        normalizeStatus(lead.lead_status) || "",
        lead.lead_source || "",
        lead.customer_type || "",
        lead.created_at ? dayjs(lead.created_at).format("DD/MM/YYYY") : "",
        lead.address || "",
        lead.city || "",
        lead.state || "",
        lead.notes || "",
      ];
      csvContent +=
        row.map((field) => `"${String(field).replace(/"/g, '""')}"`).join(",") + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `leads_${dayjs().format("YYYY-MM-DD_HH-mm")}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    message.success(`Exported ${filteredLeads.length} leads to CSV`);
  };

  const resetFilters = () => {
    setFilters({
      status: [],
      search: "",
      startDate: null,
      endDate: null,
      customerType: "",
      source: "",
    });
    form.resetFields();
    message.info("Filters reset successfully");
  };

  const openUpdateModal = (lead) => {
    setSelectedLead(lead);
    setNewStatus(normalizeStatus(lead.lead_status));
    setRemark("");
    setIsModalOpen(true);
  };

  const handleViewDetails = (lead) => {
    const normalizedStatus = normalizeStatus(lead.lead_status);

    Modal.info({
      title: `Lead #${lead.id} - ${lead.customer_name}`,
      width: isMobile ? 300 : isTablet ? 400 : 500,
      content: (
        <div className="space-y-3 mt-4">
          <div className={`grid ${isMobile ? "grid-cols-1" : "grid-cols-2"} gap-3`}>
            <div>
              <Text className={`${isMobile ? "text-xs" : "text-sm"} text-gray-500 block`}>
                Contact Person
              </Text>
              <Text className={`${isMobile ? "text-sm" : "text-base"} font-medium`}>
                {lead.contact_person_name || "N/A"}
              </Text>
            </div>
            <div>
              <Text className={`${isMobile ? "text-xs" : "text-sm"} text-gray-500 block`}>
                Customer Type
              </Text>
              <Text className={`${isMobile ? "text-sm" : "text-base"} font-medium`}>
                {lead.customer_type || "N/A"}
              </Text>
            </div>
            <div>
              <Text className={`${isMobile ? "text-xs" : "text-sm"} text-gray-500 block`}>
                Email
              </Text>
              <Text className={`${isMobile ? "text-xs" : "text-sm"} font-medium truncate`}>
                {lead.contact_email || lead.customer_email || "No email"}
              </Text>
            </div>
            <div>
              <Text className={`${isMobile ? "text-xs" : "text-sm"} text-gray-500 block`}>
                Phone
              </Text>
              <Text className={`${isMobile ? "text-sm" : "text-base"} font-medium`}>
                {lead.contact_phone || lead.contact_number || "No phone"}
              </Text>
            </div>
            <div>
              <Text className={`${isMobile ? "text-xs" : "text-sm"} text-gray-500 block`}>
                Source
              </Text>
              <Text className={`${isMobile ? "text-sm" : "text-base"} font-medium`}>
                {lead.lead_source || "N/A"}
              </Text>
            </div>
            <div>
              <Text className={`${isMobile ? "text-xs" : "text-sm"} text-gray-500 block`}>
                Status
              </Text>
              <Tag
                color={statusColors[normalizedStatus] || "blue"}
                className={isMobile ? "text-xs" : ""}
              >
                {normalizedStatus}
              </Tag>
            </div>
          </div>
        </div>
      ),
    });
  };

  const getColumns = () => {
    const baseColumns = [
      {
        title: "ID",
        dataIndex: "id",
        key: "id",
        width: isMobile ? 50 : isTablet ? 60 : 70,
        fixed: isMobile ? false : "left",
        sorter: (a, b) => a.id - b.id,
        render: (id) => (
          <Text className={`${isMobile ? "text-xs" : "text-sm"} font-semibold text-gray-700`}>
            #{id}
          </Text>
        ),
      },
      {
        title: "Customer",
        dataIndex: "customer_name",
        key: "customer_name",
        width: isMobile ? 100 : isTablet ? 120 : 140,
        render: (text, record) => (
          <div className="min-w-0">
            <div className={`${isMobile ? "text-xs" : "text-sm"} font-medium truncate`}>
              {text || record.customer?.customer_name || "N/A"}
            </div>
            <div className={`${isMobile ? "text-[10px]" : "text-xs"} text-gray-500 truncate`}>
              {record.customer_type || "Individual"}
            </div>
          </div>
        ),
      },
      {
        title: "Contact",
        key: "contact",
        width: isMobile ? 0 : isTablet ? 140 : 160,
        render: (record) => (
          <div className="min-w-0">
            <div className="flex items-center text-[10px] text-gray-600 truncate">
              <UserOutlined className="mr-1 flex-shrink-0" style={{ fontSize: "9px" }} />
              <span className="truncate">{record.contact_person_name || "N/A"}</span>
            </div>
            <div className="flex items-center text-[10px] text-gray-600 truncate">
              <MailOutlined className="mr-1 flex-shrink-0" style={{ fontSize: "9px" }} />
              <span className="truncate">
                {record.contact_email || record.customer_email || "No email"}
              </span>
            </div>
            <div className="flex items-center text-[10px] text-gray-600 truncate">
              <PhoneOutlined className="mr-1 flex-shrink-0" style={{ fontSize: "9px" }} />
              <span className="truncate">
                {record.contact_phone || record.contact_number || "No phone"}
              </span>
            </div>
          </div>
        ),
      },
      {
        title: "Status",
        dataIndex: "lead_status",
        key: "lead_status",
        width: isMobile ? 80 : isTablet ? 90 : 110,
        render: (status) => {
          const normalizedStatus = normalizeStatus(status);
          const color = statusColors[normalizedStatus] || "blue";
          return (
            <Badge
              color={color}
              text={
                <Text className={`${isMobile ? "text-xs" : "text-sm"} font-medium`}>
                  {normalizedStatus || "N/A"}
                </Text>
              }
            />
          );
        },
      },
      {
        title: "Created",
        dataIndex: "created_at",
        key: "created_at",
        width: isMobile ? 70 : isTablet ? 80 : 90,
        sorter: (a, b) => new Date(a.created_at) - new Date(b.created_at),
        render: (date) => (
          <Text className={`${isMobile ? "text-xs" : "text-sm"}`}>
            {date ? dayjs(date).format("DD/MM/YY") : "N/A"}
          </Text>
        ),
      },
      {
        title: "Actions",
        key: "actions",
        width: isMobile ? 60 : isTablet ? 70 : 80,
        fixed: "right",
        render: (record) => (
          <Space size={isMobile ? 1 : 2}>
            <Tooltip title="View Details">
              <Button
                size="small"
                type="text"
                icon={<EyeOutlined style={{ fontSize: isMobile ? "11px" : "12px" }} />}
                onClick={() => handleViewDetails(record)}
              />
            </Tooltip>
            <Tooltip title="Update Status">
              <Button
                size="small"
                type="text"
                icon={<EditOutlined style={{ fontSize: isMobile ? "11px" : "12px" }} />}
                onClick={() => openUpdateModal(record)}
              />
            </Tooltip>
          </Space>
        ),
      },
    ];

    return baseColumns.filter((col) => col.width !== 0);
  };

  const uniqueCustomerTypes = [
    ...new Set(leads.map((lead) => lead.customer_type).filter(Boolean)),
  ];
  const uniqueSources = [
    ...new Set(leads.map((lead) => lead.lead_source).filter(Boolean)),
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className={`${isMobile ? "p-2" : isTablet ? "p-4" : "p-6"}`}>
        {/* Header */}
        <div className={`${isMobile ? "mb-3" : "mb-6"}`}>
          <div
            className={`flex ${
              isMobile ? "flex-col" : "flex-row items-center"
            } justify-between ${isMobile ? "gap-2" : "gap-3"}`}
          >
            <div>
              <Title level={isMobile ? 5 : isTablet ? 4 : 3} className={`${isMobile ? "mb-1" : "mb-2"}`}>
                Leads Dashboard
              </Title>
              <Text className={`${isMobile ? "text-xs" : "text-sm"} text-gray-500`}>
                Manage and track all your leads in one place
              </Text>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size={isMobile ? "small" : "middle"}
                icon={<FilterOutlined />}
                onClick={() => setShowFilters(!showFilters)}
                type={showFilters ? "primary" : "default"}
                style={showFilters ? { backgroundColor: "#ea580c", borderColor: "#ea580c" } : {}}
              >
                {!isMobile && "Filters"}
              </Button>
              <Button
                size={isMobile ? "small" : "middle"}
                icon={<DownloadOutlined />}
                onClick={exportToCSV}
                type="primary"
                style={{ backgroundColor: "#ea580c", borderColor: "#ea580c" }}
              >
                {!isMobile && "Export"}
              </Button>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <Row gutter={[isMobile ? 8 : 12, isMobile ? 8 : 12]} className={`${isMobile ? "mb-3" : "mb-6"}`}>
          {[
            { key: "total", label: "Total Leads", value: stats.total, color: "#ea580c", icon: <BarChartOutlined /> },
            { key: "active", label: "Active Leads", value: stats.activeLeads, color: "#10b981", icon: <CheckCircleOutlined /> },
            { key: "hot", label: "Hot Leads", value: stats.hotLeads, color: "#ef4444", icon: <FireOutlined /> },
            { key: "conversion", label: "Conversion Rate", value: `${stats.conversionRate}%`, color: "#f59e0b", icon: <RiseOutlined /> },
          ].map((stat) => (
            <Col xs={12} sm={6} key={stat.key}>
              <Card className="h-full border-0 shadow-sm" bodyStyle={{ padding: isMobile ? "8px" : "16px" }}>
                <div className="flex items-center justify-between">
                  <div>
                    <Text className={`${isMobile ? "text-[10px]" : "text-xs"} text-gray-500 block`}>
                      {stat.label}
                    </Text>
                    <Title level={isMobile ? 5 : isTablet ? 4 : 3} className="m-0" style={{ color: stat.color }}>
                      {stat.value}
                    </Title>
                  </div>
                  <div className={`${isMobile ? "p-1.5" : "p-2"} rounded-full`} style={{ backgroundColor: `${stat.color}15` }}>
                    <div style={{ color: stat.color, fontSize: isMobile ? "14px" : "20px" }}>{stat.icon}</div>
                  </div>
                </div>
              </Card>
            </Col>
          ))}
        </Row>

        {/* Main Content */}
        <Card className="shadow-sm border-0" bodyStyle={{ padding: isMobile ? "12px" : "16px" }}>
          {showFilters && (
            <div className={`mb-4 ${isMobile ? "p-2" : "p-4"} bg-orange-50 rounded-lg border border-orange-200`}>
              <div className="flex items-center justify-between mb-3">
                <Text className={`${isMobile ? "text-sm" : "text-base"} font-medium text-orange-900`}>
                  Filters
                </Text>
                <Button type="link" size={isMobile ? "small" : "middle"} onClick={resetFilters} icon={<ReloadOutlined />}>
                  {!isMobile && "Reset"}
                </Button>
              </div>

              <Form form={form} layout="vertical" size={isMobile ? "small" : "middle"}>
                <div className={`grid ${isMobile ? "grid-cols-1" : isTablet ? "grid-cols-2" : "grid-cols-4"} gap-${isMobile ? "2" : "3"}`}>
                  <Form.Item label={isMobile ? "" : "Status"}>
                    <Select
                      mode="multiple"
                      placeholder="Select status"
                      value={filters.status}
                      onChange={(value) => setFilters((prev) => ({ ...prev, status: value }))}
                      allowClear
                    >
                      {statusOptions.map((status) => (
                        <Option key={status} value={status}>
                          <Tag color={statusColors[status]}>{status}</Tag>
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>

                  <Form.Item label={isMobile ? "" : "Customer Type"}>
                    <Select
                      placeholder="Select type"
                      value={filters.customerType}
                      onChange={(value) => setFilters((prev) => ({ ...prev, customerType: value }))}
                      allowClear
                    >
                      {uniqueCustomerTypes.map((type) => (
                        <Option key={type} value={type}>
                          {type}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>

                  <Form.Item label={isMobile ? "" : "Source"}>
                    <Select
                      placeholder="Select source"
                      value={filters.source}
                      onChange={(value) => setFilters((prev) => ({ ...prev, source: value }))}
                      allowClear
                    >
                      {uniqueSources.map((source) => (
                        <Option key={source} value={source}>
                          {source}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>

                  <Form.Item label={isMobile ? "" : "Date Range"}>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <DatePicker
                        placeholder="Start Date"
                        value={filters.startDate}
                        onChange={(date) => setFilters((prev) => ({ ...prev, startDate: date }))}
                        className="w-full sm:w-1/2"
                        format="DD/MM/YYYY"
                      />
                      <DatePicker
                        placeholder="End Date"
                        value={filters.endDate}
                        onChange={(date) => setFilters((prev) => ({ ...prev, endDate: date }))}
                        className="w-full sm:w-1/2"
                        format="DD/MM/YYYY"
                      />
                    </div>
                  </Form.Item>
                </div>

                <Form.Item label={isMobile ? "" : "Search"}>
                  <Input
                    placeholder="Search leads..."
                    prefix={<SearchOutlined className="text-orange-500" />}
                    value={filters.search}
                    onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                    allowClear
                  />
                </Form.Item>
              </Form>
            </div>
          )}

          <div className="overflow-x-auto">
            <Table
              columns={getColumns()}
              dataSource={filteredLeads}
              rowKey="id"
              loading={loading}
              scroll={{ x: isMobile ? 400 : isTablet ? 600 : 800 }}
              pagination={{
                pageSize: isMobile ? 5 : isTablet ? 10 : 15,
                showSizeChanger: !isMobile,
                showTotal: (total) => `${total} leads`,
                size: isMobile ? "small" : "default",
                simple: isMobile,
              }}
              size={isMobile ? "small" : "middle"}
            />
          </div>
        </Card>
      </div>

      {/* Update Status Modal */}
      <Modal
        title={`Update Lead #${selectedLead?.id}`}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        destroyOnClose
        footer={[
          <Button key="cancel" onClick={() => setIsModalOpen(false)}>
            Cancel
          </Button>,
          <Button
            key="submit"
            type="primary"
            onClick={handleUpdateStatus}
            loading={updatingLeadId === selectedLead?.id}
            style={{ backgroundColor: "#ea580c", borderColor: "#ea580c" }}
            disabled={!newStatus || !String(remark || "").trim()}
          >
            Update Status
          </Button>,
        ]}
        width={isMobile ? 300 : isTablet ? 350 : 400}
      >
        <Form layout="vertical">
          <Form.Item label="New Status" required>
            <Select value={newStatus} onChange={setNewStatus}>
              {statusOptions.map((status) => (
                <Select.Option key={status} value={status}>
                  {status}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item label="Remarks" required>
            <Input.TextArea value={remark} onChange={(e) => setRemark(e.target.value)} />
          </Form.Item>
        </Form>
      </Modal>

      {/* Missing Required Fields Modal */}
      <Modal
        title={`Complete Required Fields (Lead #${pendingConvert?.leadId || ""})`}
        open={isReqModalOpen}
        zIndex={2000}
        destroyOnClose
        onCancel={() => {
          setIsReqModalOpen(false);
          setMissingFields([]);
          setPendingConvert(null);
          reqForm.resetFields();
        }}
        footer={[
          <Button
            key="cancel"
            onClick={() => {
              setIsReqModalOpen(false);
              setMissingFields([]);
              setPendingConvert(null);
              reqForm.resetFields();
            }}
          >
            Cancel
          </Button>,
          <Button
            key="save"
            type="primary"
            onClick={handleSubmitRequiredFields}
            loading={updatingLeadId === pendingConvert?.leadId}
            style={{ backgroundColor: "#ea580c", borderColor: "#ea580c" }}
          >
            Save & Convert
          </Button>,
        ]}
        width={isMobile ? 320 : 520}
      >
        <div className="mb-3">
          <Text className="text-sm text-gray-600">Please fill these required fields to continue:</Text>
          <div className="mt-2 flex flex-wrap gap-2">
            {missingFields.map((f) => (
              <Tag key={f} color="red">
                {f}
              </Tag>
            ))}
          </div>
        </div>

        <Form form={reqForm} layout="vertical">
          {missingFields.map(renderMissingFieldInput)}
        </Form>
      </Modal>
    </div>
  );
};

export default UserLeadReport;
