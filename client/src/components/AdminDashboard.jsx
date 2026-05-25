import React, { useState } from 'react';
import { BookOpen, User, Clock, Shield, LogOut } from './Icons';
import StudentManagement from './StudentManagement';
import ExamManagement from './ExamManagement';
import Analytics from './Analytics';

export default function AdminDashboard({ user, onLogout, onViewReview, addToast }) {
  const [activeTab, setActiveTab] = useState('students'); // 'students', 'exams', 'analytics'

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Navbar Header */}
      <header className="dashboard-header">
        <div className="dashboard-logo">
          <Shield size={24} />
          <span>ICF QUIZ PORTAL (ADMIN)</span>
        </div>
        <div className="user-profile">
          <div className="user-info">
            <div className="user-name">{user.name}</div>
            <div className="user-role">SYSTEM ADMINISTRATOR</div>
          </div>
          <button onClick={onLogout} className="btn-icon btn-icon-danger" title="Sign Out">
            <LogOut size={18} />
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="dashboard-container" style={{ flexGrow: 1 }}>
        {/* Navigation Tabs */}
        <div className="admin-tabs">
          <button 
            onClick={() => setActiveTab('students')}
            className={`admin-tab ${activeTab === 'students' ? 'active' : ''}`}
          >
            Student Directory
          </button>
          <button 
            onClick={() => setActiveTab('exams')}
            className={`admin-tab ${activeTab === 'exams' ? 'active' : ''}`}
          >
            Manage Examinations
          </button>
          <button 
            onClick={() => setActiveTab('analytics')}
            className={`admin-tab ${activeTab === 'analytics' ? 'active' : ''}`}
          >
            Scores & Analytics
          </button>
        </div>

        {/* Tab Content Panel */}
        <div className="animate-fade-in">
          {activeTab === 'students' && (
            <StudentManagement onViewReview={onViewReview} addToast={addToast} />
          )}
          {activeTab === 'exams' && (
            <ExamManagement addToast={addToast} />
          )}
          {activeTab === 'analytics' && (
            <Analytics onViewReview={onViewReview} addToast={addToast} />
          )}
        </div>
      </main>
    </div>
  );
}
