import React, { useState } from 'react';
import Login from './components/Login';
import StudentDashboard from './components/StudentDashboard';
import QuizInterface from './components/QuizInterface';
import AdminDashboard from './components/AdminDashboard';
import ResponseReview from './components/ResponseReview';
import { ToastContainer } from './components/Toast';

export default function App() {
  const [user, setUser] = useState(null); // { id, username, name, role: 'student' | 'admin', department }
  const [activeExamId, setActiveExamId] = useState(null);
  const [activeAttemptId, setActiveAttemptId] = useState(null);
  const [toasts, setToasts] = useState([]);

  // Toast helper
  const addToast = (message, type = 'success') => {
    const id = Date.now() + Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev, { id, message, type }]);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const handleLogin = (loggedUser) => {
    setUser(loggedUser);
    setActiveExamId(null);
    setActiveAttemptId(null);
  };

  const handleLogout = () => {
    setUser(null);
    setActiveExamId(null);
    setActiveAttemptId(null);
    addToast('You have been signed out.', 'success');
  };

  const handleStartExam = (examId) => {
    setActiveExamId(examId);
    setActiveAttemptId(null);
  };

  const handleExamCompleted = (score, total) => {
    setActiveExamId(null);
    addToast(`Exam completed! You scored ${score} out of ${total}.`, 'success');
  };

  const handleViewReview = (attemptId) => {
    setActiveAttemptId(attemptId);
  };

  const handleBackFromReview = () => {
    setActiveAttemptId(null);
  };

  // Render Logic
  let view = null;

  if (!user) {
    view = <Login onLogin={handleLogin} addToast={addToast} />;
  } else if (user.role === 'student') {
    if (activeExamId) {
      view = (
        <QuizInterface 
          user={user} 
          examId={activeExamId} 
          onExamCompleted={handleExamCompleted} 
          addToast={addToast} 
        />
      );
    } else if (activeAttemptId) {
      view = (
        <div className="dashboard-container animate-fade-in" style={{ padding: '40px' }}>
          <ResponseReview 
            attemptId={activeAttemptId} 
            onBack={handleBackFromReview} 
            addToast={addToast} 
          />
        </div>
      );
    } else {
      view = (
        <StudentDashboard 
          user={user} 
          onLogout={handleLogout} 
          onStartExam={handleStartExam} 
          onViewReview={handleViewReview} 
          addToast={addToast} 
        />
      );
    }
  } else if (user.role === 'admin') {
    if (activeAttemptId) {
      view = (
        <div className="dashboard-container animate-fade-in" style={{ padding: '40px' }}>
          <ResponseReview 
            attemptId={activeAttemptId} 
            onBack={handleBackFromReview} 
            addToast={addToast} 
          />
        </div>
      );
    } else {
      view = (
        <AdminDashboard 
          user={user} 
          onLogout={handleLogout} 
          onViewReview={handleViewReview} 
          addToast={addToast} 
        />
      );
    }
  }

  return (
    <>
      {view}
      <ToastContainer toasts={toasts} removeToast={removeToast} />
    </>
  );
}
