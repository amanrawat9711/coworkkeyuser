import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import SideNavbar from './components/SideNavbar';
import UserDashboard from './components/Dashboard';
import AgreementForm from './components/AgreementForm';
import SubmittedDocuments from './components/SubmittedDocuments';
import MyBookings from './components/MyBookings';
import CreateIncident from './components/CreateIncident';
import IncidentsPage from './components/IncidentsPage';
import Login from './components/Login';
import ProtectedRoute from './components/ProtectedRoute';
import UserBookingManagement from './components/UserBookingManagement';
import LeadsDashboard from './employee/EmployeeDashboard';
import ProposalComponent from './employee/ProposalComponent';
import UserLeadReport from './employee/UserReport';
import UserNavbar from './employee/UserNavbar';
import Sidebar from './employee/UserSidebar';
import Assets from "./employee/Assets";
import EmployeeCreateIncidentForm from './employee/EmpCreateIncident';
import IncidentDetailsPage from './employee/Incidents';
import ProposalsPage from './components/GetProposals';

// Centralized logout function
export const logout = () => {
  console.log('Logging out...');
  localStorage.removeItem('token');
  localStorage.removeItem('user'); 
  localStorage.removeItem('sidebarOpen');
  
  // Dispatch logout event so ProtectedRoute can detect it
  window.dispatchEvent(new Event('logout'));
  
  // Force redirect to login
  window.location.href = '/login';
};

// Helper function to get user data
const getUserData = () => {
  try {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : {};
  } catch (error) {
    console.error('Error parsing user data:', error);
    return {};
  }
};

// Helper function to determine user role
const getUserRole = () => {
  const user = getUserData();
  let role = user?.role;
  
  if ((!role || role === '') && user?.roles && Array.isArray(user.roles) && user.roles.length > 0) {
    role = user.roles[0];
  }
  
  return role || 'user'; // Default to 'user' if no role found
};

// Helper to check if user is employee/admin
const isEmployeeRole = (role) => {
  return role === 'employee' || role === 'admin';
};

// Layout for regular users - SHOWS SideNavbar
const UserLayout = () => (
  <div className="flex h-screen bg-white">
    <SideNavbar />
    <main className="flex-1 overflow-auto">
      <Outlet />
    </main>
  </div>
);

// Employee Layout
const EmployeeLayout = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  
  useEffect(() => {
    let timeoutId;
    const handleResize = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        const mobile = window.innerWidth < 768;
        setIsMobile(mobile);
        if (mobile) {
          setSidebarCollapsed(true);
        } else {
          setSidebarCollapsed(false);
        }
      }, 100);
    };
    
    const mobile = window.innerWidth < 768;
    setIsMobile(mobile);
    if (mobile) {
      setSidebarCollapsed(true);
    }
    
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      clearTimeout(timeoutId);
    };
  }, []);

  const toggleSidebar = () => {
    if (isMobile) {
      setSidebarCollapsed(!sidebarCollapsed);
    } else {
      setSidebarCollapsed(!sidebarCollapsed);
    }
  };

  const mainMarginClass = isMobile 
    ? 'ml-0'
    : sidebarCollapsed 
      ? 'ml-16'
      : 'ml-60';

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      <UserNavbar />
      <div className="flex flex-1 overflow-hidden pt-16 relative z-0">
        <Sidebar 
          collapsed={sidebarCollapsed} 
          onToggle={toggleSidebar} 
          isMobile={isMobile}
        />
        <main 
          className={`relative z-10 flex-1 overflow-auto transition-all duration-300 ease-in-out bg-gray-50 ${mainMarginClass} p-4 sm:p-6`}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
};

// Role-based layout selector
const LayoutSelector = () => {
  const role = getUserRole();
  const isEmployee = isEmployeeRole(role);
  
  console.log('=== LAYOUT SELECTOR ===');
  console.log('Role:', role);
  console.log('isEmployee:', isEmployee);
  console.log('Showing layout:', isEmployee ? 'EMPLOYEE LAYOUT' : 'USER LAYOUT');
  console.log('========================');
  
  return isEmployee ? <EmployeeLayout /> : <UserLayout />;
};

