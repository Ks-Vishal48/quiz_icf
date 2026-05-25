import React, { useState, useEffect } from 'react';
import { BookOpen, Check, X, AlertCircle } from './Icons';

export default function ResponseReview({ attemptId, onBack, addToast }) {
  const [review, setReview] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReview();
  }, [attemptId]);

  const fetchReview = async () => {
    try {
      const response = await fetch(`/api/attempts/${attemptId}/review`);
      if (!response.ok) throw new Error('Failed to load exam review');
      const data = await response.json();
      setReview(data);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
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

  if (loading) {
    return (
      <div className="glass-panel" style={{ padding: '60px', textAlign: 'center', color: 'var(--text-secondary)' }}>
        Loading student responses and scorecard...
      </div>
    );
  }

  if (!review) {
    return (
      <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
        Failed to load review data.
        <button onClick={onBack} className="btn btn-secondary" style={{ marginTop: '20px' }}>
          Back to List
        </button>
      </div>
    );
  }

  const { attempt, questions } = review;
  const pct = Math.round((attempt.score / attempt.total_questions) * 100) || 0;

  return (
    <div className="animate-fade-in">
      {/* Review Header Panel */}
      <div className="glass-panel review-header" style={{ padding: '32px' }}>
        <button onClick={onBack} className="btn btn-secondary" style={{ marginBottom: '24px', padding: '8px 16px', fontSize: '0.85rem' }}>
          ← Back to Dashboard
        </button>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '20px' }}>
          <div>
            <h2 style={{ fontSize: '1.75rem', color: 'white', marginBottom: '6px' }}>{attempt.exam_title}</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginBottom: '12px' }}>{attempt.exam_description || 'Detailed candidate evaluation response sheet.'}</p>
            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
              <span>Student Name: <strong style={{ color: 'white' }}>{attempt.student_name}</strong></span>
              <span>• Login ID: <strong style={{ color: 'white' }}>{attempt.student_username}</strong></span>
              {attempt.student_department && <span>• Dept: <strong style={{ color: 'white' }}>{attempt.student_department}</strong></span>}
              <span>• Pass Target: <strong style={{ color: 'white' }}>{attempt.pass_percentage || 50}%</strong></span>
            </div>
          </div>

          <div className="review-stats-row" style={{ marginTop: '0' }}>
            <div className="review-stat-item" style={{ borderLeft: '4px solid var(--primary)' }}>
              <div className="review-stat-val" style={{ color: pct >= (attempt.pass_percentage || 50) ? 'var(--success)' : 'var(--error)' }}>
                {attempt.score} / {attempt.total_questions}
              </div>
              <div className="review-stat-lbl">Final Score</div>
            </div>

            <div className="review-stat-item" style={{ borderLeft: '4px solid var(--accent-cyan)' }}>
              <div className="review-stat-val">{pct}%</div>
              <div className="review-stat-lbl">Accuracy</div>
            </div>

            <div className="review-stat-item" style={{ borderLeft: '4px solid var(--text-muted)' }}>
              <div className="review-stat-val" style={{ fontSize: '1rem', paddingTop: '6px', paddingBottom: '6px' }}>
                {formatDate(attempt.completed_at)}
              </div>
              <div className="review-stat-lbl">Completed Date</div>
            </div>
          </div>
        </div>
      </div>

      {/* Question Review List */}
      <h3 style={{ fontSize: '1.2rem', color: 'white', marginTop: '32px', marginBottom: '20px' }}>
        Question-by-Question Response Review
      </h3>

      <div className="review-questions-list">
        {questions.map((q, idx) => {
          const isSkipped = q.selected_option === null;
          const isCorrect = q.is_correct === 1;
          
          return (
            <div key={q.id} className="glass-panel review-question-card animate-fade-in" style={{ 
              borderColor: isSkipped 
                ? 'var(--warning-border)' 
                : isCorrect 
                  ? 'var(--success-border)' 
                  : 'var(--error-border)'
            }}>
              {/* Card Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', marginBottom: '16px' }}>
                <span className="quiz-question-number">Question {idx + 1}</span>
                <span className="badge badge-cyan">{q.topic}</span>
              </div>

              {/* Question Text */}
              <div className="quiz-question-text" style={{ fontSize: '1.15rem', marginBottom: '24px' }}>
                {q.question}
              </div>

              {/* Options Grid */}
              <div className="review-options">
                {/* Option A */}
                {q.option_a && (
                  <div className={`review-option 
                    ${q.correct_option === 'A' ? 'correct-answer' : ''} 
                    ${q.selected_option === 'A' && q.correct_option !== 'A' ? 'wrong-answer' : ''}
                  `}>
                    <div className="option-badge">A</div>
                    <div className="quiz-option-text">{q.option_a}</div>
                    
                    {q.correct_option === 'A' && (
                      <span className="review-badge" style={{ background: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Check size={14} className="review-badge-icon" />
                      </span>
                    )}
                    {q.selected_option === 'A' && q.correct_option !== 'A' && (
                      <span className="review-badge" style={{ background: 'var(--error)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <X size={14} className="review-badge-icon" />
                      </span>
                    )}
                  </div>
                )}

                {/* Option B */}
                {q.option_b && (
                  <div className={`review-option 
                    ${q.correct_option === 'B' ? 'correct-answer' : ''} 
                    ${q.selected_option === 'B' && q.correct_option !== 'B' ? 'wrong-answer' : ''}
                  `}>
                    <div className="option-badge">B</div>
                    <div className="quiz-option-text">{q.option_b}</div>
                    
                    {q.correct_option === 'B' && (
                      <span className="review-badge" style={{ background: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Check size={14} className="review-badge-icon" />
                      </span>
                    )}
                    {q.selected_option === 'B' && q.correct_option !== 'B' && (
                      <span className="review-badge" style={{ background: 'var(--error)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <X size={14} className="review-badge-icon" />
                      </span>
                    )}
                  </div>
                )}

                {/* Option C */}
                {q.option_c && (
                  <div className={`review-option 
                    ${q.correct_option === 'C' ? 'correct-answer' : ''} 
                    ${q.selected_option === 'C' && q.correct_option !== 'C' ? 'wrong-answer' : ''}
                  `}>
                    <div className="option-badge">C</div>
                    <div className="quiz-option-text">{q.option_c}</div>
                    
                    {q.correct_option === 'C' && (
                      <span className="review-badge" style={{ background: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Check size={14} className="review-badge-icon" />
                      </span>
                    )}
                    {q.selected_option === 'C' && q.correct_option !== 'C' && (
                      <span className="review-badge" style={{ background: 'var(--error)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <X size={14} className="review-badge-icon" />
                      </span>
                    )}
                  </div>
                )}

                {/* Option D */}
                {q.option_d && (
                  <div className={`review-option 
                    ${q.correct_option === 'D' ? 'correct-answer' : ''} 
                    ${q.selected_option === 'D' && q.correct_option !== 'D' ? 'wrong-answer' : ''}
                  `}>
                    <div className="option-badge">D</div>
                    <div className="quiz-option-text">{q.option_d}</div>
                    
                    {q.correct_option === 'D' && (
                      <span className="review-badge" style={{ background: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Check size={14} className="review-badge-icon" />
                      </span>
                    )}
                    {q.selected_option === 'D' && q.correct_option !== 'D' && (
                      <span className="review-badge" style={{ background: 'var(--error)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <X size={14} className="review-badge-icon" />
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Informative Messages */}
              {isSkipped && (
                <div className="skipped-info">
                  <AlertCircle size={14} />
                  <span>Question was skipped (no points awarded).</span>
                </div>
              )}

              {q.tips && (
                <div className="tips-box">
                  <strong>Explanation Tip:</strong> {q.tips}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
