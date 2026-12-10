import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import { ActivityPage, AnalyticsPage, OverviewPage, ProtectedLayout, TeamPage, TicketDetailPage, TicketListPage } from './pages/Workspace.jsx';
import './styles.css';

function App() {
  return <AuthProvider><BrowserRouter><Routes><Route path="/" element={<LoginPage/>}/><Route path="/register" element={<RegisterPage/>}/><Route path="/app" element={<ProtectedLayout/>}><Route index element={<Navigate to="overview" replace/>}/><Route path="overview" element={<OverviewPage/>}/><Route path="tickets" element={<TicketListPage/>}/><Route path="tickets/:id" element={<TicketDetailPage/>}/><Route path="analytics" element={<AnalyticsPage/>}/><Route path="team" element={<TeamPage/>}/><Route path="activity" element={<ActivityPage/>}/></Route><Route path="*" element={<Navigate to="/" replace/>}/></Routes></BrowserRouter></AuthProvider>;
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App/></React.StrictMode>);