// Role-based redirect for default route
const RoleBasedRedirect = () => {
  const role = getUserRole();
  const isEmployee = isEmployeeRole(role);
  
  if (isEmployee) {
    return <Navigate to="/dashboard" replace />;
  } else {
    return <Navigate to="/user-dashboard" replace />;
  }
};

// Role-based redirect for ANY invalid route
const RoleBasedInvalidRoute = () => {
  const role = getUserRole();
  const isEmployee = isEmployeeRole(role);
  
  console.log('=== INVALID ROUTE REDIRECT ===');
  console.log('Role:', role);
  console.log('Redirecting to:', isEmployee ? '/dashboard' : '/user-dashboard');
  console.log('==============================');
  
  if (isEmployee) {
    return <Navigate to="/dashboard" replace />;
  } else {
    return <Navigate to="/user-dashboard" replace />;
  }
};

// Component to protect against accessing wrong role routes
const RoleRouteGuard = ({ children, requiredRole = 'user' }) => {
  const role = getUserRole();
  const isEmployee = isEmployeeRole(role);
  
  // If route requires employee but user is not employee
  if (requiredRole === 'employee' && !isEmployee) {
    return <Navigate to="/user-dashboard" replace />;
  }
  
  // If route requires regular user but user is employee
  if (requiredRole === 'user' && isEmployee) {
    return <Navigate to="/dashboard" replace />;
  }
  
  return children;
};

const App = () => {
  return (
    <Router>
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Navigate to="/login" replace />} />
        
        {/* Protected routes */}
        <Route element={<ProtectedRoute />}>
          {/* IMPORTANT: Only ONE LayoutSelector wrapper */}
          <Route element={<LayoutSelector />}>
            
            {/* Employee/Admin only routes */}
            <Route path="/dashboard" element={
              <RoleRouteGuard requiredRole="employee">
                <LeadsDashboard />
              </RoleRouteGuard>
            } />
            
            <Route path="/proposal" element={
              <RoleRouteGuard requiredRole="employee">
                <ProposalComponent />
              </RoleRouteGuard>
            } />
           
            <Route path="/incidents" element={
                <IncidentDetailsPage />
            } />
            <Route path="/create-incident" element={
                <EmployeeCreateIncidentForm />
            } />
            <Route path="/lead-report" element={
              <RoleRouteGuard requiredRole="employee">
                <UserLeadReport />
              </RoleRouteGuard>
            } />
            <Route path="/assets" element={
              <RoleRouteGuard requiredRole="employee">
                <Assets />
              </RoleRouteGuard>
            } />
            
            {/* Regular user only routes */}
            <Route path="/user-dashboard" element={
              <RoleRouteGuard requiredRole="user">
                <UserDashboard />
              </RoleRouteGuard>
            } />
            <Route path="/view-agreement" element={
              <RoleRouteGuard requiredRole="user">
                <AgreementForm />
              </RoleRouteGuard>
            } />
             <Route path="/proposals" element={
              <RoleRouteGuard requiredRole="user">
                <ProposalsPage />
              </RoleRouteGuard>
            } />
            <Route path="/view-application" element={
              <RoleRouteGuard requiredRole="user">
                <SubmittedDocuments />
              </RoleRouteGuard>
            } />
            <Route path="/book-room" element={
              <RoleRouteGuard requiredRole="user">
                <UserBookingManagement />
              </RoleRouteGuard>
            } />
            <Route path="/my-bookings" element={
              <RoleRouteGuard requiredRole="user">
                <MyBookings />
              </RoleRouteGuard>
            } />
            <Route path="/user/create-incident" element={
                <CreateIncident />
            } />
            <Route path="/user/incidents" element={
              <RoleRouteGuard requiredRole="user">
                <IncidentsPage />
              </RoleRouteGuard>
            } />
            
            {/* Default route - redirect based on role */}
            <Route index element={<RoleBasedRedirect />} />
            
            {/* Catch-all invalid route - redirect to appropriate dashboard */}
            <Route path="*" element={<RoleBasedInvalidRoute />} />
          </Route>
        </Route>
        
        {/* Public catch-all - redirect to login */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
};

export default App;




