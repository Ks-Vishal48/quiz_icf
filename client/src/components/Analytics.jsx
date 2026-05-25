import React, { useState, useEffect } from 'react';
import { Eye, Search, BookOpen, Clock, User } from './Icons';

export default function Analytics({ onViewReview, addToast }) {
  const [attempts, setAttempts] = useState([]);
  const [exams, setExams] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState('All');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchAttempts();
    fetchExams();
  }, []);

  const fetchAttempts = async () => {
    try {
      const response = await fetch('/api/attempts');
      if (!response.ok) throw new Error('Failed to load score history');
      const data = await response.json();
      setAttempts(data);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchExams = async () => {
    try {
      const response = await fetch('/api/exams');
      if (response.ok) {
        const data = await response.json();
        setExams(data);
      }
    } catch (err) {
      console.error('Failed to load exams', err);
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

  // Find selected exam object
  const selectedExam = exams.find(e => e.id.toString() === selectedExamId);

  // Filter attempts by exam
  const examFilteredAttempts = selectedExamId === 'All'
    ? attempts
    : attempts.filter(att => att.exam_title === (selectedExam ? selectedExam.title : ''));

  // Further search filter
  const filteredAttempts = examFilteredAttempts.filter(att => 
    att.student_name.toLowerCase().includes(search.toLowerCase()) ||
    att.student_username.toLowerCase().includes(search.toLowerCase()) ||
    att.exam_title.toLowerCase().includes(search.toLowerCase()) ||
    (att.student_department && att.student_department.toLowerCase().includes(search.toLowerCase()))
  );

  // Sort by accuracy DESC for Ranking Board if single exam is selected
  const finalAttempts = selectedExamId === 'All'
    ? filteredAttempts
    : [...filteredAttempts].sort((a, b) => {
        const accA = a.score / a.total_questions;
        const accB = b.score / b.total_questions;
        if (accB !== accA) return accB - accA;
        return new Date(a.completed_at) - new Date(b.completed_at);
      });

  // Calculate metrics for selected exam
  const passPercentage = selectedExam ? (selectedExam.pass_percentage || 50) : 50;
  const totalCount = examFilteredAttempts.length;
  const passedCount = examFilteredAttempts.filter(att => Math.round((att.score / att.total_questions) * 100) >= passPercentage).length;
  const failedCount = totalCount - passedCount;
  const passRate = totalCount > 0 ? Math.round((passedCount / totalCount) * 100) : 0;
  const failRate = totalCount > 0 ? 100 - passRate : 0;

  const avgScore = totalCount > 0 
    ? Math.round(examFilteredAttempts.reduce((acc, curr) => acc + (curr.score / curr.total_questions) * 100, 0) / totalCount) 
    : 0;

  const highestScore = totalCount > 0 
    ? Math.max(...examFilteredAttempts.map(att => Math.round((att.score / att.total_questions) * 100))) 
    : 0;

  const lowestScore = totalCount > 0 
    ? Math.min(...examFilteredAttempts.map(att => Math.round((att.score / att.total_questions) * 100))) 
    : 0;

  return (
    <div>
      {/* Exam Filter Dropdown Bar */}
      <div className="glass-panel" style={{ padding: '20px', marginBottom: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <BookOpen size={18} style={{ color: 'var(--primary-hover)' }} />
            <span style={{ fontWeight: '600', color: 'white' }}>Performance Filter:</span>
          </div>
          <select 
            className="form-select" 
            value={selectedExamId}
            onChange={(e) => setSelectedExamId(e.target.value)}
            style={{ width: '360px', padding: '8px 16px', background: 'rgba(25, 20, 48, 0.6)' }}
          >
            <option value="All">All Examinations combined</option>
            {exams.map(e => (
              <option key={e.id} value={e.id}>{e.title}</option>
            ))}
          </select>
        </div>

        {/* Detailed Performance Analytics - Only shows when a specific exam is selected */}
        {selectedExamId !== 'All' && (
          <div className="animate-fade-in" style={{ borderTop: '1px solid var(--border-glass)', paddingTop: '20px', marginTop: '4px' }}>
            <h4 style={{ color: 'white', fontSize: '1rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              📊 Detailed Analytics for: <span style={{ color: 'var(--accent-cyan)' }}>{selectedExam?.title}</span>
            </h4>

            {totalCount === 0 ? (
              <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                No attempts recorded yet for this exam.
              </div>
            ) : (
              <div>
                {/* 4 Cards Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '20px' }}>
                  <div style={{ background: 'rgba(25, 20, 48, 0.4)', border: '1px solid var(--border-glass)', borderRadius: '10px', padding: '16px', borderLeft: '4px solid var(--primary)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '4px' }}>Attempts Count</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: '700', color: 'white' }}>{totalCount}</div>
                  </div>
                  <div style={{ background: 'rgba(25, 20, 48, 0.4)', border: '1px solid var(--border-glass)', borderRadius: '10px', padding: '16px', borderLeft: '4px solid var(--accent-cyan)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '4px' }}>Class Average</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: '700', color: 'var(--accent-cyan)' }}>{avgScore}%</div>
                  </div>
                  <div style={{ background: 'rgba(25, 20, 48, 0.4)', border: '1px solid var(--border-glass)', borderRadius: '10px', padding: '16px', borderLeft: '4px solid var(--success)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '4px' }}>Highest Accuracy</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: '700', color: 'var(--success)' }}>{highestScore}%</div>
                  </div>
                  <div style={{ background: 'rgba(25, 20, 48, 0.4)', border: '1px solid var(--border-glass)', borderRadius: '10px', padding: '16px', borderLeft: '4px solid var(--error)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '4px' }}>Lowest Accuracy</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: '700', color: 'var(--error)' }}>{lowestScore}%</div>
                  </div>
                </div>

                {/* Pass/Fail Progress Bar */}
                <div style={{ background: 'rgba(25, 20, 48, 0.3)', border: '1px solid var(--border-glass)', borderRadius: '10px', padding: '16px 20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.85rem' }}>
                    <span style={{ color: 'var(--success)', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      🟢 Passed: {passedCount} Candidates ({passRate}%)
                    </span>
                    <span style={{ color: 'var(--error)', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      🔴 Failed: {failedCount} Candidates ({failRate}%)
                    </span>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.04)', borderRadius: '4px', overflow: 'hidden', display: 'flex' }}>
                    <div style={{ width: `${passRate}%`, background: 'var(--success)', height: '100%', transition: 'width 0.4s ease' }}></div>
                    <div style={{ width: `${failRate}%`, background: 'var(--error)', height: '100%', transition: 'width 0.4s ease' }}></div>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '8px', textAlign: 'center' }}>
                    Passing threshold is configured at {passPercentage}% score or accuracy.
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Search Filter Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', gap: '16px', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', width: '340px' }}>
          <input 
            type="text" 
            className="form-input" 
            placeholder="Search by student, ID, dept or exam..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: '44px' }}
          />
          <Search size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
        </div>

        <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          {selectedExamId === 'All' ? 'Total Submissions: ' : 'Attempts Matching Filter: '} 
          <strong>{finalAttempts.length} attempts</strong>
        </div>
      </div>

      {/* Table grid */}
      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading submissions...</div>
      ) : finalAttempts.length === 0 ? (
        <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
          {search ? 'No quiz attempts match your search query.' : 'No student quiz submissions recorded yet for this selection.'}
        </div>
      ) : (
        <div className="table-container">
          <table className="premium-table">
            <thead>
              <tr>
                {selectedExamId !== 'All' && <th style={{ width: '80px' }}>Rank</th>}
                <th>Student</th>
                {selectedExamId === 'All' && <th>Exam Title</th>}
                <th>Score Achieved</th>
                <th>Date Completed</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {finalAttempts.map((att, idx) => {
                const pct = Math.round((att.score / att.total_questions) * 100) || 0;
                
                return (
                  <tr key={att.id}>
                    {selectedExamId !== 'All' && (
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
                    )}
                    <td>
                      <div>
                        <div style={{ fontWeight: '600', color: 'white' }}>{att.student_name}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          Login ID: {att.student_username} {att.student_department ? `• Dept: ${att.student_department}` : ''}
                        </div>
                      </div>
                    </td>
                    {selectedExamId === 'All' && (
                      <td>
                        <div style={{ fontWeight: '500' }}>{att.exam_title}</div>
                      </td>
                    )}
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        <span style={{ fontWeight: '700', color: pct >= (att.pass_percentage || 50) ? 'var(--success)' : 'var(--error)' }}>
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
                    <td style={{ textAlign: 'right' }}>
                      <button 
                        onClick={() => onViewReview(att.id)}
                        className="btn btn-secondary"
                        style={{ padding: '8px 16px', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                      >
                        <Eye size={14} />
                        View Report
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
