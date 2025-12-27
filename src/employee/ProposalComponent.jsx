import React, { useEffect, useState } from "react";
import {
  createProposal,
  updateProposal,
  sendProposal,
  getSpacesByBuilding,
  getBuildings,
  getLeadById,
  getFloorsByBuilding,
  getMyLeads, // ADDED: Import new function
  getSpaceTypesWithAssetsByFloor // ADDED: Import new function
} from "../api";
import toast from "react-hot-toast";
import {
  Building,
  Users,
  Phone,
  Mail,
  FileText,
  ChevronRight,
  ChevronLeft,
  Home,
  Layers,
  Package,
  Loader,
  IndianRupee,
  CheckCircle,
  AlertCircle,
  Calendar,
  User,
  CreditCard,
  Percent,
  Shield,
  Star,
  Check,
  ArrowLeft,
  Calculator,
  CheckSquare,
  Wifi,
  Droplets,
  Monitor,
  Coffee
} from "lucide-react";

const ProposalComponent = ({ leadId, editProposalId = null, onBack }) => {
  // State for dropdowns
  const [leads, setLeads] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [floors, setFloors] = useState([]);
  const [spaces, setSpaces] = useState([]);
  const [spaceTypes, setSpaceTypes] = useState([]); // ADDED: For space types with assets
 
  // State for selected data
  const [selectedLead, setSelectedLead] = useState(null);
  const [selectedBuilding, setSelectedBuilding] = useState(null);
  const [selectedFloor, setSelectedFloor] = useState(null);
  const [selectedSpace, setSelectedSpace] = useState(null);
 
  const [loading, setLoading] = useState(false);
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  // Form data
  const [formData, setFormData] = useState({
    lead_id: leadId || "",
    pricing_mode: "",
    building_id: "",
    floor_id: "",
    space_type_id: "",
    negotiated_price: "",
    notes: "",
    description: "",
    discount_percent: 0,
    duration_days: "",
    lock_in_days: "",
    security_deposit: "",
    requested_seats: "",
    price_per_seat: "",
  });

  // Calculate total value function
  const calculateTotalValue = () => {
    const isFloorBased = formData.pricing_mode === 'floor_based';
    const isSeatBased = formData.pricing_mode === 'seat_based';
    const discountPercent = parseFloat(formData.discount_percent) || 0;
    const durationDays = parseInt(formData.duration_days) || 0;
    
    if (isFloorBased) {
      const monthlyPrice = parseFloat(formData.negotiated_price) || 0;
      const discountAmount = monthlyPrice * (discountPercent / 100);
      const discountedMonthly = monthlyPrice - discountAmount;
      const totalValue = discountedMonthly * (durationDays / 30);
      
      return {
        monthlyPrice,
        discountAmount,
        discountedMonthly,
        totalValue,
        discountPercent,
        durationDays,
        type: 'floor'
      };
    } else if (isSeatBased) {
      const requestedSeats = parseInt(formData.requested_seats) || 0;
      const pricePerSeat = parseFloat(formData.price_per_seat) || 0;
      const originalMonthly = requestedSeats * pricePerSeat;
      const discountAmount = originalMonthly * (discountPercent / 100);
      const discountedMonthly = originalMonthly - discountAmount;
      const totalValue = discountedMonthly * (durationDays / 30);
      
      return {
        originalMonthly,
        discountAmount,
        discountedMonthly,
        totalValue,
        requestedSeats,
        pricePerSeat,
        discountPercent,
        durationDays,
        type: 'seat'
      };
    }
    
    return null;
  };

  // --------------------------------------------------
  // Load initial data on component mount
  // --------------------------------------------------
  useEffect(() => {
    console.log("Component mounted with leadId:", leadId);
    
    const initializeData = async () => {
      try {
        setLoading(true);
        await fetchBuildings();
        
        if (leadId) {
          console.log("Fetching lead details for ID:", leadId);
          await fetchLeadDetails(leadId);
        } else {
          console.log("No leadId provided, fetching my leads...");
          await fetchMyLeads();
        }
        
        // If editing existing proposal, load the proposal data
        if (editProposalId) {
          console.log("Editing proposal ID:", editProposalId);
          // You would need to implement getProposalById function
          // loadProposalData(editProposalId);
        }
      } catch (error) {
        console.error("Initialization error:", error);
        toast.error("Failed to initialize data");
      } finally {
        setLoading(false);
      }
    };
    
    initializeData();
  }, [leadId, editProposalId]);

  // Fetch my leads using getMyLeads API
  const fetchMyLeads = async () => {
    try {
      setLeadsLoading(true);
      console.log("Fetching my leads...");
      
      const res = await getMyLeads();
      console.log("My Leads API Raw Response:", res);
      
      // ADD DEBUGGING LOGS
      console.log("Response type:", typeof res);
      console.log("Is array?", Array.isArray(res));
      if (res && typeof res === 'object') {
        console.log("Response keys:", Object.keys(res));
        console.log("Has 'data'?", 'data' in res);
        console.log("Has 'body'?", 'body' in res);
      }
      
      let leadsData = [];
     
      // Try different response structures
      if (Array.isArray(res)) {
        leadsData = res;
        console.log("Case 1: Response is array directly");
      } else if (res?.data && Array.isArray(res.data)) {
        leadsData = res.data;
        console.log("Case 2: Response.data is array");
      } else if (res?.body?.data && Array.isArray(res.body.data)) {
        leadsData = res.body.data;
        console.log("Case 3: Response.body.data is array");
      } else if (res?.body && Array.isArray(res.body)) {
        leadsData = res.body;
        console.log("Case 4: Response.body is array");
      } else if (res?.data && typeof res.data === 'object' && !Array.isArray(res.data)) {
        // If data is a single object
        leadsData = [res.data];
        console.log("Case 5: Response.data is single object");
      } else {
        console.log("Case 6: Could not parse response structure");
        console.log("Response:", JSON.stringify(res, null, 2));
      }
     
      console.log("Processed leads data:", leadsData);
      console.log("Number of leads:", leadsData.length);
      
      setLeads(leadsData);
     
      if (leadsData.length === 0) {
        console.warn("No leads found in the response");
        toast.error("No leads found");
      } else {
        console.log("Successfully loaded", leadsData.length, "leads");
      }
    } catch (err) {
      console.error("Error fetching my leads:", err);
      console.error("Error details:", err.response?.data || err.message || err);
      toast.error("Failed to load leads");
      setLeads([]);
    } finally {
      setLeadsLoading(false);
    }
  };

  // Fetch lead details - UPDATED FOR YOUR API RESPONSE STRUCTURE
  const fetchLeadDetails = async (leadId) => {
    try {
      setLoading(true);
      console.log("Fetching lead with ID:", leadId);
      
      if (!leadId || leadId === "undefined" || leadId === "null") {
        toast.error("No valid lead ID provided");
        setLoading(false);
        return;
      }
      
      const res = await getLeadById(leadId);
      console.log("Lead details API Response:", res);
      
      let leadData = null;
      
      // Handle your API response structure
      if (res?.body?.success === true && res.body.data) {
        // Your API returns: { success: true, data: { ...leadData } }
        leadData = res.body.data;
      } else if (res?.success === true && res.data) {
        // Alternative structure
        leadData = res.data;
      } else if (Array.isArray(res)) {
        leadData = res[0];
      } else if (res?.data) {
        leadData = res.data;
      } else if (res?.body) {
        leadData = res.body;
      } else {
        leadData = res;
      }
      
      console.log("Processed lead data:", leadData);
      
      if (leadData) {
        setSelectedLead(leadData);
        setFormData(prev => ({ 
          ...prev, 
          lead_id: leadId.toString() // Ensure it's a string for the form
        }));
        
        const customerName = leadData.customer?.customer_name || 
                           leadData.customer_name || 
                           `Lead #${leadData.id}`;
        console.log("Loaded lead successfully:", customerName);
        toast.success(`Loaded lead: ${customerName}`);
      } else {
        toast.error("Could not load lead details - response empty");
        console.error("Empty lead response:", res);
      }
    } catch (err) {
      console.error("Error fetching lead details:", err);
      console.error("Error details:", err.response?.data || err.message);
      toast.error(`Failed to load lead details: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Fetch buildings
  const fetchBuildings = async () => {
    try {
      console.log("Fetching buildings...");
      const res = await getBuildings();
      console.log("Buildings API Response:", res);
     
      let buildingsData = [];
     
      if (Array.isArray(res)) {
        buildingsData = res;
      } else if (res?.data) {
        buildingsData = Array.isArray(res.data) ? res.data : [];
      } else if (res?.body?.data) {
        buildingsData = Array.isArray(res.body.data) ? res.body.data : [];
      } else if (res?.body) {
        buildingsData = Array.isArray(res.body) ? res.body : [];
      }
     
      console.log("Processed buildings data:", buildingsData);
      setBuildings(buildingsData);
     
      if (buildingsData.length === 0) {
        toast.error("No buildings found");
      }
    } catch (err) {
      console.error("Error fetching buildings:", err);
      toast.error("Failed to load buildings");
      setBuildings([]);
    }
  };

  // When building is selected, fetch its floors
  const handleBuildingChange = async (e) => {
    const buildingId = e.target.value;
    const building = buildings.find(b => b.id == buildingId);
   
    setSelectedBuilding(building);
    setFormData(prev => ({
      ...prev,
      building_id: buildingId,
      floor_id: "",
      space_type_id: "",
      negotiated_price: "",
      requested_seats: "",
      price_per_seat: ""
    }));
    setSelectedFloor(null);
    setSelectedSpace(null);
    setFloors([]);
    setSpaces([]);
    setSpaceTypes([]);

    if (!buildingId) return;

    try {
      setLoading(true);
      const res = await getFloorsByBuilding(buildingId);
      console.log("Floors API Response:", res);
     
      let floorsData = [];
     
      if (Array.isArray(res)) {
        floorsData = res;
      } else if (res?.data) {
        floorsData = Array.isArray(res.data) ? res.data : [];
      } else if (res?.body?.data) {
        floorsData = Array.isArray(res.body.data) ? res.body.data : [];
      } else if (res?.body) {
        floorsData = Array.isArray(res.body) ? res.body : [];
      }
     
      console.log("Processed floors data:", floorsData);
      setFloors(floorsData);
     
      if (floorsData.length === 0) {
        toast.error("No floors found for this building");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to load floors");
    } finally {
      setLoading(false);
    }
  };

  // When floor is selected, fetch its spaces AND space types with assets
  const handleFloorChange = async (e) => {
    const floorId = e.target.value;
    const floor = floors.find(f => f.id == floorId);
   
    setSelectedFloor(floor);
    setFormData(prev => ({
      ...prev,
      floor_id: floorId,
      space_type_id: "",
      negotiated_price: "",
      requested_seats: "",
      price_per_seat: ""
    }));
    setSelectedSpace(null);
    setSpaces([]);
    setSpaceTypes([]);

    if (!floorId) return;

    try {
      setLoading(true);
      
      // Fetch space types with assets
      const spaceTypesRes = await getSpaceTypesWithAssetsByFloor(floorId);
      console.log("Space Types with Assets API Response:", spaceTypesRes);
      
      let spaceTypesData = [];
      
      // Handle the response structure for space types
      if (spaceTypesRes?.body?.space_types) {
        spaceTypesData = spaceTypesRes.body.space_types;
      } else if (spaceTypesRes?.body?.data) {
        spaceTypesData = spaceTypesRes.body.data;
      } else if (Array.isArray(spaceTypesRes?.body)) {
        spaceTypesData = spaceTypesRes.body;
      } else if (Array.isArray(spaceTypesRes?.data)) {
        spaceTypesData = spaceTypesRes.data;
      } else if (Array.isArray(spaceTypesRes)) {
        spaceTypesData = spaceTypesRes;
      }
      
      console.log("Processed space types data:", spaceTypesData);
      setSpaceTypes(spaceTypesData);
      
      // Also fetch spaces for backward compatibility
      const spacesRes = await getSpacesByBuilding(formData.building_id, floorId);
      console.log("Spaces API Response:", spacesRes);
     
      let spacesData = [];
     
      // Handle the new response structure
      if (spacesRes?.body?.floors && Array.isArray(spacesRes.body.floors)) {
        console.log("Found floors array in response:", spacesRes.body.floors);
        // Find the floor that matches our floorId
        const floorData = spacesRes.body.floors.find(f => f.floor_id == floorId || f.id == floorId);
        console.log("Found floor data:", floorData);
        if (floorData?.spaces) {
          spacesData = floorData.spaces;
        }
      } else if (spacesRes?.body?.data && Array.isArray(spacesRes.body.data)) {
        console.log("Found data array in response");
        const floorData = spacesRes.body.data.find(f => f.floor_id == floorId || f.id == floorId);
        if (floorData?.spaces) {
          spacesData = floorData.spaces;
        }
      } else if (Array.isArray(spacesRes?.body)) {
        console.log("Response body is array");
        const floorData = spacesRes.body.find(f => f.floor_id == floorId || f.id == floorId);
        if (floorData?.spaces) {
          spacesData = floorData.spaces;
        }
      } else if (Array.isArray(spacesRes?.data)) {
        console.log("Response data is array");
        const floorData = spacesRes.data.find(f => f.floor_id == floorId || f.id == floorId);
        if (floorData?.spaces) {
          spacesData = floorData.spaces;
        }
      } else if (Array.isArray(spacesRes)) {
        console.log("Response is array");
        if (spacesRes[0]?.spaces) {
          const floorData = spacesRes.find(f => f.floor_id == floorId || f.id == floorId);
          spacesData = floorData?.spaces || [];
        } else {
          spacesData = spacesRes;
        }
      }
     
      console.log("Processed spaces data:", spacesData);
      setSpaces(spacesData);
     
      if (spaceTypesData.length === 0 && formData.pricing_mode === 'floor_based') {
        toast.error("No space types available on this floor");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to load floor data");
    } finally {
      setLoading(false);
    }
  };

  // Handle space type selection
  const handleSpaceTypeChange = (spaceTypeId) => {
    const spaceType = spaceTypes.find(s => s.space_type_id == spaceTypeId);
   
    setSelectedSpace(spaceType);
    setFormData(prev => ({ ...prev, space_type_id: spaceTypeId }));
    console.log("Selected space type:", spaceType);
    
    // Auto-fill the negotiated price with the space type's price
    if (spaceType && spaceType.price_per_month) {
      setFormData(prev => ({ 
        ...prev, 
        space_type_id: spaceTypeId,
        negotiated_price: spaceType.price_per_month 
      }));
    }
  };

  // Handle pricing mode change
  const handlePricingModeChange = (mode) => {
    setFormData(prev => ({
      ...prev,
      pricing_mode: mode,
      space_type_id: "",
      negotiated_price: "",
      requested_seats: "",
      price_per_seat: ""
    }));
    setSelectedSpace(null);
    setErrors(prev => ({...prev, pricing_mode: undefined}));
  };

  // Render amenity icons
  const renderAmenityIcon = (amenity) => {
    const amenityLower = amenity.toLowerCase();
    
    if (amenityLower.includes('wifi')) {
      return <Wifi className="text-blue-500" size={14} />;
    } else if (amenityLower.includes('water')) {
      return <Droplets className="text-blue-400" size={14} />;
    } else if (amenityLower.includes('electricity') || amenityLower.includes('power')) {
      return <Monitor className="text-yellow-500" size={14} />;
    } else if (amenityLower.includes('seat') || amenityLower.includes('chair')) {
      return <Coffee className="text-gray-500" size={14} />;
    } else if (amenityLower.includes('projector')) {
      return <Monitor className="text-purple-500" size={14} />;
    }
    return <CheckSquare className="text-green-500" size={14} />;
  };

  // --------------------------------------------------
  // Navigation between steps
  // --------------------------------------------------
  const nextStep = () => {
    const validationErrors = validateCurrentStep();
    if (Object.keys(validationErrors).length === 0) {
      setErrors({});
      if (step < 5) {
        setStep(step + 1);
      }
    } else {
      setErrors(validationErrors);
      Object.values(validationErrors).forEach(error => {
        toast.error(error);
      });
    }
  };

  const prevStep = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  // Validate current step
  const validateCurrentStep = () => {
    const newErrors = {};
   
    switch (step) {
      case 1:
        if (!formData.lead_id) {
          newErrors.lead_id = "Please select a lead";
        }
        break;
       
      case 2:
        if (!formData.pricing_mode) {
          newErrors.pricing_mode = "Please select pricing mode";
        }
        break;
       
      case 3:
        if (!formData.building_id) {
          newErrors.building_id = "Please select a building";
        }
        break;
       
      case 4:
        if (!formData.floor_id) {
          newErrors.floor_id = "Please select a floor";
        }
       
        if (formData.pricing_mode === 'floor_based') {
          if (!formData.space_type_id) {
            newErrors.space_type_id = "Please select a space type";
          }
          if (!formData.negotiated_price) {
            newErrors.negotiated_price = "Please enter price";
          }
        } else if (formData.pricing_mode === 'seat_based') {
          if (!formData.requested_seats) {
            newErrors.requested_seats = "Please enter number of seats";
          }
          if (!formData.price_per_seat) {
            newErrors.price_per_seat = "Please enter price per seat";
          }
        }
        if (!formData.duration_days) {
          newErrors.duration_days = "Please enter duration in days";
        }
        break;
       
      default:
        break;
    }
   
    return newErrors;
  };

  // Validate all required fields before submission
  const validateAll = () => {
    const newErrors = {};
   
    if (!formData.pricing_mode) {
      newErrors.pricing_mode = "Pricing mode is required";
    }
    if (!formData.building_id) {
      newErrors.building_id = "Building is required";
    }
    if (!formData.floor_id) {
      newErrors.floor_id = "Floor is required";
    }
    if (!formData.duration_days) {
      newErrors.duration_days = "Duration is required";
    }
   
    return newErrors;
  };

  // --------------------------------------------------
  // Form Submit (Create / Update)
  // --------------------------------------------------
// --------------------------------------------------
// Form Submit (Create / Update)
// --------------------------------------------------

const getCurrentUserId = () => {
  try {
    // Try to get user from localStorage
    const userStr = localStorage.getItem('user') || sessionStorage.getItem('user');
    if (userStr) {
      const user = JSON.parse(userStr);
      return user.id;
    }
    
    // Try to get from auth token if stored differently
    const token = localStorage.getItem('token');
    if (token) {
      // If you store user ID separately
      const userId = localStorage.getItem('userId');
      if (userId) return parseInt(userId);
    }
    
    // Default fallback
    return 1; // Admin user ID
  } catch (error) {
    console.error('Error getting current user:', error);
    return 1; // Default fallback
  }
};


// --------------------------------------------------
// Form Submit (Create / Update)
// --------------------------------------------------
const handleSubmit = async (e) => {
  e.preventDefault();
 
  const validationErrors = validateAll();
  if (Object.keys(validationErrors).length > 0) {
    setErrors(validationErrors);
    Object.values(validationErrors).forEach(error => {
      toast.error(error);
    });
    return;
  }

  setSubmitting(true);
  setErrors({});
 
  try {
    // Get current user ID
    const currentUserId = getCurrentUserId(); // Call the function
    
    // Prepare data for API - including all required fields
    const submitData = {
      lead_id: parseInt(formData.lead_id),
      pricing_mode: formData.pricing_mode,
      building_id: parseInt(formData.building_id),
      floor_id: parseInt(formData.floor_id),
      duration_days: parseInt(formData.duration_days),
      lock_in_days: parseInt(formData.lock_in_days) || 0,
      security_deposit: parseFloat(formData.security_deposit) || 0,
      discount_percent: parseFloat(formData.discount_percent) || 0,
      description: formData.description || "",
      notes: formData.notes || "",
      status: "Draft", // Add status field
      assigned_to: currentUserId, // Add assigned_to field
      customer_id: selectedLead?.customer?.id || selectedLead?.customer_id || null,
      security_deposit_status: "pending",
      security_deposit_paid: 0,
      seat_count: 1, // Default value
      area_sqft: "900.00" // Default value or calculate if you have it
    };

    // Add pricing mode specific fields
    if (formData.pricing_mode === 'floor_based') {
      const selectedSpaceType = spaceTypes.find(s => s.space_type_id == formData.space_type_id);
      submitData.space_type_id = parseInt(formData.space_type_id);
      submitData.negotiated_price = parseFloat(formData.negotiated_price) || 0;
      submitData.original_price = selectedSpaceType?.price_per_month || submitData.negotiated_price;
      submitData.space_name = selectedSpaceType?.space_type_name ? 
                             `${selectedSpaceType.space_type_name} (${formData.duration_days} days)` : 
                             "Space";
      
      // Calculate total contract value
      const totalMonths = parseInt(formData.duration_days) / 30;
      const discountedMonthly = submitData.negotiated_price - (submitData.negotiated_price * (submitData.discount_percent / 100));
      submitData.total_contract_value = discountedMonthly * totalMonths;
    } else if (formData.pricing_mode === 'seat_based') {
      submitData.requested_seats = parseInt(formData.requested_seats) || 0;
      submitData.price_per_seat = parseFloat(formData.price_per_seat) || 0;
      
      // Calculate original and negotiated prices for seat based
      const originalMonthly = submitData.requested_seats * submitData.price_per_seat;
      const discountedMonthly = originalMonthly - (originalMonthly * (submitData.discount_percent / 100));
      const totalMonths = parseInt(formData.duration_days) / 30;
      
      submitData.original_price = originalMonthly;
      submitData.negotiated_price = discountedMonthly;
      submitData.total_contract_value = discountedMonthly * totalMonths;
      submitData.space_name = `${submitData.requested_seats} Seats (${formData.duration_days} days)`;
    }

    console.log("Submitting proposal data:", JSON.stringify(submitData, null, 2));

    let response;
    if (editProposalId) {
      // For update: updateProposal(proposalId, data)
      response = await updateProposal(editProposalId, submitData);
      
      // Show success toast
      toast.success(
        <div>
          <div className="font-semibold">✅ Proposal Updated Successfully!</div>
          <div className="text-sm mt-1">
            Proposal has been updated
            {selectedLead && (
              <div className="mt-1">For: {selectedLead.customer?.customer_name || selectedLead.customer_name}</div>
            )}
          </div>
        </div>,
        {
          duration: 5000,
          position: 'top-right',
          style: {
            background: '#10B981',
            color: 'white',
            borderRadius: '8px',
            padding: '12px 16px',
            fontSize: '14px'
          }
        }
      );
    } else {
      // For create: createProposal(leadId, data)
      response = await createProposal(formData.lead_id, submitData);
      
      if (response) {
        // Calculate total value for the toast message
        const totalCalculation = calculateTotalValue();
        const totalValue = totalCalculation?.totalValue.toFixed(2) || '0.00';
        const customerName = selectedLead?.customer?.customer_name || selectedLead?.customer_name || 'Customer';
        
        // Show success toast with proposal details
        toast.success(
          <div>
            <div className="font-semibold">🎉 Proposal Created Successfully!</div>
            <div className="text-sm mt-1">
              <div>Total Value: <span className="font-bold">₹{totalValue}</span></div>
              <div className="mt-1">For: <span className="font-medium">{customerName}</span></div>
              <div className="mt-1 text-xs opacity-90">Proposal ID: {response?.data?.id || 'Created'}</div>
            </div>
          </div>,
          {
            duration: 6000, // 6 seconds
            position: 'top-right',
            style: {
              background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
              color: 'white',
              borderRadius: '10px',
              padding: '14px 18px',
              fontSize: '14px',
              boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)'
            },
            icon: '✅'
          }
        );
        
        // Reset form if creating new
        if (!leadId) {
          setFormData({
            lead_id: "",
            pricing_mode: "",
            building_id: "",
            floor_id: "",
            space_type_id: "",
            negotiated_price: "",
            notes: "",
            description: "",
            discount_percent: 0,
            duration_days: "",
            lock_in_days: "",
            security_deposit: "",
            requested_seats: "",
            price_per_seat: "",
          });
          setSelectedBuilding(null);
          setSelectedFloor(null);
          setSelectedSpace(null);
          setSelectedLead(null);
          setSpaces([]);
          setFloors([]);
          setSpaceTypes([]);
          setStep(1);
        }
      }
    }
   
  } catch (err) {
    console.error("Submit error:", err);
    
    // Parse the error message for better user feedback
    let errorMessage = "Error saving proposal";
    if (err.message) {
      if (err.message.includes("assigned_to")) {
        errorMessage = "Please ensure you are logged in and assigned to this proposal";
      } else if (err.message.includes("SQLSTATE")) {
        errorMessage = "Database error. Please check all required fields are filled";
      } else {
        errorMessage = err.message;
      }
    }
    
    if (err.response?.data?.message) {
      errorMessage = err.response.data.message;
    }
    
    // Show error toast
    toast.error(
      <div>
        <div className="font-semibold">❌ Failed to Save Proposal</div>
        <div className="text-sm mt-1">{errorMessage}</div>
      </div>,
      {
        duration: 5000,
        position: 'top-right',
        style: {
          background: '#EF4444',
          color: 'white',
          borderRadius: '8px',
          padding: '12px 16px',
          fontSize: '14px'
        }
      }
    );
   
    if (err.response?.data?.errors) {
      setErrors(err.response.data.errors);
    }
  } finally {
    setSubmitting(false);
  }
};

  const handleSend = async () => {
    try {
      await sendProposal(editProposalId);
      toast.success("Proposal sent to customer!", {
        duration: 4000,
        position: 'top-right'
      });
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send proposal", {
        duration: 4000,
        position: 'top-right'
      });
    }
  };

  // Record security deposit payment


  // --------------------------------------------------
  // Render Components
  // --------------------------------------------------
  const renderStepIndicator = () => (
    <div className="flex items-center justify-center mb-6">
      {[1, 2, 3, 4, 5].map((stepNum) => (
        <React.Fragment key={stepNum}>
          <div className="flex flex-col items-center">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center mb-1 border-2 transition-all duration-200 ${
              stepNum < step
                ? 'bg-green-500 border-green-500 text-white'
                : stepNum === step
                ? 'bg-orange-500 border-orange-500 text-white shadow'
                : 'bg-white border-gray-300 text-gray-400'
            }`}>
              {stepNum < step ? (
                <CheckCircle size={14} />
              ) : (
                <span className="font-bold text-sm">{stepNum}</span>
              )}
            </div>
            <span className={`text-xs font-medium transition-all duration-200 ${
              stepNum <= step ? 'text-gray-800' : 'text-gray-400'
            }`}>
              {stepNum === 1 && "Lead"}
              {stepNum === 2 && "Pricing"}
              {stepNum === 3 && "Building"}
              {stepNum === 4 && "Details"}
              {stepNum === 5 && "Review"}
            </span>
          </div>
          {stepNum < 5 && (
            <div className={`w-10 h-1 mx-1 transition-all duration-200 ${
              stepNum < step ? 'bg-green-500' : 'bg-gray-300'
            }`}></div>
          )}
        </React.Fragment>
      ))}
    </div>
  );

  const renderLeadDetails = () => {
    if (!selectedLead) return null;

    const customerName = selectedLead.customer?.customer_name || selectedLead.customer_name || 'Unknown Customer';
    const contactEmail = selectedLead.contact_person_email || selectedLead.customer_email || 'N/A';
    const contactPhone = selectedLead.contact_person_phone || selectedLead.contact_number || 'N/A';
    const contactPerson = selectedLead.contact_person_name || customerName;

    return (
      <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg p-4 mb-4 border border-blue-200">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-gray-800 text-sm flex items-center">
            <Users className="mr-2" size={16} />
            Lead Information
          </h3>
          <span className="text-xs bg-blue-200 text-blue-800 px-2 py-1 rounded font-medium">
            ID: {selectedLead.id}
          </span>
        </div>
       
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <p className="text-gray-600 font-medium mb-1">Customer Name</p>
            <p className="font-semibold text-gray-800 truncate">{customerName}</p>
          </div>
         
          <div>
            <p className="text-gray-600 font-medium mb-1">Contact Person</p>
            <p className="font-semibold text-gray-800 truncate">{contactPerson}</p>
          </div>
         
          <div className="col-span-2">
            <div className="flex items-center mb-1">
              <Mail className="text-gray-400 mr-2" size={12} />
              <span className="text-gray-700">{contactEmail}</span>
            </div>
            <div className="flex items-center">
              <Phone className="text-gray-400 mr-2" size={12} />
              <span className="text-gray-700">{contactPhone}</span>
            </div>
          </div>
          
          <div className="col-span-2 mt-2 pt-2 border-t border-blue-200">
            <div className="flex flex-wrap gap-2">
              <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">
                Status: {selectedLead.lead_status || 'N/A'}
              </span>
              <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded">
                Source: {selectedLead.lead_source || 'N/A'}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderStep1 = () => {
    return (
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2 flex items-center">
            <User className="mr-2 text-orange-500" size={18} />
            Select Lead
          </h3>
          <p className="text-gray-600 text-sm mb-4">Choose a lead to create a proposal for</p>
        </div>
       
        <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
          {!leadId ? (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Choose a Lead</label>
              {leadsLoading ? (
                <div className="flex items-center justify-center p-6">
                  <Loader className="animate-spin mr-2 text-orange-500" size={16} />
                  <span className="text-gray-600 text-sm">Loading leads...</span>
                </div>
              ) : (
                <>
                  <select
                    className={`w-full p-2.5 text-sm border rounded-lg focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition-all ${
                      errors.lead_id ? 'border-red-500' : 'border-gray-300'
                    }`}
                    value={formData.lead_id}
                    onChange={(e) => {
                      const selectedLeadId = e.target.value;
                      console.log("Lead selected:", selectedLeadId);
                      setFormData({...formData, lead_id: selectedLeadId});
                      setErrors(prev => ({...prev, lead_id: undefined}));
                      if (selectedLeadId) {
                        fetchLeadDetails(selectedLeadId);
                      } else {
                        setSelectedLead(null);
                      }
                    }}
                    required
                  >
                    <option value="">-- Select a Lead --</option>
                    {leads.length > 0 ? (
                      leads.map((lead) => {
                        const customerName = lead.customer?.customer_name || lead.customer_name || `Lead #${lead.id}`;
                        const email = lead.contact_person_email || lead.customer_email || 'No email';
                        return (
                          <option key={lead.id} value={lead.id}>
                            {customerName} - {email}
                          </option>
                        );
                      })
                    ) : (
                      <option value="" disabled>No leads available</option>
                    )}
                  </select>
                  {errors.lead_id && (
                    <p className="mt-1 text-xs text-red-600 flex items-center">
                      <AlertCircle size={12} className="mr-1" />
                      {errors.lead_id}
                    </p>
                  )}
                  <div className="flex justify-between items-center mt-2">
                    <span className="text-xs text-gray-500">
                      {leads.length} leads available
                    </span>
                    <button 
                      type="button" 
                      onClick={fetchMyLeads}
                      className="text-xs text-orange-500 hover:text-orange-600 font-medium"
                    >
                      Refresh
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg p-3 border border-blue-200">
                <p className="text-gray-700 text-sm">
                  Creating proposal for <span className="font-semibold">Lead ID: {leadId}</span>
                </p>
              </div>
              
              {/* Show loading or lead details */}
              {loading ? (
                <div className="flex items-center justify-center p-4">
                  <Loader className="animate-spin mr-2 text-orange-500" size={16} />
                  <span className="text-gray-600 text-sm">Loading lead details...</span>
                </div>
              ) : selectedLead ? (
                renderLeadDetails()
              ) : (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                  <p className="text-yellow-600 text-sm flex items-center">
                    <AlertCircle size={14} className="mr-2" />
                    No lead loaded. Please check if lead ID is correct: {leadId}
                  </p>
                  <button
                    onClick={() => fetchLeadDetails(leadId)}
                    className="mt-2 px-3 py-1 bg-orange-500 text-white text-xs rounded hover:bg-orange-600 transition-colors"
                  >
                    Retry Loading Lead
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
       
        {selectedLead && renderLeadDetails()}
       
        <div className="flex justify-end pt-4">
          <button
            type="button"
            onClick={nextStep}
            disabled={!formData.lead_id || !selectedLead}
            className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center transition-all ${
              !formData.lead_id || !selectedLead
                ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                : 'bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white shadow hover:shadow-md'
            }`}
          >
            Continue
            <ChevronRight className="ml-2" size={16} />
          </button>
        </div>
      </div>
    );
  };

  const renderStep2 = () => (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold text-gray-800 mb-2 flex items-center">
          <CreditCard className="mr-2 text-orange-500" size={18} />
          Pricing Mode
        </h3>
        <p className="text-gray-600 text-sm mb-4">Select how you want to price this proposal</p>
      </div>
     
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div
          className={`cursor-pointer rounded-lg border-2 p-4 transition-all hover:shadow ${
            formData.pricing_mode === 'floor_based'
              ? 'border-orange-500 bg-gradient-to-r from-orange-50 to-orange-100 shadow'
              : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
          } ${errors.pricing_mode ? 'border-red-500' : ''}`}
          onClick={() => handlePricingModeChange('floor_based')}
        >
          <div className="flex items-center mb-3">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center mr-3 ${
              formData.pricing_mode === 'floor_based' ? 'bg-orange-100' : 'bg-gray-100'
            }`}>
              <Home className={`${formData.pricing_mode === 'floor_based' ? 'text-orange-600' : 'text-gray-600'}`} size={18} />
            </div>
            <div>
              <h4 className="font-semibold text-gray-800">Floor Based</h4>
              <p className="text-gray-600 text-xs mt-1">Rent entire floor or specific space</p>
            </div>
          </div>
          <ul className="space-y-1 text-xs text-gray-700">
            <li className="flex items-center">
              <Check size={12} className="text-green-500 mr-2" />
              Fixed monthly pricing
            </li>
            <li className="flex items-center">
              <Check size={12} className="text-green-500 mr-2" />
              Specific space selection
            </li>
          </ul>
        </div>
       
        <div
          className={`cursor-pointer rounded-lg border-2 p-4 transition-all hover:shadow ${
            formData.pricing_mode === 'seat_based'
              ? 'border-orange-500 bg-gradient-to-r from-orange-50 to-orange-100 shadow'
              : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
          } ${errors.pricing_mode ? 'border-red-500' : ''}`}
          onClick={() => handlePricingModeChange('seat_based')}
        >
          <div className="flex items-center mb-3">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center mr-3 ${
              formData.pricing_mode === 'seat_based' ? 'bg-orange-100' : 'bg-gray-100'
            }`}>
              <Users className={`${formData.pricing_mode === 'seat_based' ? 'text-orange-600' : 'text-gray-600'}`} size={18} />
            </div>
            <div>
              <h4 className="font-semibold text-gray-800">Seat Based</h4>
              <p className="text-gray-600 text-xs mt-1">Pricing based on number of seats</p>
            </div>
          </div>
          <ul className="space-y-1 text-xs text-gray-700">
            <li className="flex items-center">
              <Check size={12} className="text-green-500 mr-2" />
              Pay per seat
            </li>
            <li className="flex items-center">
              <Check size={12} className="text-green-500 mr-2" />
              Flexible scaling
            </li>
          </ul>
        </div>
      </div>
     
      {errors.pricing_mode && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <p className="text-red-600 text-sm flex items-center">
            <AlertCircle size={14} className="mr-2" />
            {errors.pricing_mode}
          </p>
        </div>
      )}
     
      <div className="flex justify-between pt-4">
        <button
          type="button"
          onClick={prevStep}
          className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 text-sm font-medium hover:bg-gray-50 transition-all flex items-center"
        >
          <ChevronLeft className="mr-2" size={16} />
          Back
        </button>
        <button
          type="button"
          onClick={nextStep}
          className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center transition-all ${
            !formData.pricing_mode
              ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
              : 'bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white shadow hover:shadow-md'
          }`}
        >
          Continue
          <ChevronRight className="ml-2" size={16} />
        </button>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold text-gray-800 mb-2 flex items-center">
          <Building className="mr-2 text-orange-500" size={18} />
          Select Property
        </h3>
        <p className="text-gray-600 text-sm mb-4">Choose the building for your proposal</p>
      </div>
     
      <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
        <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
          <Building className="mr-2" size={16} />
          Select Building
        </label>
        {loading && !buildings.length ? (
          <div className="flex items-center justify-center p-4">
            <Loader className="animate-spin mr-2 text-orange-500" size={16} />
            <span className="text-gray-600 text-sm">Loading buildings...</span>
          </div>
        ) : (
          <>
            <select
              className={`w-full p-2.5 text-sm border rounded-lg focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition-all ${
                errors.building_id ? 'border-red-500' : 'border-gray-300'
              }`}
              value={formData.building_id}
              onChange={(e) => {
                handleBuildingChange(e);
                setErrors(prev => ({...prev, building_id: undefined}));
              }}
              required
            >
              <option value="">-- Select a Building --</option>
              {buildings.map((building) => (
                <option key={building.id} value={building.id}>
                  {building.name} • {building.address || building.location || 'No address'}
                </option>
              ))}
            </select>
            {errors.building_id && (
              <p className="mt-1 text-xs text-red-600 flex items-center">
                <AlertCircle size={12} className="mr-1" />
                {errors.building_id}
              </p>
            )}
            <div className="mt-2">
              <span className="text-xs text-gray-500">
                {buildings.length} buildings available
              </span>
            </div>
          </>
        )}
      </div>
     
      {selectedBuilding && (
        <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg p-3 border border-blue-200 shadow-sm">
          <div className="flex items-center mb-2">
            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center mr-3">
              <Building className="text-blue-600" size={14} />
            </div>
            <div>
              <h4 className="font-semibold text-gray-800 text-sm">{selectedBuilding.name}</h4>
              <p className="text-gray-600 text-xs mt-1">{selectedBuilding.address}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {selectedBuilding.total_floors && (
              <div className="bg-white rounded p-2 border border-gray-100">
                <p className="text-xs text-gray-500 font-medium mb-1">Total Floors</p>
                <p className="font-bold text-gray-800 text-sm">{selectedBuilding.total_floors}</p>
              </div>
            )}
            {selectedBuilding.total_spaces && (
              <div className="bg-white rounded p-2 border border-gray-100">
                <p className="text-xs text-gray-500 font-medium mb-1">Total Spaces</p>
                <p className="font-bold text-gray-800 text-sm">{selectedBuilding.total_spaces}</p>
              </div>
            )}
          </div>
        </div>
      )}
     
      <div className="flex justify-between pt-4">
        <button
          type="button"
          onClick={prevStep}
          className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 text-sm font-medium hover:bg-gray-50 transition-all flex items-center"
        >
          <ChevronLeft className="mr-2" size={16} />
          Back
        </button>
        <button
          type="button"
          onClick={nextStep}
          disabled={!formData.building_id}
          className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center transition-all ${
            !formData.building_id
              ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
              : 'bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white shadow hover:shadow-md'
          }`}
        >
          Continue
          <ChevronRight className="ml-2" size={16} />
        </button>
      </div>
    </div>
  );

  const renderStep4 = () => {
    const isFloorBased = formData.pricing_mode === 'floor_based';
    const isSeatBased = formData.pricing_mode === 'seat_based';
   
    return (
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2 flex items-center">
            <Layers className="mr-2 text-orange-500" size={18} />
            Proposal Details
          </h3>
          <p className="text-gray-600 text-sm mb-4">Configure the specifics of your proposal</p>
        </div>
       
        {/* Floor Selection */}
        <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
          <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
            <Layers className="mr-2" size={16} />
            Select Floor
          </label>
          <select
            className={`w-full p-2.5 text-sm border rounded-lg focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition-all ${
              errors.floor_id ? 'border-red-500' : 'border-gray-300'
            }`}
            value={formData.floor_id}
            onChange={(e) => {
              handleFloorChange(e);
              setErrors(prev => ({...prev, floor_id: undefined}));
            }}
            required
            disabled={!floors.length || loading}
          >
            <option value="">-- Select Floor --</option>
            {floors.map((floor) => (
              <option key={floor.id} value={floor.id}>
                Floor {floor.floor_number || floor.floor_id} • {floor.floor_name || 'No name'}
              </option>
            ))}
          </select>
          {errors.floor_id && (
            <p className="mt-1 text-xs text-red-600 flex items-center">
              <AlertCircle size={12} className="mr-1" />
              {errors.floor_id}
            </p>
          )}
        </div>
       
        {selectedFloor && (
          <div className="bg-gradient-to-r from-green-50 to-green-100 rounded-lg p-3 border border-green-200 shadow-sm">
            <div className="flex items-center mb-2">
              <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center mr-3">
                <Layers className="text-green-600" size={14} />
              </div>
              <div>
                <h4 className="font-semibold text-gray-800 text-sm">
                  Floor {selectedFloor.floor_number || selectedFloor.floor_id}
                  {selectedFloor.floor_name && ` • ${selectedFloor.floor_name}`}
                </h4>
                {selectedFloor.total_spaces && (
                  <p className="text-gray-600 text-xs mt-1">
                    {selectedFloor.total_spaces} spaces available
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
       
        {/* Available Space Types Section (Matching your design) */}
        {isFloorBased && formData.floor_id && spaceTypes.length > 0 && (
          <div className="mt-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              <Package className="mr-2 text-orange-500" size={18} />
              Available Space Types
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {spaceTypes.map((spaceType) => {
                const isSelected = formData.space_type_id == spaceType.space_type_id;
                const isAvailable = spaceType.available_quantity > 0;
                const badgeColor = spaceType.badge_color === 'danger' ? 'bg-red-100 text-red-800' :
                                 spaceType.badge_color === 'success' ? 'bg-green-100 text-green-800' :
                                 'bg-blue-100 text-blue-800';
                
                return (
                  <div 
                    key={spaceType.space_type_id}
                    className={`cursor-pointer rounded-xl border-2 transition-all duration-200 hover:shadow-md ${
                      isSelected 
                        ? 'border-orange-500 bg-gradient-to-r from-orange-50 to-orange-100 shadow' 
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                    onClick={() => isAvailable && handleSpaceTypeChange(spaceType.space_type_id)}
                  >
                    <div className="p-4">
                      {/* Header with name and badge */}
                      <div className="flex justify-between items-start mb-3">
                        <h4 className="font-semibold text-gray-800 text-sm">
                          {spaceType.space_type_name}
                        </h4>
                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${badgeColor}`}>
                          {spaceType.badge || (isAvailable ? 'Available' : 'Sold Out')}
                        </span>
                      </div>
                      
                      {/* Price Section */}
                      <div className="mb-4">
                        <div className="flex items-center text-gray-600 text-sm mb-1">
                          <IndianRupee className="mr-1" size={12} />
                          <span className="font-medium">Price/Month:</span>
                        </div>
                        <div className="text-lg font-bold text-gray-800">
                          ₹{parseFloat(spaceType.price_per_month || 0).toLocaleString()}
                        </div>
                      </div>
                      
                      {/* Availability */}
                      <div className="grid grid-cols-2 gap-2 mb-4 text-xs">
                        <div className="bg-gray-50 rounded p-2 text-center">
                          <div className="text-gray-600 font-medium mb-1">Total</div>
                          <div className="font-bold text-gray-800">{spaceType.total_quantity || 0}</div>
                        </div>
                        <div className={`rounded p-2 text-center ${
                          isAvailable ? 'bg-green-50' : 'bg-red-50'
                        }`}>
                          <div className={`font-medium mb-1 ${
                            isAvailable ? 'text-green-700' : 'text-red-700'
                          }`}>
                            Available
                          </div>
                          <div className={`font-bold ${isAvailable ? 'text-green-800' : 'text-red-800'}`}>
                            {spaceType.available_quantity || 0}
                          </div>
                        </div>
                      </div>
                      
                      {/* Amenities */}
                      {spaceType.amenities && spaceType.amenities.length > 0 && (
                        <div className="mb-4">
                          <div className="text-xs text-gray-600 font-medium mb-2 flex items-center">
                            <Star className="mr-1" size={10} />
                            Amenities:
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {spaceType.amenities.slice(0, 3).map((amenity, index) => (
                              <div 
                                key={index} 
                                className="flex items-center bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded"
                              >
                                {renderAmenityIcon(amenity)}
                                <span className="ml-1">{amenity}</span>
                              </div>
                            ))}
                            {spaceType.amenities.length > 3 && (
                              <div className="text-xs text-gray-500 px-2 py-1">
                                +{spaceType.amenities.length - 3} more
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                      
                      {/* Selection Indicator */}
                      <div className="flex justify-between items-center pt-3 border-t border-gray-200">
                        {isSelected ? (
                          <div className="flex items-center text-green-600 text-sm font-medium">
                            <CheckCircle className="mr-1" size={14} />
                            Selected
                          </div>
                        ) : (
                          <div className="text-xs text-gray-500">
                            {isAvailable ? 'Click to select' : 'Not Available'}
                          </div>
                        )}
                        
                        <button
                          className={`text-xs px-3 py-1 rounded ${
                            isSelected
                              ? 'bg-orange-100 text-orange-700 font-medium'
                              : isAvailable
                              ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                              : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                          }`}
                          disabled={!isAvailable}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isAvailable) {
                              handleSpaceTypeChange(spaceType.space_type_id);
                            }
                          }}
                        >
                          {isSelected ? 'Selected' : 'Select'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
       
        {/* Conditional Fields based on Pricing Mode */}
        {isFloorBased && formData.space_type_id && (
          <div className="space-y-4 mt-6">
            {/* Floor Based Pricing Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                  <IndianRupee className="mr-2" size={14} />
                  Monthly Price (₹)
                </label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                    ₹
                  </div>
                  <input
                    type="number"
                    className={`w-full p-2.5 pl-8 text-sm border rounded-lg focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition-all ${
                      errors.negotiated_price ? 'border-red-500' : 'border-gray-300'
                    }`}
                    value={formData.negotiated_price}
                    onChange={(e) => {
                      setFormData({ ...formData, negotiated_price: e.target.value });
                      setErrors(prev => ({...prev, negotiated_price: undefined}));
                    }}
                    placeholder="e.g., 150000"
                    required
                    min="0"
                    step="1000"
                  />
                </div>
                {errors.negotiated_price && (
                  <p className="mt-1 text-xs text-red-600 flex items-center">
                    <AlertCircle size={12} className="mr-1" />
                    {errors.negotiated_price}
                  </p>
                )}
              </div>
             
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                  <Calendar className="mr-2" size={14} />
                  Duration (days)
                </label>
                <input
                  type="number"
                  className={`w-full p-2.5 text-sm border rounded-lg focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition-all ${
                    errors.duration_days ? 'border-red-500' : 'border-gray-300'
                  }`}
                  value={formData.duration_days}
                  onChange={(e) => {
                    setFormData({ ...formData, duration_days: e.target.value });
                    setErrors(prev => ({...prev, duration_duration_days: undefined}));
                  }}
                  placeholder="e.g., 180"
                  required
                  min="30"
                />
                {errors.duration_days && (
                  <p className="mt-1 text-xs text-red-600 flex items-center">
                    <AlertCircle size={12} className="mr-1" />
                    {errors.duration_days}
                  </p>
                )}
              </div>
            </div>
           
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Lock-in Period (days)
                </label>
                <input
                  type="number"
                  className="w-full p-2.5 text-sm border border-gray-300 rounded-lg focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition-all"
                  value={formData.lock_in_days}
                  onChange={(e) => setFormData({ ...formData, lock_in_days: e.target.value })}
                  placeholder="e.g., 90"
                  min="0"
                />
              </div>
             
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                  <Percent className="mr-2" size={14} />
                  Discount (%)
                </label>
                <input
                  type="number"
                  className="w-full p-2.5 text-sm border border-gray-300 rounded-lg focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition-all"
                  value={formData.discount_percent}
                  onChange={(e) => setFormData({ ...formData, discount_percent: e.target.value })}
                  placeholder="e.g., 5"
                  min="0"
                  max="100"
                />
              </div>
             
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                  <Shield className="mr-2" size={14} />
                  Security Deposit (₹)
                </label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                    ₹
                  </div>
                  <input
                    type="number"
                    className="w-full p-2.5 pl-8 text-sm border border-gray-300 rounded-lg focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition-all"
                    value={formData.security_deposit}
                    onChange={(e) => setFormData({ ...formData, security_deposit: e.target.value })}
                    placeholder="e.g., 150000"
                    min="0"
                    step="1000"
                  />
                </div>
              </div>
            </div>
           
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                <FileText className="mr-2" size={14} />
                Description
              </label>
              <textarea
                className="w-full p-2.5 text-sm border border-gray-300 rounded-lg focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition-all"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe the proposal terms, conditions, or special requirements..."
                rows="3"
              />
            </div>
          </div>
        )}
       
        {isSeatBased && formData.floor_id && (
          <div className="space-y-4">
            {/* Seat Based Pricing Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                  <Users className="mr-2" size={14} />
                  Requested Seats
                </label>
                <input
                  type="number"
                  className={`w-full p-2.5 text-sm border rounded-lg focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition-all ${
                    errors.requested_seats ? 'border-red-500' : 'border-gray-300'
                  }`}
                  value={formData.requested_seats}
                  onChange={(e) => {
                    setFormData({ ...formData, requested_seats: e.target.value });
                    setErrors(prev => ({...prev, requested_seats: undefined}));
                  }}
                  placeholder="e.g., 15"
                  required
                  min="1"
                />
                {errors.requested_seats && (
                  <p className="mt-1 text-xs text-red-600 flex items-center">
                    <AlertCircle size={12} className="mr-1" />
                    {errors.requested_seats}
                  </p>
                )}
              </div>
             
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                  <IndianRupee className="mr-2" size={14} />
                  Price per Seat (₹/month)
                </label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                    ₹
                  </div>
                  <input
                    type="number"
                    className={`w-full p-2.5 pl-8 text-sm border rounded-lg focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition-all ${
                      errors.price_per_seat ? 'border-red-500' : 'border-gray-300'
                    }`}
                    value={formData.price_per_seat}
                    onChange={(e) => {
                      setFormData({ ...formData, price_per_seat: e.target.value });
                      setErrors(prev => ({...prev, price_per_seat: undefined}));
                    }}
                    placeholder="e.g., 500"
                    required
                    min="0"
                    step="10"
                  />
                </div>
                {errors.price_per_seat && (
                  <p className="mt-1 text-xs text-red-600 flex items-center">
                    <AlertCircle size={12} className="mr-1" />
                    {errors.price_per_seat}
                  </p>
                )}
              </div>
            </div>
           
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                  <Calendar className="mr-2" size={14} />
                  Duration (days)
                </label>
                <input
                  type="number"
                  className={`w-full p-2.5 text-sm border rounded-lg focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition-all ${
                    errors.duration_days ? 'border-red-500' : 'border-gray-300'
                  }`}
                  value={formData.duration_days}
                  onChange={(e) => {
                    setFormData({ ...formData, duration_days: e.target.value });
                    setErrors(prev => ({...prev, duration_days: undefined}));
                  }}
                  placeholder="e.g., 90"
                  required
                  min="30"
                />
                {errors.duration_days && (
                  <p className="mt-1 text-xs text-red-600 flex items-center">
                    <AlertCircle size={12} className="mr-1" />
                    {errors.duration_days}
                  </p>
                )}
              </div>
             
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                  <Percent className="mr-2" size={14} />
                  Discount (%)
                </label>
                <input
                  type="number"
                  className="w-full p-2.5 text-sm border border-gray-300 rounded-lg focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition-all"
                  value={formData.discount_percent}
                  onChange={(e) => setFormData({ ...formData, discount_percent: e.target.value })}
                  placeholder="e.g., 10"
                  min="0"
                  max="100"
                />
              </div>
             
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Lock-in Period (days)
                </label>
                <input
                  type="number"
                  className="w-full p-2.5 text-sm border border-gray-300 rounded-lg focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition-all"
                  value={formData.lock_in_days}
                  onChange={(e) => setFormData({ ...formData, lock_in_days: e.target.value })}
                  placeholder="e.g., 30"
                  min="0"
                />
              </div>
            </div>
           
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                  <Shield className="mr-2" size={14} />
                  Security Deposit (₹)
                </label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                    ₹
                  </div>
                  <input
                    type="number"
                    className="w-full p-2.5 pl-8 text-sm border border-gray-300 rounded-lg focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition-all"
                    value={formData.security_deposit}
                    onChange={(e) => setFormData({ ...formData, security_deposit: e.target.value })}
                    placeholder="e.g., 50000"
                    min="0"
                    step="1000"
                  />
                </div>
              </div>
            </div>
           
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                <FileText className="mr-2" size={14} />
                Description
              </label>
              <textarea
                className="w-full p-2.5 text-sm border border-gray-300 rounded-lg focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition-all"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe the proposal terms, conditions, or special requirements..."
                rows="3"
              />
            </div>
          </div>
        )}
       
        <div className="flex justify-between pt-4">
          <button
            type="button"
            onClick={prevStep}
            className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 text-sm font-medium hover:bg-gray-50 transition-all flex items-center"
          >
            <ChevronLeft className="mr-2" size={16} />
            Back
          </button>
          <button
            type="button"
            onClick={nextStep}
            disabled={
              !formData.floor_id ||
              (isFloorBased && (!formData.space_type_id || !formData.negotiated_price || !formData.duration_days)) ||
              (isSeatBased && (!formData.requested_seats || !formData.price_per_seat || !formData.duration_days))
            }
            className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center transition-all ${
              !formData.floor_id ||
              (isFloorBased && (!formData.space_type_id || !formData.negotiated_price || !formData.duration_days)) ||
              (isSeatBased && (!formData.requested_seats || !formData.price_per_seat || !formData.duration_days))
                ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                : 'bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white shadow hover:shadow-md'
            }`}
          >
            Review Proposal
            <ChevronRight className="ml-2" size={16} />
          </button>
        </div>
      </div>
    );
  };

  const renderStep5 = () => {
    const isFloorBased = formData.pricing_mode === 'floor_based';
    const isSeatBased = formData.pricing_mode === 'seat_based';
    const totalCalculation = calculateTotalValue();
    
    return (
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2 flex items-center">
            <CheckCircle className="mr-2 text-green-500" size={18} />
            Review & Submit
          </h3>
          <p className="text-gray-600 text-sm mb-4">Review your proposal before submission</p>
        </div>
       
        {/* Summary Card */}
        <div className="bg-gradient-to-br from-gray-50 to-white rounded-lg border border-gray-200 p-4 shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column - Lead & Property */}
            <div className="space-y-4">
              {/* Lead Info */}
              <div className="bg-white rounded-lg p-3 border border-gray-100">
                <h4 className="font-semibold text-gray-800 text-sm mb-2 flex items-center">
                  <User className="mr-2" size={14} />
                  Lead Information
                </h4>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between items-center py-1 border-b border-gray-100">
                    <span className="text-gray-600 font-medium">Customer:</span>
                    <span className="font-semibold text-gray-800 truncate">{selectedLead?.customer?.customer_name || selectedLead?.customer_name || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-gray-100">
                    <span className="text-gray-600 font-medium">Contact:</span>
                    <span className="font-medium text-gray-700 truncate">{selectedLead?.contact_person_name || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between items-center py-1">
                    <span className="text-gray-600 font-medium">Email:</span>
                    <span className="font-medium text-gray-700 truncate">{selectedLead?.contact_person_email || selectedLead?.customer_email || 'N/A'}</span>
                  </div>
                </div>
              </div>
             
              {/* Property Info */}
              <div className="bg-white rounded-lg p-3 border border-gray-100">
                <h4 className="font-semibold text-gray-800 text-sm mb-2 flex items-center">
                  <Building className="mr-2" size={14} />
                  Property Details
                </h4>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between items-center py-1 border-b border-gray-100">
                    <span className="text-gray-600 font-medium">Building:</span>
                    <span className="font-semibold text-gray-800">{selectedBuilding?.name || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between items-center py-1">
                    <span className="text-gray-600 font-medium">Floor:</span>
                    <span className="font-medium text-gray-700">Floor {selectedFloor?.floor_number || selectedFloor?.floor_id || 'N/A'}</span>
                  </div>
                  {isFloorBased && (
                    <div className="flex justify-between items-center py-1">
                      <span className="text-gray-600 font-medium">Space Type:</span>
                      <span className="font-medium text-gray-700">{selectedSpace?.space_type_name || 'N/A'}</span>
                    </div>
                  )}
                  {isSeatBased && (
                    <div className="flex justify-between items-center py-1">
                      <span className="text-gray-600 font-medium">Seats:</span>
                      <span className="font-medium text-gray-700">{formData.requested_seats || 0} seats</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
           
            {/* Right Column - Pricing & Terms */}
            <div className="space-y-4">
              {/* Pricing Summary */}
              <div className="bg-white rounded-lg p-3 border border-gray-100">
                <h4 className="font-semibold text-gray-800 text-sm mb-2 flex items-center">
                  <CreditCard className="mr-2" size={14} />
                  Pricing Summary
                </h4>
                <div className="space-y-2 text-xs">
                  {isFloorBased && totalCalculation ? (
                    <>
                      <div className="flex justify-between items-center py-1 bg-orange-50 rounded px-2">
                        <span className="text-gray-700 font-semibold">Monthly Price:</span>
                        <span className="font-semibold text-gray-800">₹{totalCalculation.monthlyPrice.toFixed(2)}</span>
                      </div>
                      {totalCalculation.discountPercent > 0 && (
                        <div className="flex justify-between items-center py-1">
                          <span className="text-gray-600">Discount ({totalCalculation.discountPercent}%):</span>
                          <span className="font-medium text-green-500">-₹{totalCalculation.discountAmount.toFixed(2)}</span>
                        </div>
                      )}
                      <div className="flex justify-between items-center py-1 bg-green-50 rounded px-2">
                        <span className="text-gray-700 font-semibold">Discounted Monthly:</span>
                        <span className="font-semibold text-green-600">₹{totalCalculation.discountedMonthly.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between items-center py-1 bg-blue-50 rounded px-2">
                        <span className="text-gray-600">Duration:</span>
                        <span className="font-medium">{totalCalculation.durationDays} days ({Math.round(totalCalculation.durationDays / 30)} months)</span>
                      </div>
                      <div className="flex justify-between items-center py-1 bg-emerald-50 rounded px-2 border-t border-emerald-100">
                        <span className="text-gray-700 font-semibold">Total Value:</span>
                        <span className="font-semibold text-green-700">₹{totalCalculation.totalValue.toFixed(2)}</span>
                      </div>
                    </>
                  ) : isSeatBased && totalCalculation ? (
                    <>
                      <div className="flex justify-between items-center py-1 bg-blue-50 rounded px-2">
                        <span className="text-gray-700 font-semibold">Original Monthly:</span>
                        <span className="font-semibold text-gray-800">₹{totalCalculation.originalMonthly.toFixed(2)}</span>
                      </div>
                      {totalCalculation.discountPercent > 0 && (
                        <div className="flex justify-between items-center py-1">
                          <span className="text-gray-600">Discount ({totalCalculation.discountPercent}%):</span>
                          <span className="font-medium text-green-500">-₹{totalCalculation.discountAmount.toFixed(2)}</span>
                        </div>
                      )}
                      <div className="flex justify-between items-center py-1 bg-green-50 rounded px-2">
                        <span className="text-gray-700 font-semibold">Discounted Monthly:</span>
                        <span className="font-semibold text-green-600">₹{totalCalculation.discountedMonthly.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between items-center py-1 bg-blue-50 rounded px-2">
                        <span className="text-gray-600">Duration:</span>
                        <span className="font-medium">{totalCalculation.durationDays} days ({Math.round(totalCalculation.durationDays / 30)} months)</span>
                      </div>
                      <div className="flex justify-between items-center py-1 bg-emerald-50 rounded px-2 border-t border-emerald-100">
                        <span className="text-gray-700 font-semibold">Total Value:</span>
                        <span className="font-semibold text-green-700">₹{totalCalculation.totalValue.toFixed(2)}</span>
                      </div>
                    </>
                  ) : null}
                  
                  {formData.security_deposit > 0 && (
                    <div className="flex justify-between items-center py-1 pt-2 border-t border-gray-100">
                      <span className="text-gray-600 font-medium">Security Deposit:</span>
                      <span className="font-medium">₹{formData.security_deposit}</span>
                    </div>
                  )}
                  
                  {formData.lock_in_days > 0 && (
                    <div className="flex justify-between items-center py-1">
                      <span className="text-gray-600 font-medium">Lock-in Period:</span>
                      <span className="font-medium">{formData.lock_in_days} days</span>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Total Value Highlight Card */}
              {totalCalculation && (
                <div className="bg-gradient-to-r from-emerald-50 to-green-50 rounded-lg p-4 border border-emerald-200 shadow-sm">
                  <div className="flex items-center mb-2">
                    <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center mr-3">
                      <Calculator className="text-emerald-600" size={18} />
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-800 text-sm">Total Proposal Value</h4>
                      <p className="text-gray-600 text-xs">After all discounts and calculations</p>
                    </div>
                  </div>
                  <div className="mt-3">
                    <div className="flex justify-between items-center bg-white rounded-lg p-3 border border-emerald-100">
                      <div>
                        <p className="text-gray-600 text-xs font-medium mb-1">Final Amount</p>
                        <p className="text-2xl font-bold text-emerald-700">₹{totalCalculation.totalValue.toFixed(2)}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          For {Math.round(totalCalculation.durationDays / 30)} months ({totalCalculation.durationDays} days)
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-600 mb-1">Monthly Average</p>
                        <p className="text-sm font-semibold text-gray-800">
                          ₹{(totalCalculation.totalValue / (totalCalculation.durationDays / 30)).toFixed(2)}/month
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
             
              {/* Description */}
              {formData.description && (
                <div className="bg-white rounded-lg p-3 border border-gray-100">
                  <h4 className="font-semibold text-gray-800 text-sm mb-2 flex items-center">
                    <FileText className="mr-2" size={14} />
                    Description
                  </h4>
                  <p className="text-gray-600 text-xs bg-gray-50 p-2 rounded border border-gray-100">
                    {formData.description}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
       
        {/* Notes Section */}
        <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
          <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
            <AlertCircle className="mr-2" size={16} />
            Additional Notes (Optional)
          </label>
          <textarea
            className="w-full p-2.5 text-sm border border-gray-300 rounded-lg focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition-all"
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            placeholder="Add any special terms, conditions, or notes for internal use..."
            rows="2"
          />
          <p className="text-xs text-gray-500 mt-1">
            These notes are for internal use only and won't be shown to the customer.
          </p>
        </div>
       
        <div className="flex justify-between pt-4">
          <button
            type="button"
            onClick={prevStep}
            className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 text-sm font-medium hover:bg-gray-50 transition-all flex items-center"
          >
            <ChevronLeft className="mr-2" size={16} />
            Back
          </button>
          <button
            type="submit"
            disabled={submitting}
            className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center transition-all ${
              submitting
                ? 'bg-green-500 cursor-wait'
                : 'bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white shadow hover:shadow-md'
            }`}
            onClick={handleSubmit}
          >
            {submitting ? (
              <>
                <Loader className="animate-spin mr-2" size={16} />
                {editProposalId ? 'Updating...' : 'Creating...'}
              </>
            ) : (
              <>
                {editProposalId ? 'Update Proposal' : 'Create Proposal'}
                <CheckCircle className="ml-2" size={16} />
              </>
            )}
          </button>
        </div>
      </div>
    );
  };

  // --------------------------------------------------
  // Main Render
  // --------------------------------------------------
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4 md:p-6">
      <div className="max-w-5xl mx-auto">
        {/* Back Button */}
        {onBack && (
          <button
            onClick={onBack}
            className="flex items-center text-gray-600 hover:text-gray-800 mb-6 transition-colors"
          >
            <ArrowLeft className="mr-2" size={18} />
            <span className="text-sm font-medium">Back</span>
          </button>
        )}
        
        {/* Main Form Card */}
        <div className="bg-white rounded-2xl shadow-xl p-6 md:p-8">
          <div className="mb-8">
            <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-2">
              {editProposalId ? "Update Proposal" : "Create New Proposal"}
            </h1>
            <p className="text-gray-600 text-sm md:text-base">
              Follow the steps below to create a professional proposal for your lead
            </p>
          </div>
         
          {/* Step Indicator */}
          {renderStepIndicator()}
         
          {/* Form */}
          <div className="min-h-[450px]">
            {loading && step === 1 ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader className="animate-spin text-orange-500 mb-3" size={28} />
                <p className="text-gray-600 text-sm">Loading proposal form...</p>
              </div>
            ) : (
              <div>
                {step === 1 && renderStep1()}
                {step === 2 && renderStep2()}
                {step === 3 && renderStep3()}
                {step === 4 && renderStep4()}
                {step === 5 && renderStep5()}
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons for existing proposals */}
        {editProposalId && (
          <div className="bg-white rounded-2xl shadow-xl p-6 mt-6">
            <h3 className="font-bold text-lg text-gray-800 mb-4">Proposal Actions</h3>
            <div className="flex flex-wrap gap-3">
              <button
                className="bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center shadow hover:shadow-md transition-all"
                onClick={handleSend}
              >
                <Mail size={16} className="mr-2" />
                Send to Customer
              </button>
          
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProposalComponent;