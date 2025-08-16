import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from 'sonner';
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Record from "./pages/Record";
import History from "./pages/History";
import Analytics from "./pages/Analytics";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import { useAuthStore } from './store/authStore';

// 路由保护组件
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuthStore();
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  return <>{children}</>;
};

// 公共路由组件（已登录用户重定向到首页）
const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuthStore();
  
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  
  return <>{children}</>;
};

export default function App() {
  const { isAuthenticated, checkAuth } = useAuthStore();
  
  useEffect(() => {
    // 初始化时检查认证状态
    checkAuth();
    
    // 监听token失效事件
    const handleTokenInvalid = () => {
      // token失效时，如果当前在受保护的页面，重定向到登录页
      const currentPath = window.location.pathname;
      if (currentPath !== '/login' && currentPath !== '/register') {
        window.location.href = '/login';
      }
    };
    
    window.addEventListener('auth-token-invalid', handleTokenInvalid);
    
    return () => {
      window.removeEventListener('auth-token-invalid', handleTokenInvalid);
    };
  }, [checkAuth]);
  
  return (
    <Router>
      <div className="App">
        <Routes>
          {/* 公共路由 - 登录和注册 */}
          <Route 
            path="/login" 
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            } 
          />
          <Route 
            path="/register" 
            element={
              <PublicRoute>
                <Register />
              </PublicRoute>
            } 
          />
          
          {/* 受保护的路由 - 需要登录 */}
          <Route 
            path="/*" 
            element={
              <ProtectedRoute>
                <Layout>
                  <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/record" element={<Record />} />
                    <Route path="/history" element={<History />} />
                    <Route path="/analytics" element={<Analytics />} />
                    <Route path="/profile" element={<Profile />} />
                    <Route path="/settings" element={<Settings />} />
                    {/* 404 重定向到首页 */}
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </Layout>
              </ProtectedRoute>
            } 
          />
        </Routes>
        
        {/* 全局通知组件 */}
        <Toaster 
          position="top-center"
          richColors
          closeButton
          duration={3000}
        />
      </div>
    </Router>
  );
}
