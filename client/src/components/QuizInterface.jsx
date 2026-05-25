import React, { useState, useEffect, useRef } from 'react';
import { BookOpen, Clock, AlertCircle } from './Icons';

export default function QuizInterface({ user, examId, onExamCompleted, addToast }) {
  const [exam, setExam] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [attemptId, setAttemptId] = useState(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({}); // { [question_id]: 'A' | 'B' | 'C' | 'D' }
  const [flagged, setFlagged] = useState({}); // { [question_id]: boolean }
  const [timeLeft, setTimeLeft] = useState(0); // in seconds
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  const timerRef = useRef(null);

  // Initialize and fetch the exam questions from the start-exam endpoint
  useEffect(() => {
    startExam();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Tick down timer
  useEffect(() => {
    if (timeLeft > 0 && !submitting) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            // Auto submit when time runs out
            autoSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [timeLeft, submitting]);

  const startExam = async () => {
    try {
      const response = await fetch(`/api/exams/${examId}/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ student_id: user.id })
      });

      if (!response.ok) throw new Error('Failed to start exam');
      const data = await response.json();

      setExam(data.exam);
      setQuestions(data.questions);
      setAttemptId(data.attempt_id);
      setTimeLeft(data.exam.duration_minutes * 60);
      
      // Initialize empty answers state
      const initialAnswers = {};
      data.questions.forEach(q => {
        initialAnswers[q.id] = null;
      });
      setAnswers(initialAnswers);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOption = (optionLetter) => {
    const q = questions[currentIdx];
    setAnswers(prev => ({
      ...prev,
      [q.id]: optionLetter
    }));
  };

  const handleClearResponse = () => {
    const q = questions[currentIdx];
    setAnswers(prev => ({
      ...prev,
      [q.id]: null
    }));
  };

  const handleToggleFlag = () => {
    const q = questions[currentIdx];
    setFlagged(prev => ({
      ...prev,
      [q.id]: !prev[q.id]
    }));
  };

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const getAnswersPayload = () => {
    return Object.keys(answers).map(qId => ({
      question_id: parseInt(qId),
      selected_option: answers[qId]
    }));
  };

  const submitExam = async (isAuto = false) => {
    if (submitting) return;
    setSubmitting(true);
    if (timerRef.current) clearInterval(timerRef.current);

    try {
      const payload = getAnswersPayload();
      const response = await fetch(`/api/attempts/${attemptId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: payload })
      });

      if (!response.ok) throw new Error('Submission failed');
      const data = await response.json();

      addToast(isAuto ? 'Time expired! Test submitted.' : 'Exam submitted successfully.', 'success');
      onExamCompleted(data.score, data.total_questions);
    } catch (err) {
      addToast(err.message, 'error');
      setSubmitting(false);
    }
  };

  const autoSubmit = () => {
    submitExam(true);
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)' }}>
        <div style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
          <h2 style={{ marginBottom: '10px' }}>Loading Examination Interface...</h2>
          <p>Please do not refresh or close this tab.</p>
        </div>
      </div>
    );
  }

  if (!questions || questions.length === 0) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)', padding: '20px' }}>
        <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)', maxWidth: '460px', width: '100%' }}>
          <h2 style={{ marginBottom: '12px', color: 'white' }}>No Questions Loaded</h2>
          <p style={{ marginBottom: '24px', lineHeight: '1.5' }}>This exam currently has no questions assigned or there was a server retrieval error.</p>
          <button onClick={() => onExamCompleted(0, 0)} className="btn btn-primary" style={{ width: '100%' }}>
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentIdx];
  const totalQuestions = questions.length;
  const answeredCount = Object.values(answers).filter(v => v !== null).length;
  const progressPct = Math.round((answeredCount / totalQuestions) * 100) || 0;
  
  // Timer urgency
  const isTimeUrgent = timeLeft < 60;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header className="dashboard-header" style={{ position: 'relative' }}>
        <div className="dashboard-logo">
          <BookOpen size={24} />
          <span>{exam?.title}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ textAlign: 'right' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>PROGRESS</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '100px', height: '6px', background: 'rgba(255,255,255,0.06)', borderRadius: '3px', overflow: 'hidden' }}>
                <div style={{ width: `${progressPct}%`, height: '100%', background: 'var(--success)' }}></div>
              </div>
              <span style={{ fontSize: '0.85rem', fontWeight: '600' }}>{answeredCount}/{totalQuestions}</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Grid Layout */}
      <main className="dashboard-container" style={{ flexGrow: 1, padding: '24px 40px' }}>
        <div className="quiz-layout">
          {/* Main Question Panel */}
          <div className="glass-panel quiz-main-container animate-fade-in">
            <div className="quiz-question-number">
              Question {currentIdx + 1} of {totalQuestions}
              {flagged[currentQuestion.id] && (
                <span className="badge badge-purple" style={{ marginLeft: '12px' }}>Flagged for Review</span>
              )}
            </div>

            <div className="quiz-question-text">
              {currentQuestion.question}
            </div>

            <div className="quiz-options-container">
              {/* Option A */}
              {currentQuestion.option_a && (
                <button 
                  onClick={() => handleSelectOption('A')}
                  className={`quiz-option-btn ${answers[currentQuestion.id] === 'A' ? 'selected' : ''}`}
                >
                  <div className="option-badge">A</div>
                  <div className="quiz-option-text">{currentQuestion.option_a}</div>
                </button>
              )}

              {/* Option B */}
              {currentQuestion.option_b && (
                <button 
                  onClick={() => handleSelectOption('B')}
                  className={`quiz-option-btn ${answers[currentQuestion.id] === 'B' ? 'selected' : ''}`}
                >
                  <div className="option-badge">B</div>
                  <div className="quiz-option-text">{currentQuestion.option_b}</div>
                </button>
              )}

              {/* Option C */}
              {currentQuestion.option_c && (
                <button 
                  onClick={() => handleSelectOption('C')}
                  className={`quiz-option-btn ${answers[currentQuestion.id] === 'C' ? 'selected' : ''}`}
                >
                  <div className="option-badge">C</div>
                  <div className="quiz-option-text">{currentQuestion.option_c}</div>
                </button>
              )}

              {/* Option D */}
              {currentQuestion.option_d && (
                <button 
                  onClick={() => handleSelectOption('D')}
                  className={`quiz-option-btn ${answers[currentQuestion.id] === 'D' ? 'selected' : ''}`}
                >
                  <div className="option-badge">D</div>
                  <div className="quiz-option-text">{currentQuestion.option_d}</div>
                </button>
              )}
            </div>

            {/* Footer buttons */}
            <div className="quiz-actions-footer">
              <div style={{ display: 'flex', gap: '12px' }}>
                <button 
                  onClick={() => setCurrentIdx(prev => Math.max(0, prev - 1))}
                  className="btn btn-secondary"
                  disabled={currentIdx === 0}
                  style={{ opacity: currentIdx === 0 ? 0.4 : 1, cursor: currentIdx === 0 ? 'not-allowed' : 'pointer' }}
                >
                  Previous
                </button>
                <button 
                  onClick={handleClearResponse}
                  className="btn btn-secondary"
                  disabled={answers[currentQuestion.id] === null}
                  style={{ opacity: answers[currentQuestion.id] === null ? 0.4 : 1, color: '#fca5a5' }}
                >
                  Clear Selection
                </button>
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <button 
                  onClick={handleToggleFlag}
                  className="btn btn-secondary"
                  style={{ borderColor: flagged[currentQuestion.id] ? 'var(--primary)' : '' }}
                >
                  {flagged[currentQuestion.id] ? 'Unflag Question' : 'Flag for Review'}
                </button>

                {currentIdx < totalQuestions - 1 ? (
                  <button 
                    onClick={() => setCurrentIdx(prev => prev + 1)}
                    className="btn btn-primary"
                  >
                    Next Question
                  </button>
                ) : (
                  <button 
                    onClick={() => setShowSubmitModal(true)}
                    className="btn btn-primary"
                    style={{ background: 'var(--success)', boxShadow: '0 4px 14px rgba(16, 185, 129, 0.3)' }}
                  >
                    Submit Examination
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right Sidebar */}
          <div className="glass-panel quiz-sidebar">
            {/* Timer */}
            <div className={`timer-box ${isTimeUrgent ? 'timer-warning' : ''}`}>
              <Clock size={20} />
              <span>{formatTime(timeLeft)}</span>
            </div>

            <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '12px', fontWeight: '600', textTransform: 'uppercase' }}>
              Question Navigator
            </h4>

            {/* Navigator Grid */}
            <div className="question-nav-grid">
              {questions.map((q, idx) => {
                let statusClass = '';
                if (idx === currentIdx) statusClass = 'active';
                else if (answers[q.id] !== null) statusClass = 'answered';
                else if (flagged[q.id]) statusClass = 'flagged';

                return (
                  <button 
                    key={q.id}
                    onClick={() => setCurrentIdx(idx)}
                    className={`nav-circle ${statusClass}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            {/* Legend */}
            <div className="legend-container">
              <div className="legend-item">
                <div className="legend-dot" style={{ borderColor: 'var(--primary)', boxShadow: '0 0 4px var(--primary-glow)' }}></div>
                <span>Current Question</span>
              </div>
              <div className="legend-item">
                <div className="legend-dot answered"></div>
                <span>Answered</span>
              </div>
              <div className="legend-item">
                <div className="legend-dot flagged"></div>
                <span>Flagged for Review</span>
              </div>
              <div className="legend-item">
                <div className="legend-dot unvisited"></div>
                <span>Unanswered</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel glow-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px', color: 'var(--warning)' }}>
              <AlertCircle size={28} />
              <h3 style={{ fontSize: '1.4rem', color: 'white' }}>Submit Quiz?</h3>
            </div>
            
            <p style={{ color: 'var(--text-secondary)', lineHeight: '1.5', marginBottom: '20px' }}>
              Are you sure you want to finish and submit your exam? 
              Please review your summary below:
            </p>

            <div style={{ 
              background: 'rgba(255,255,255,0.03)', 
              border: '1px solid var(--border-glass)', 
              borderRadius: '8px', 
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              fontSize: '0.9rem',
              marginBottom: '24px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Total Questions:</span>
                <span style={{ fontWeight: '600' }}>{totalQuestions}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Answered:</span>
                <span style={{ fontWeight: '600', color: 'var(--success)' }}>{answeredCount}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Unanswered / Skipped:</span>
                <span style={{ fontWeight: '600', color: answeredCount < totalQuestions ? 'var(--warning)' : 'var(--text-primary)' }}>
                  {totalQuestions - answeredCount}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button 
                onClick={() => setShowSubmitModal(false)} 
                className="btn btn-secondary"
                disabled={submitting}
              >
                Go Back
              </button>
              <button 
                onClick={() => {
                  setShowSubmitModal(false);
                  submitExam();
                }} 
                className="btn btn-primary"
                style={{ background: 'var(--success)', color: 'white' }}
                disabled={submitting}
              >
                {submitting ? 'Submitting...' : 'Yes, Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
