import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Home,
  FileText,
  FileCheck,
  Calendar,
  Clock,
  AlertTriangle,
  AlertCircle,
  LogOut,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react';

const SideNavbar = () => {
  const [isOpen, setIsOpen] = useState(() => {
    // Check localStorage for saved state, default to true for desktop
    const saved = localStorage.getItem('sidebarOpen');
    if (saved !== null) return JSON.parse(saved);
    return window.innerWidth >= 1024; // Open by default on desktop
  });
  
  const [activeItem, setActiveItem] = useState('Dashboard');
  const [isMobile, setIsMobile] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Sync active item with current route
  useEffect(() => {
    const pathToLabel = {
      '/user-dashboard': 'Dashboard',
      '/view-agreement': 'view Agreement',
      '/view-application': 'view Application',
      '/book-room': 'Book a Conference Room',
      '/my-bookings': 'My Bookings',
      '/create-incident': 'Create Incident',
      '/incidents': 'Incidents',
      '/proposals':'View Proposals'
    };
    
    const currentLabel = pathToLabel[location.pathname] || 'Dashboard';
    setActiveItem(currentLabel);
  }, [location.pathname]);

  // Handle responsive behavior
  useEffect(() => {
    const checkScreen = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);

      if (mobile) {
        // On mobile, close sidebar by default
        setIsOpen(false);
      } else {
        // On desktop, restore saved state or default to open
        const saved = localStorage.getItem('sidebarOpen');
        setIsOpen(saved !== null ? JSON.parse(saved) : true);
      }
    };

    checkScreen();
    window.addEventListener('resize', checkScreen);
    return () => window.removeEventListener('resize', checkScreen);
  }, []);

  // Save sidebar state to localStorage when it changes
  useEffect(() => {
    if (!isMobile) {
      localStorage.setItem('sidebarOpen', JSON.stringify(isOpen));
    }
  }, [isOpen, isMobile]);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <Home size={20} />, path: '/user-dashboard' },
    { id: 'agreement', label: 'view Agreement', icon: <FileText size={20} />, path: '/view-agreement' },
    { id: 'application', label: 'view Application', icon: <FileCheck size={20} />, path: '/view-application' },
    { id: 'meeting', label: 'Book a Conference Room', icon: <Calendar size={20} />, path: '/book-room' },
    { id: 'bookings', label: 'My Bookings', icon: <Clock size={20} />, path: '/my-bookings' },
    { id: 'create-incident', label: 'Create Incident', icon: <AlertTriangle size={20} />, path: '/user/create-incident' },
    { id: 'incidents', label: 'Incidents', icon: <AlertCircle size={20} />, path: '/user/incidents' },
    { id: 'view-proposals', label: 'View Proposals', icon: <AlertCircle size={20} />, path: '/proposals' },
  ];

  const handleItemClick = (label, path) => {
    setActiveItem(label);
    if (isMobile) {
      setIsOpen(false); // Auto-close on mobile after selection
    }
    
    if (path) {
      navigate(path);
    }
  };

  const toggleSidebar = () => {
    setIsOpen(prev => {
      const newState = !prev;
      if (!isMobile) {
        localStorage.setItem('sidebarOpen', JSON.stringify(newState));
      }
      return newState;
    });
  };

  const handleLogout = () => {
  console.log('Logging out...');
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  localStorage.removeItem('sidebarOpen');
  
  // Dispatch logout event so ProtectedRoute can detect it
  window.dispatchEvent(new Event('logout'));
  
  navigate('/login');
};

  // Get user info from localStorage
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const userName = user.name || 'User';
  const userInitial = userName.charAt(0).toUpperCase();

  return (
    <>
      {/* Mobile Toggle Button */}
      <button
        onClick={toggleSidebar}
        className={`lg:hidden fixed top-4 left-4 z-50 p-3 bg-orange-600 text-white rounded-xl shadow-xl hover:bg-orange-700 transition-all duration-300 ${
          isOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
        aria-label={isOpen ? "Close sidebar" : "Open sidebar"}
      >
        <Menu size={26} />
      </button>

      {/* Sidebar Overlay for Mobile */}
      {isOpen && isMobile && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed top-0 left-0 h-screen z-50
          bg-white border-r border-gray-200 shadow-xl
          transition-all duration-300 ease-in-out
          flex flex-col
          ${isOpen ? 'translate-x-0 w-72' : '-translate-x-full lg:translate-x-0 lg:w-20'}
          lg:static lg:z-30 lg:min-h-screen
        `}
        aria-label="Sidebar navigation"
      >
        {/* Close Button for Mobile */}
        {isOpen && isMobile && (
          <button
            onClick={() => setIsOpen(false)}
            className="absolute top-4 right-4 p-2 text-gray-500 hover:text-gray-700 lg:hidden z-10"
            aria-label="Close sidebar"
          >
            <X size={24} />
          </button>
        )}

        {/* Logo Section - Fixed height */}
        <div className="p-6 border-b border-gray-200 flex-shrink-0">
          <div className={`flex items-center gap-3 ${!isOpen && !isMobile ? 'justify-center' : ''}`}>
            <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center shadow-md flex-shrink-0">
              <span className="text-white font-bold text-xl">C</span>
            </div>
            {(!isMobile || isOpen) && (
              <div className={`${!isOpen && !isMobile ? 'hidden' : 'block'} overflow-hidden`}>
                <h1 className="text-2xl font-bold text-gray-800 truncate">Coworkeys</h1>
                <p className="text-xs text-orange-500 hidden lg:block">Collaborate. Create. Innovate.</p>
              </div>
            )}
          </div>
        </div>

        {/* Navigation Items - Scrollable area */}
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleItemClick(item.label, item.path)}
              className={`
                w-full flex items-center gap-4 px-4 py-3 rounded-xl
                transition-all duration-200 group relative
                ${activeItem === item.label
                  ? 'bg-gradient-to-r from-orange-50 to-orange-100 text-orange-600 font-semibold'
                  : 'text-gray-700 hover:bg-gray-50 hover:text-orange-600'
                }
                ${(!isOpen && !isMobile) ? 'justify-center px-2' : ''}
              `}
              title={(!isOpen && !isMobile) ? item.label : ''}
            >
              <div className={`flex-shrink-0 ${activeItem === item.label ? 'text-orange-600' : 'text-gray-400 group-hover:text-orange-500'}`}>
                {item.icon}
              </div>

              <span className={`
                whitespace-nowrap transition-all duration-300
                ${(!isOpen && !isMobile) ? 'hidden' : 'block'}
              `}>
                {item.label}
              </span>

              {/* Active indicator */}
              {activeItem === item.label && (
                <div className="absolute left-0 top-1/2 transform -translate-y-1/2 w-1 h-8 bg-orange-500 rounded-r"></div>
              )}
            </button>
          ))}
        </nav>

        {/* User Profile & Logout - Fixed at bottom */}
        <div className="p-4 border-t border-gray-200 bg-white flex-shrink-0">
          <button
            onClick={handleLogout}
            className={`
              w-full flex items-center gap-4 px-4 py-3 rounded-xl mb-4
              text-gray-700 hover:bg-red-50 hover:text-red-600 
              transition-all
              ${(!isOpen && !isMobile) ? 'justify-center px-2' : ''}
            `}
            title={(!isOpen && !isMobile) ? 'Logout' : ''}
          >
            <LogOut size={20} className="text-gray-400 group-hover:text-red-500" />
            <span className={`${(!isOpen && !isMobile) ? 'hidden' : 'block'}`}>Logout</span>
          </button>

          <div className={`
            flex items-center gap-3 p-3 bg-gray-50 rounded-xl
            ${(!isOpen && !isMobile) ? 'justify-center' : ''}
          `}>
            <div className="w-10 h-10 bg-gradient-to-br from-orange-400 to-orange-500 rounded-full flex items-center justify-center shadow-sm flex-shrink-0">
              <span className="text-white font-bold">{userInitial}</span>
            </div>
            {(!isMobile || isOpen) && (
              <div className={`${(!isOpen && !isMobile) ? 'hidden' : 'block'} overflow-hidden`}>
                <p className="font-medium text-gray-800 truncate">{userName}</p>
                <p className="text-xs text-orange-600">Member</p>
              </div>
            )}
          </div>
        </div>

        {/* Desktop Toggle Button */}
        {!isMobile && (
          <button
            onClick={toggleSidebar}
            className="absolute -right-3 top-24 z-10 w-6 h-12 bg-orange-500 hover:bg-orange-600 rounded-r-lg flex items-center justify-center shadow-md transition-all duration-300"
            aria-label={isOpen ? "Collapse sidebar" : "Expand sidebar"}
          >
            <ChevronRight 
              size={16} 
              className={`text-white transition-transform duration-300 ${isOpen ? '' : 'rotate-180'}`}
            />
          </button>
        )}
      </aside>
    </>
  );
};

export default SideNavbar;