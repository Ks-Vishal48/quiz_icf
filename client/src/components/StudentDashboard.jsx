import React, { useState, useEffect } from 'react';
import { BookOpen, Clock, User, LogOut, ChevronRight } from './Icons';

export default function StudentDashboard({ user, onLogout, onStartExam, onViewReview, addToast }) {
  const [exams, setExams] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loadingExams, setLoadingExams] = useState(true);
  const [loadingAttempts, setLoadingAttempts] = useState(true);
  const [selectedExam, setSelectedExam] = useState(null); // For start confirmation modal
  const [leaderboardList, setLeaderboardList] = useState([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);
  const [leaderboardTitle, setLeaderboardTitle] = useState('');
  const [showLeaderboardModal, setShowLeaderboardModal] = useState(false);

  useEffect(() => {
    fetchExams();
    fetchAttempts();
  }, []);

  const fetchExams = async () => {
    try {
      const response = await fetch('/api/exams');
      if (!response.ok) throw new Error('Failed to load exams');
      const data = await response.json();
      setExams(data);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoadingExams(false);
    }
  };

  const fetchAttempts = async () => {
    try {
      const response = await fetch(`/api/attempts/student/${user.id}`);
      if (!response.ok) throw new Error('Failed to load past scores');
      const data = await response.json();
      setAttempts(data);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoadingAttempts(false);
    }
  };

  const fetchLeaderboard = async (examId, title) => {
    setLeaderboardTitle(title);
    setLoadingLeaderboard(true);
    setShowLeaderboardModal(true);
    try {
      const response = await fetch(`/api/exams/${examId}/leaderboard`);
      if (!response.ok) throw new Error('Failed to load leaderboard standings');
      const data = await response.json();
      setLeaderboardList(data);
    } catch (err) {
      addToast(err.message, 'error');
      setShowLeaderboardModal(false);
    } finally {
      setLoadingLeaderboard(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    const date = new Date(dateStr);
    return date.toLocaleString('en-US', { 
      day: 'numeric', 
      month: 'short', 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div>
      {/* Navbar Header */}
      <header className="dashboard-header">
        <div className="dashboard-logo">
          <BookOpen size={24} />
          <span>ICF QUIZ SYSTEM</span>
        </div>
        <div className="user-profile">
          <div className="user-info">
            <div className="user-name">{user.name}</div>
            <div className="user-role">{user.department ? `Student • ${user.department}` : 'Student'}</div>
          </div>
          <button onClick={onLogout} className="btn-icon btn-icon-danger" title="Sign Out">
            <LogOut size={18} />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="dashboard-container">
        <div style={{ marginBottom: '40px' }} className="animate-fade-in">
          <h2 style={{ fontSize: '2rem', marginBottom: '8px' }}>Welcome, {user.name}!</h2>
          <p style={{ color: 'var(--text-secondary)' }}>Select an exam from below to begin your test, or review your past attempts.</p>
        </div>

        <div className="exam-creator-grid">
          {/* Left Column: Active Exams */}
          <div>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <BookOpen size={20} style={{ color: 'var(--primary-hover)' }} />
              Available Examinations
            </h3>
            
            {loadingExams ? (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading quizzes...</div>
            ) : exams.length === 0 ? (
              <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                No active exams available at this time. Check back later!
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {exams.map(exam => (
                  <div key={exam.id} className="glass-panel" style={{ padding: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ paddingRight: '20px' }}>
                      <h4 style={{ fontSize: '1.15rem', marginBottom: '6px', color: 'white' }}>{exam.title}</h4>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '12px' }}>{exam.description || 'No description provided.'}</p>
                      <div className="exam-card-meta">
                        <span className="badge badge-purple" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <Clock size={12} />
                          {exam.duration_minutes} Mins
                        </span>
                        <span className="badge badge-cyan">
                          {exam.question_count} Questions
                        </span>
                      </div>
                    </div>
                    <button 
                      onClick={() => setSelectedExam(exam)} 
                      className="btn btn-primary"
                      style={{ padding: '10px 20px', fontSize: '0.9rem', flexShrink: 0 }}
                    >
                      Take Quiz
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Performance History */}
          <div>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <User size={20} style={{ color: 'var(--accent-cyan)' }} />
              My Past Performance
            </h3>

            {loadingAttempts ? (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading history...</div>
            ) : attempts.length === 0 ? (
              <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                You have not completed any exams yet. Your scores will appear here.
              </div>
            ) : (
              <div className="table-container">
                <table className="premium-table">
                  <thead>
                    <tr>
                      <th>Exam</th>
                      <th>Score</th>
                      <th>Completed At</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attempts.map(att => {
                      const pct = Math.round((att.score / att.total_questions) * 100) || 0;
                      let badgeType = 'badge-cyan';
                      if (pct >= 80) badgeType = 'badge-success';
                      else if (pct < 40) badgeType = 'badge-danger'; // Custom danger badge
                      
                      return (
                        <tr key={att.id}>
                          <td>
                            <div style={{ fontWeight: '500', color: 'white' }}>{att.exam_title}</div>
                          </td>
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                              <span style={{ fontWeight: '600', color: pct >= (att.pass_percentage || 50) ? 'var(--success)' : 'var(--error)' }}>
                                {att.score} / {att.total_questions}
                              </span>
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                {pct}% Correct
                              </span>
                            </div>
                          </td>
                          <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                            {formatDate(att.completed_at)}
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '8px' }}>
                              <button 
                                onClick={() => onViewReview(att.id)}
                                className="btn btn-secondary"
                                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                              >
                                Review Answers
                              </button>
                              <button 
                                onClick={() => fetchLeaderboard(att.exam_id, att.exam_title)}
                                className="btn btn-secondary"
                                style={{ padding: '6px 12px', fontSize: '0.8rem', borderColor: 'var(--accent-cyan)', color: 'var(--accent-cyan)' }}
                              >
                                Standings
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Start Confirmation Modal */}
      {selectedExam && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel glow-card">
            <h3 style={{ fontSize: '1.4rem', marginBottom: '16px', color: 'white' }}>Confirm Exam Access</h3>
            <p style={{ color: 'var(--text-secondary)', lineHeight: '1.5', marginBottom: '20px' }}>
              You are about to start <strong>{selectedExam.title}</strong>. 
              Please review the guidelines below before launching:
            </p>
            
            <div style={{ 
              background: 'rgba(245, 158, 11, 0.08)', 
              borderLeft: '4px solid var(--warning)', 
              padding: '16px', 
              borderRadius: '6px',
              fontSize: '0.875rem',
              lineHeight: '1.5',
              marginBottom: '24px',
              color: 'var(--text-primary)'
            }}>
              <ul style={{ paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <li>Time Limit: <strong>{selectedExam.duration_minutes} minutes</strong></li>
                <li>Questions count: <strong>{selectedExam.question_count} MCQs</strong></li>
                <li>The timer is running in the background and cannot be paused.</li>
                <li>If the time expires, your work will be submitted automatically.</li>
              </ul>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button onClick={() => setSelectedExam(null)} className="btn btn-secondary">
                Cancel
              </button>
              <button 
                onClick={() => {
                  onStartExam(selectedExam.id);
                  setSelectedExam(null);
                }} 
                className="btn btn-primary"
              >
                Launch Exam
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Leaderboard Modal */}
      {showLeaderboardModal && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel glow-card" style={{ maxWidth: '600px', width: '100%' }}>
            <h3 style={{ fontSize: '1.4rem', marginBottom: '4px', color: 'white' }}>🏆 Competitive Standings</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '24px' }}>
              Leaderboard for <strong>{leaderboardTitle}</strong> (Top Performances)
            </p>

            {loadingLeaderboard ? (
              <div style={{ padding: '30px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading standing table...</div>
            ) : leaderboardList.length === 0 ? (
              <div style={{ padding: '30px', textAlign: 'center', color: 'var(--text-secondary)', border: '1px dashed var(--border-glass)', borderRadius: '8px' }}>
                No completed attempts recorded for this exam yet.
              </div>
            ) : (
              <div className="table-container" style={{ maxHeight: '360px', overflowY: 'auto' }}>
                <table className="premium-table">
                  <thead>
                    <tr>
                      <th style={{ width: '80px' }}>Rank</th>
                      <th>Student Candidate</th>
                      <th>Accuracy Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaderboardList.map((row, idx) => {
                      const pct = Math.round((row.score / row.total_questions) * 100) || 0;
                      const isSelf = row.student_name === user.name;
                      
                      return (
                        <tr key={row.id} style={{ 
                          background: isSelf ? 'rgba(139, 92, 246, 0.12)' : undefined,
                          border: isSelf ? '1px solid rgba(139, 92, 246, 0.3)' : undefined
                        }}>
                          <td>
                            <span className={`badge ${
                              idx === 0 
                                ? 'badge-success' 
                                : idx === 1 
                                  ? 'badge-cyan' 
                                  : idx === 2 
                                    ? 'badge-purple' 
                                    : ''
                            }`} style={{ 
                              fontWeight: '700', 
                              fontSize: '0.85rem',
                              background: idx > 2 ? 'rgba(255,255,255,0.03)' : undefined,
                              color: idx > 2 ? 'var(--text-secondary)' : undefined
                            }}>
                              {idx === 0 ? '🥇 #1' : idx === 1 ? '🥈 #2' : idx === 2 ? '🥉 #3' : `#${idx + 1}`}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <span style={{ fontWeight: isSelf ? '700' : '500', color: isSelf ? 'var(--primary-hover)' : 'white' }}>
                                {row.student_name} {isSelf && ' (You)'}
                              </span>
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                {row.student_department || 'General'}
                              </span>
                            </div>
                          </td>
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <span style={{ fontWeight: '700', color: pct >= (row.pass_percentage || 50) ? 'var(--success)' : 'var(--error)' }}>
                                {row.score} / {row.total_questions}
                              </span>
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{pct}% accuracy</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px', borderTop: '1px solid var(--border-glass)', paddingTop: '16px' }}>
              <button onClick={() => { setShowLeaderboardModal(false); setLeaderboardList([]); }} className="btn btn-secondary">
                Close Standings
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
