import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { NavLink, useLocation } from "react-router-dom";

export default function Sidebar({ collapsed, onToggle, isMobile: propIsMobile }) {
  const [openDropdown, setOpenDropdown] = useState({});
  const [isHovered, setIsHovered] = useState(false);
  const [isMobile, setIsMobile] = useState(propIsMobile ?? window.innerWidth < 768);
  const [user, setUser] = useState(null);
  const location = useLocation();

  // Retrieve user data from localStorage
  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (userData) {
      try {
        setUser(JSON.parse(userData));
      } catch (err) {
        console.error("Error parsing user data:", err);
      }
    }
  }, []);

  // Update mobile state on window resize
  useEffect(() => {
    let timeoutId;
    const handleResize = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        setIsMobile(window.innerWidth < 768);
      }, 100);
    };

    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      clearTimeout(timeoutId);
    };
  }, []);

  // Close all dropdowns when sidebar collapses (only on mobile)
  useEffect(() => {
    if (collapsed && isMobile) {
      setOpenDropdown({});
    }
  }, [collapsed, isMobile]);

  // Auto-expand dropdown for current active item
  useEffect(() => {
    const activeDropdowns = {};

    navItems.forEach((item) => {
      if (item.children) {
        const hasActiveChild = checkActiveChild(item, location.pathname);
        if (hasActiveChild) {
          activeDropdowns[item.name] = true;
        }

        item.children.forEach((child) => {
          if (child.children) {
            const hasActiveGrandchild = checkActiveChild(
              child,
              location.pathname
            );
            if (hasActiveGrandchild) {
              activeDropdowns[child.name] = true;
              activeDropdowns[item.name] = true;
            }
          }
        });
      }
    });

    setOpenDropdown((prev) => ({ ...prev, ...activeDropdowns }));
  }, [location.pathname]);

  const checkActiveChild = (parentItem, currentPath) => {
    if (parentItem.path) {
      return parentItem.path === currentPath;
    }

    if (parentItem.children) {
      return parentItem.children.some((child) => {
        if (child.path) {
          return child.path === currentPath;
        }

        if (child.children) {
          return child.children.some(
            (grandchild) => grandchild.path === currentPath
          );
        }

        return false;
      });
    }

    return false;
  };

  const toggleDropdown = (name, parentName = null, event = null) => {
    if (event) {
      event.stopPropagation();
    }
    setOpenDropdown((prev) => {
      const newState = { ...prev };

      if (!parentName) {
        navItems.forEach((item) => {
          if (item.name !== name) {
            newState[item.name] = false;
            if (item.children) {
              item.children.forEach((child) => {
                if (child.children) {
                  newState[child.name] = false;
                }
              });
            }
          }
        });
        newState[name] = !prev[name];
      } else {
        const parentItem = navItems.find(
          (item) => item.name === parentName
        );
        if (parentItem && parentItem.children) {
          parentItem.children.forEach((child) => {
            if (child.children && child.name !== name) {
              newState[child.name] = false;
            }
          });
        }
        newState[name] = !prev[name];
        newState[parentName] = true;
      }

      return newState;
    });
  };

  // Navigation items for employees
  const navItems = [
    {
      name: "Dashboard",
      icon: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6",
      path: "/dashboard"
    },
    {
      name: "Lead Management",
      icon: "M15 12c2.7 0 8 1.34 8 4v2h-6v-2c0-.37-.09-.7-.23-1H15zm-6 0c2.7 0 8 1.34 8 4v2H1v-2c0-2.66 5.3-4 8-4zm6-2a4 4 0 10-8 0 4 4 0 008 0zM21 6h-2V4h-2v2h-2v2h2v2h2V8h2z",
      children: [
        {
          name: "Lead Report",
          path: "/lead-report",
          icon: "M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z"
        },
        {
          name: "Create Proposal",
          path: "/proposal",
          icon: "M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m3.75 9v6m3-3H9m1.5-12H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
        }
      ]
    },
    {
      name: "Assets",
      icon: "M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z",
      path: "/assets"
    },
     {
      name: "Create Incident",
      icon: "M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z",
      path: "/create-incident"
    },
    {
      name: "Incidents",
      icon: "M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z",
      path: "/incidents"
    },
  ];

  // On desktop, sidebar is always expanded
  const isSidebarCollapsed = isMobile ? collapsed : false;

  const sidebarVariants = {
    collapsed: { width: isMobile ? "0px" : "240px" }, // On desktop, collapsed state is actually expanded
    expanded: { width: isMobile ? "280px" : "240px" }, // Same width for both on desktop
  };

  const itemVariants = {
    collapsed: { opacity: 0, x: -10 },
    expanded: { opacity: 1, x: 0 },
  };

  const dropdownVariants = {
    open: { height: "auto", opacity: 1 },
    closed: { height: 0, opacity: 0 },
  };

  const childItemVariants = {
    open: { opacity: 1, y: 0 },
    closed: { opacity: 0, y: -5 },
  };

  return (
    <>
      <AnimatePresence>
        {/* Mobile overlay - shows when sidebar is expanded on mobile */}
        {isMobile && !collapsed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.4 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black z-30"
            onClick={onToggle}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <motion.div
        initial={isSidebarCollapsed ? "collapsed" : "expanded"}
        animate={isSidebarCollapsed ? "collapsed" : "expanded"}
        variants={sidebarVariants}
        className={`fixed left-0 top-16 bottom-0 bg-gradient-to-b from-orange-50 to-amber-50 text-gray-800 shadow-lg flex flex-col z-40 border-r border-orange-200`}
        onMouseEnter={() => !isMobile && setIsHovered(true)}
        onMouseLeave={() => !isMobile && setIsHovered(false)}
        style={{ height: "calc(100vh - 64px)" }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
      >
        {/* Toggle Button at top-right corner - ONLY VISIBLE ON MOBILE */}
        {isMobile && (
          <div className="relative">
            <motion.button
              onClick={onToggle}
              className={`absolute -right-8 top-4 p-2 rounded-full bg-gradient-to-br from-orange-500 to-amber-500 text-white hover:from-orange-400 hover:to-amber-400 shadow-lg transition-all duration-300 z-50`}
              animate={{ rotate: collapsed ? 0 : 180 }}
              transition={{ duration: 0.3 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              aria-label="Toggle sidebar"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </motion.button>
          </div>
        )}

        {/* Navigation content */}
        <nav className="flex-1 mt-8 overflow-y-auto custom-scrollbar py-2">
          <ul className="space-y-1 px-2">
            {navItems.map((item) => (
              <li key={item.name} className="relative">
                {item.children ? (
                  <>
                    <motion.button
                      onClick={(e) => toggleDropdown(item.name, null, e)}
                      className={`flex items-center w-full p-2 rounded-lg transition-colors text-left ${
                        checkActiveChild(item, location.pathname)
                          ? "bg-orange-100 font-semibold border-l-4 border-orange-500 text-orange-700"
                          : "hover:bg-orange-50 text-gray-700"
                      }`}
                      whileHover={{
                        backgroundColor: "rgba(254, 215, 170, 0.5)",
                      }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <div className="flex-shrink-0 w-5 h-5 flex items-center justify-center">
                        <svg
                          className="w-5 h-5 text-orange-500"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d={item.icon}
                          />
                        </svg>
                      </div>
                      {/* Always show text on desktop, conditionally on mobile */}
                      {(!isSidebarCollapsed || (isMobile && isHovered)) && (
                        <>
                          <motion.span
                            className="ml-3 flex-1 text-sm font-medium min-w-0 truncate"
                            initial="collapsed"
                            animate={
                              isSidebarCollapsed && isMobile && !isHovered ? "collapsed" : "expanded"
                            }
                            variants={itemVariants}
                          >
                            {item.name}
                          </motion.span>
                          <div className="flex-shrink-0">
                            <motion.svg
                              className="w-4 h-4 text-orange-500"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                              animate={{
                                rotate: openDropdown[item.name] ? 180 : 0,
                              }}
                              transition={{ duration: 0.2 }}
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M19 9l-7 7-7-7"
                              />
                            </motion.svg>
                          </div>
                        </>
                      )}
                    </motion.button>
                    <AnimatePresence>
                      {/* Always show dropdowns on desktop if open, conditionally on mobile */}
                      {(!isSidebarCollapsed || (isMobile && isHovered)) && openDropdown[item.name] && (
                        <motion.ul
                          variants={dropdownVariants}
                          initial="closed"
                          animate="open"
                          exit="closed"
                          className="ml-6 mt-1 space-y-1 overflow-hidden border-l border-orange-200 pl-2"
                        >
                          {item.children.map((child) => (
                            <motion.li
                              key={child.name}
                              variants={childItemVariants}
                            >
                              <NavLink
                                to={child.path}
                                className={({ isActive }) =>
                                  `flex items-center px-2 py-1.5 rounded-md transition-colors text-sm ${
                                    isActive
                                      ? "bg-orange-100 font-semibold border-l-2 border-orange-400 text-orange-700"
                                      : "hover:bg-orange-50 text-gray-700"
                                  }`
                                }
                                onClick={() => isMobile && onToggle()}
                              >
                                <div className="flex-shrink-0 w-4 h-4 mr-2 flex items-center justify-center">
                                  <svg
                                    className="w-4 h-4 text-orange-500"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d={child.icon}
                                    />
                                  </svg>
                                </div>
                                <span className="flex-1 min-w-0 truncate">
                                  {child.name}
                                </span>
                              </NavLink>
                            </motion.li>
                          ))}
                        </motion.ul>
                      )}
                    </AnimatePresence>
                  </>
                ) : (
                  <motion.div
                    whileHover={{ backgroundColor: "rgba(254, 215, 170, 0.5)" }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <NavLink
                      to={item.path}
                      className={({ isActive }) =>
                        `flex items-center p-2 rounded-lg transition-colors ${
                          isActive
                            ? "bg-orange-100 font-semibold border-l-4 border-orange-500 text-orange-700"
                            : "hover:bg-orange-50 text-gray-700"
                        }`
                      }
                      onClick={() => isMobile && onToggle()}
                    >
                      <div className="flex-shrink-0 w-5 h-5 flex items-center justify-center">
                        <svg
                          className="w-5 h-5 text-orange-500"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d={item.icon}
                          />
                        </svg>
                      </div>
                      {/* Always show text on desktop, conditionally on mobile */}
                      {(!isSidebarCollapsed || (isMobile && isHovered)) && (
                        <motion.span
                          className="ml-3 text-sm font-medium flex-1 min-w-0 truncate"
                          initial="collapsed"
                          animate={
                            isSidebarCollapsed && isMobile && !isHovered ? "collapsed" : "expanded"
                          }
                          variants={itemVariants}
                        >
                          {item.name}
                        </motion.span>
                      )}
                    </NavLink>
                  </motion.div>
                )}
              </li>
            ))}
          </ul>
        </nav>
        
        {/* Version info at bottom - Always visible on desktop, conditionally on mobile */}
        {(!isSidebarCollapsed || (isMobile && isHovered)) && (
          <motion.div
            className="p-3 border-t border-orange-300 text-xs text-black/70 text-center bg-white/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1 }}
          >
            Lead Management v1.0.0
          </motion.div>
        )}
      </motion.div>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(249, 115, 22, 0.1);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(249, 115, 22, 0.3);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(249, 115, 22, 0.5);
        }
        
        .flex-shrink-0 {
          flex-shrink: 0;
        }
        
        .min-w-0 {
          min-width: 0;
        }
        
        .truncate {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
      `}</style>
    </>
  );
}