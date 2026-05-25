import React, { useState, useEffect } from 'react';
import { Plus, Trash, BookOpen, Clock, RefreshCw, Search, Eye, Check } from './Icons';

export default function ExamManagement({ addToast }) {
  const [exams, setExams] = useState([]);
  const [topics, setTopics] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [loadingExams, setLoadingExams] = useState(true);
  const [reloadingQuestions, setReloadingQuestions] = useState(false);

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [duration, setDuration] = useState(30);
  const [selectionMode, setSelectionMode] = useState('auto'); // 'auto' or 'manual'
  const [autoCount, setAutoCount] = useState(10);
  const [selectedTopic, setSelectedTopic] = useState('All');
  const [selectedQuestionIds, setSelectedQuestionIds] = useState([]);
  const [saving, setSaving] = useState(false);
  const [difficulty, setDifficulty] = useState('Medium');
  const [passPercentage, setPassPercentage] = useState(50);
  
  // Manual question list states
  const [questionSearch, setQuestionSearch] = useState('');

  // States to view exam questions list
  const [viewingExam, setViewingExam] = useState(null);
  const [examQuestions, setExamQuestions] = useState([]);
  const [loadingQuestionsList, setLoadingQuestionsList] = useState(false);

  // States for manual custom question entry inside Create Exam modal
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [newQText, setNewQText] = useState('');
  const [newQOptA, setNewQOptA] = useState('');
  const [newQOptB, setNewQOptB] = useState('');
  const [newQOptC, setNewQOptC] = useState('');
  const [newQOptD, setNewQOptD] = useState('');
  const [newQAns, setNewQAns] = useState('A');
  const [newQTopic, setNewQTopic] = useState('');
  const [newQTips, setNewQTips] = useState('');
  const [savingCustomQ, setSavingCustomQ] = useState(false);
  const [sessionCustomQCount, setSessionCustomQCount] = useState(0);

  const fetchExamQuestions = async (exam) => {
    setViewingExam(exam);
    setLoadingQuestionsList(true);
    try {
      const response = await fetch(`/api/exams/${exam.id}`);
      if (!response.ok) throw new Error('Failed to load exam details');
      const data = await response.json();
      setExamQuestions(data.questions || []);
    } catch (err) {
      addToast(err.message, 'error');
      setViewingExam(null);
    } finally {
      setLoadingQuestionsList(false);
    }
  };

  const handleCreateCustomQuestion = async (e) => {
    e.preventDefault();
    if (!newQText.trim() || !newQOptA.trim() || !newQOptB.trim()) {
      addToast('Question text, Option A, and Option B are required', 'error');
      return;
    }

    setSavingCustomQ(true);
    try {
      let correctOptionText = '';
      if (newQAns === 'A') correctOptionText = newQOptA;
      else if (newQAns === 'B') correctOptionText = newQOptB;
      else if (newQAns === 'C') correctOptionText = newQOptC;
      else if (newQAns === 'D') correctOptionText = newQOptD;

      const payload = {
        question: newQText.trim(),
        option_a: newQOptA.trim(),
        option_b: newQOptB.trim(),
        option_c: newQOptC.trim(),
        option_d: newQOptD.trim(),
        answer: correctOptionText.trim(),
        topic: newQTopic.trim() || 'Custom Questions',
        tips: newQTips.trim()
      };

      const response = await fetch('/api/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to save question');

      addToast('Custom question added to bank successfully!', 'success');
      
      // Auto-select this newly created question for our manual selection list
      setSelectedQuestionIds(prev => [...prev, data.id]);
      setSessionCustomQCount(prev => prev + 1);
      
      // Re-fetch questions bank so it displays in the lists
      await fetchQuestions();
      await fetchTopics();

      // Clear custom question fields but preserve topic category for speed
      setNewQText('');
      setNewQOptA('');
      setNewQOptB('');
      setNewQOptC('');
      setNewQOptD('');
      setNewQAns('A');
      setNewQTips('');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSavingCustomQ(false);
    }
  };

  useEffect(() => {
    fetchExams();
    fetchTopics();
    fetchQuestions();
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

  const fetchTopics = async () => {
    try {
      const response = await fetch('/api/topics');
      if (!response.ok) throw new Error('Failed to load topics');
      const data = await response.json();
      setTopics(data);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const fetchQuestions = async () => {
    try {
      const response = await fetch('/api/questions');
      if (!response.ok) throw new Error('Failed to load questions database');
      const data = await response.json();
      setQuestions(data);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleImportFiles = async () => {
    if (!window.confirm('This will wipe existing question changes and re-parse all quiz text files from your Documents folder. Continue?')) {
      return;
    }

    setReloadingQuestions(true);
    try {
      const response = await fetch('/api/questions/import', { method: 'POST' });
      if (!response.ok) throw new Error('Failed to import files');
      const data = await response.json();
      addToast(data.message, 'success');
      fetchTopics();
      fetchQuestions();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setReloadingQuestions(false);
    }
  };

  const handleDeleteExam = async (id, examTitle) => {
    if (!window.confirm(`Are you sure you want to delete exam "${examTitle}"?`)) {
      return;
    }

    try {
      const response = await fetch(`/api/exams/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete exam');
      addToast(`Exam "${examTitle}" deleted`, 'success');
      fetchExams();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleOpenAdd = () => {
    setTitle('');
    setDescription('');
    setDuration(30);
    setSelectionMode('auto');
    setAutoCount(10);
    setSelectedTopic('All');
    setSelectedQuestionIds([]);
    setQuestionSearch('');
    setSessionCustomQCount(0);
    setDifficulty('Medium');
    setPassPercentage(50);
    setShowModal(true);
  };

  const toggleSelectQuestion = (id) => {
    setSelectedQuestionIds(prev => 
      prev.includes(id) 
        ? prev.filter(qId => qId !== id) 
        : [...prev, id]
    );
  };

  const handleCreateExam = async (e) => {
    e.preventDefault();
    if (!title.trim() || !duration) {
      addToast('Title and duration are required', 'error');
      return;
    }

    if (selectionMode === 'manual' && selectedQuestionIds.length === 0) {
      addToast('Please select at least one question', 'error');
      return;
    }

    if (selectionMode === 'auto' && (!autoCount || autoCount <= 0)) {
      addToast('Please enter a valid question count', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        duration_minutes: parseInt(duration),
        difficulty,
        pass_percentage: parseInt(passPercentage),
        selection_mode: selectionMode,
        topic: selectedTopic === 'All' ? '' : selectedTopic,
        count: parseInt(autoCount),
        question_ids: selectedQuestionIds
      };

      const response = await fetch('/api/exams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to create exam');
      }

      addToast(`Exam "${title}" created successfully!`, 'success');
      setShowModal(false);
      fetchExams();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  // Filter questions for manual builder search
  const filteredQuestions = questions.filter(q => 
    q.question.toLowerCase().includes(questionSearch.toLowerCase()) ||
    (q.topic && q.topic.toLowerCase().includes(questionSearch.toLowerCase()))
  );

  return (
    <div>
      {/* Header Utilities */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
          Total Question Bank: <strong>{questions.length} questions</strong> across <strong>{topics.length} topics</strong>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button 
            onClick={handleImportFiles} 
            className="btn btn-secondary"
            disabled={reloadingQuestions}
            style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            <RefreshCw size={16} className={reloadingQuestions ? 'animate-spin' : ''} />
            Reload Default Questions
          </button>
          
          <button onClick={handleOpenAdd} className="btn btn-primary">
            <Plus size={18} />
            Create Exam
          </button>
        </div>
      </div>

      {/* Exam Listings */}
      {loadingExams ? (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading examinations...</div>
      ) : exams.length === 0 ? (
        <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
          No exams created yet. Click "Create Exam" to build one!
        </div>
      ) : (
        <div className="dashboard-grid">
          {exams.map(exam => (
            <div key={exam.id} className="glass-panel exam-card">
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <h4 
                    onClick={() => fetchExamQuestions(exam)}
                    className="exam-card-title clickable-exam-title"
                    style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}
                    title="Click to view exam questions"
                  >
                    {exam.title}
                  </h4>
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleDeleteExam(exam.id, exam.title); }}
                    className="btn-icon btn-icon-danger"
                    title="Delete Exam"
                    style={{ flexShrink: 0 }}
                  >
                    <Trash size={15} />
                  </button>
                </div>
                <p className="exam-card-desc">{exam.description || 'No description provided.'}</p>
              </div>

              <div className="exam-card-footer">
                <div className="exam-card-meta" style={{ flexWrap: 'wrap', gap: '6px' }}>
                  <span className="badge badge-purple" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Clock size={12} />
                    {exam.duration_minutes} Mins
                  </span>
                  <span className="badge badge-cyan">
                    {exam.question_count} Questions
                  </span>
                  <span className={`badge ${
                    exam.difficulty === 'Easy' 
                      ? 'badge-success' 
                      : exam.difficulty === 'Difficult' 
                        ? 'badge-danger' 
                        : 'badge-purple'
                  }`}>
                    {exam.difficulty || 'Medium'}
                  </span>
                  <span className="badge badge-cyan">
                    Pass: {exam.pass_percentage || 50}%
                  </span>
                </div>
                <button 
                  onClick={() => fetchExamQuestions(exam)}
                  className="btn btn-secondary"
                  style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                >
                  <Eye size={12} />
                  Questions
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Exam Modal */}
      {showModal && (
        <div className="modal-overlay">
          <form 
            onSubmit={handleCreateExam} 
            className="modal-content glass-panel glow-card"
            style={{ maxWidth: selectionMode === 'manual' ? '920px' : '500px', width: '100%', transition: 'all 0.3s ease' }}
          >
            <h3 style={{ fontSize: '1.4rem', marginBottom: '20px', color: 'white' }}>Create New Examination</h3>

            <div className="exam-creator-grid" style={{ gridTemplateColumns: selectionMode === 'manual' ? '1.1fr 1.3fr' : '1fr' }}>
              
              {/* Left Column: General Configuration */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="exTitle">Exam Title</label>
                  <input 
                    type="text" 
                    id="exTitle" 
                    className="form-input" 
                    placeholder="e.g. Basic Network MCQ Test"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    disabled={saving}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="exDesc">Description</label>
                  <textarea 
                    id="exDesc" 
                    className="form-input" 
                    rows="2"
                    placeholder="Provide exam details/guidelines..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    disabled={saving}
                    style={{ resize: 'none', fontFamily: 'inherit' }}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="exDur">Duration (Minutes)</label>
                  <input 
                    type="number" 
                    id="exDur" 
                    className="form-input" 
                    min="1"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    required
                    disabled={saving}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="exDifficulty">Exam Difficulty Level</label>
                  <select 
                    id="exDifficulty" 
                    className="form-select" 
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                    disabled={saving}
                  >
                    <option value="Easy">🟢 Easy</option>
                    <option value="Medium">🟡 Medium</option>
                    <option value="Difficult">🔴 Difficult</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="exPassPercentage">Passing Threshold (%)</label>
                  <input 
                    type="number" 
                    id="exPassPercentage" 
                    className="form-input" 
                    min="1"
                    max="100"
                    value={passPercentage}
                    onChange={(e) => setPassPercentage(e.target.value)}
                    required
                    disabled={saving}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Question Selection Mode</label>
                  <div className="role-selector" style={{ marginBottom: '0' }}>
                    <button 
                      type="button"
                      className={`role-btn ${selectionMode === 'auto' ? 'active' : ''}`}
                      onClick={() => { setSelectionMode('auto'); setShowCustomForm(false); }}
                      disabled={saving}
                    >
                      Automatic (Random)
                    </button>
                    <button 
                      type="button"
                      className={`role-btn ${selectionMode === 'manual' ? 'active' : ''}`}
                      onClick={() => setSelectionMode('manual')}
                      disabled={saving}
                    >
                      Manual Select
                    </button>
                  </div>
                </div>

                {/* Mode: Auto Fields */}
                {selectionMode === 'auto' && (
                  <div className="animate-fade-in" style={{ marginTop: '20px' }}>
                    <div className="form-group">
                      <label className="form-label">Filter Topic</label>
                      <select 
                        className="form-select" 
                        value={selectedTopic}
                        onChange={(e) => setSelectedTopic(e.target.value)}
                        disabled={saving}
                      >
                        <option value="All">All Topics ({questions.length} questions)</option>
                        {topics.map(topic => {
                          const topicQCount = questions.filter(q => q.topic === topic).length;
                          return (
                            <option key={topic} value={topic}>
                              {topic} ({topicQCount} Qs)
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Number of Questions</label>
                      <input 
                        type="number" 
                        className="form-input" 
                        min="1"
                        max={selectedTopic === 'All' ? questions.length : questions.filter(q => q.topic === selectedTopic).length}
                        value={autoCount}
                        onChange={(e) => setAutoCount(e.target.value)}
                        required
                        disabled={saving}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column (Visible only in Manual Mode): Manual Select Box & Custom Question Form */}
              {selectionMode === 'manual' && (
                <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', height: '100%', borderLeft: '1px solid var(--border-glass)', paddingLeft: '24px' }}>
                  {!showCustomForm ? (
                    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                        <span className="form-label" style={{ marginBottom: 0 }}>
                          Select Questions ({selectedQuestionIds.length} Selected)
                        </span>
                        <button 
                          type="button" 
                          onClick={() => setShowCustomForm(true)} 
                          className="btn btn-primary"
                          style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                        >
                          + Write Custom Question
                        </button>
                      </div>
                      
                      {/* Search inside selector */}
                      <div style={{ position: 'relative', marginBottom: '10px' }}>
                        <input 
                          type="text" 
                          className="form-input" 
                          placeholder="Search question pool..."
                          value={questionSearch}
                          onChange={(e) => setQuestionSearch(e.target.value)}
                          style={{ paddingLeft: '36px', paddingTop: '8px', paddingBottom: '8px', fontSize: '0.85rem' }}
                        />
                        <Search size={14} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                      </div>

                      <div className="questions-selector-box" style={{ flexGrow: 1, maxHeight: '280px' }}>
                        {filteredQuestions.map(q => {
                          const isChecked = selectedQuestionIds.includes(q.id);
                          return (
                            <div 
                              key={q.id} 
                              onClick={() => toggleSelectQuestion(q.id)}
                              className={`question-select-item ${isChecked ? 'selected' : ''}`}
                            >
                              <input 
                                type="checkbox" 
                                checked={isChecked}
                                onChange={() => {}} // Handled by parent container click
                                style={{ marginTop: '3px', cursor: 'pointer' }}
                              />
                              <div style={{ fontSize: '0.85rem', lineHeight: '1.4' }}>
                                <div style={{ color: 'white', fontWeight: '500', marginBottom: '3px' }}>{q.question}</div>
                                <div style={{ color: 'var(--accent-cyan)', fontSize: '0.75rem' }}>{q.topic}</div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    /* Sub-form: Manually Input Questions */
                    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', height: '100%', maxHeight: '420px', overflowY: 'auto', paddingRight: '4px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                        <h4 style={{ color: 'white', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          Add Custom Question
                          {sessionCustomQCount > 0 && (
                            <span className="badge badge-success" style={{ fontSize: '0.75rem', padding: '2px 8px' }}>
                              {sessionCustomQCount} Added
                            </span>
                          )}
                        </h4>
                        <button 
                          type="button" 
                          onClick={() => { setShowCustomForm(false); setSessionCustomQCount(0); }} 
                          className="btn btn-secondary"
                          style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                        >
                          Finish & Back to List
                        </button>
                      </div>

                      <div className="form-group" style={{ marginBottom: '12px' }}>
                        <label className="form-label">Question Text</label>
                        <input 
                          type="text" 
                          className="form-input" 
                          placeholder="Type your multiple choice question here..."
                          value={newQText}
                          onChange={(e) => setNewQText(e.target.value)}
                          required
                          disabled={savingCustomQ}
                          style={{ fontSize: '0.85rem', padding: '8px 12px' }}
                        />
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">Option A</label>
                          <input 
                            type="text" 
                            className="form-input" 
                            placeholder="Choice A"
                            value={newQOptA}
                            onChange={(e) => setNewQOptA(e.target.value)}
                            required
                            disabled={savingCustomQ}
                            style={{ fontSize: '0.85rem', padding: '8px 12px' }}
                          />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">Option B</label>
                          <input 
                            type="text" 
                            className="form-input" 
                            placeholder="Choice B"
                            value={newQOptB}
                            onChange={(e) => setNewQOptB(e.target.value)}
                            required
                            disabled={savingCustomQ}
                            style={{ fontSize: '0.85rem', padding: '8px 12px' }}
                          />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">Option C (Optional)</label>
                          <input 
                            type="text" 
                            className="form-input" 
                            placeholder="Choice C"
                            value={newQOptC}
                            onChange={(e) => setNewQOptC(e.target.value)}
                            disabled={savingCustomQ}
                            style={{ fontSize: '0.85rem', padding: '8px 12px' }}
                          />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">Option D (Optional)</label>
                          <input 
                            type="text" 
                            className="form-input" 
                            placeholder="Choice D"
                            value={newQOptD}
                            onChange={(e) => setNewQOptD(e.target.value)}
                            disabled={savingCustomQ}
                            style={{ fontSize: '0.85rem', padding: '8px 12px' }}
                          />
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">Correct Option</label>
                          <select 
                            className="form-select" 
                            value={newQAns}
                            onChange={(e) => setNewQAns(e.target.value)}
                            disabled={savingCustomQ}
                            style={{ fontSize: '0.85rem', padding: '8px 12px' }}
                          >
                            <option value="A">Option A</option>
                            <option value="B">Option B</option>
                            {newQOptC && <option value="C">Option C</option>}
                            {newQOptD && <option value="D">Option D</option>}
                          </select>
                        </div>

                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">Topic / Category</label>
                          <input 
                            type="text" 
                            className="form-input" 
                            placeholder="e.g. Custom Questions"
                            value={newQTopic}
                            onChange={(e) => setNewQTopic(e.target.value)}
                            disabled={savingCustomQ}
                            style={{ fontSize: '0.85rem', padding: '8px 12px' }}
                          />
                        </div>
                      </div>

                      <div className="form-group" style={{ marginBottom: '16px' }}>
                        <label className="form-label">Explanation Tip / Hint (Optional)</label>
                        <input 
                          type="text" 
                          className="form-input" 
                          placeholder="e.g. DHCP leases IP configuration parameters dynamically..."
                          value={newQTips}
                          onChange={(e) => setNewQTips(e.target.value)}
                          disabled={savingCustomQ}
                          style={{ fontSize: '0.85rem', padding: '8px 12px' }}
                        />
                      </div>

                      <button 
                        type="button" 
                        onClick={handleCreateCustomQuestion}
                        className="btn btn-primary"
                        disabled={savingCustomQ}
                        style={{ width: '100%', fontSize: '0.85rem', padding: '10px' }}
                      >
                        {savingCustomQ ? 'Saving Question...' : 'Save Question to Bank'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '28px', borderTop: '1px solid var(--border-glass)', paddingTop: '20px' }}>
              <button 
                type="button" 
                onClick={() => setShowModal(false)} 
                className="btn btn-secondary"
                disabled={saving}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="btn btn-primary"
                disabled={saving || showCustomForm}
                style={{ opacity: showCustomForm ? 0.4 : 1, cursor: showCustomForm ? 'not-allowed' : 'pointer' }}
              >
                {saving ? 'Creating...' : 'Create Exam'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* View Exam Questions Modal */}
      {viewingExam && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel glow-card" style={{ maxWidth: '720px', width: '100%' }}>
            <h3 style={{ fontSize: '1.4rem', marginBottom: '4px', color: 'white' }}>{viewingExam.title}</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '24px' }}>
              Listing all questions included in this exam.
            </p>

            {loadingQuestionsList ? (
              <div style={{ padding: '30px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading question list...</div>
            ) : examQuestions.length === 0 ? (
              <div style={{ padding: '30px', textAlign: 'center', color: 'var(--text-secondary)', border: '1px dashed var(--border-glass)', borderRadius: '8px' }}>
                This exam has no questions mapped.
              </div>
            ) : (
              <div style={{ maxHeight: '420px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px', paddingRight: '6px' }}>
                {examQuestions.map((q, idx) => (
                  <div key={q.id} style={{ 
                    background: 'rgba(255,255,255,0.02)', 
                    border: '1px solid var(--border-glass)', 
                    borderRadius: '8px', 
                    padding: '16px' 
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                      <span style={{ color: 'var(--primary-hover)', fontWeight: '600', fontSize: '0.8rem' }}>Question {idx + 1}</span>
                      <span className="badge badge-cyan" style={{ fontSize: '0.7rem' }}>{q.topic}</span>
                    </div>
                    <div style={{ color: 'white', fontWeight: '500', marginBottom: '12px', fontSize: '0.95rem', lineHeight: '1.4' }}>{q.question}</div>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '0.85rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: q.option_a === q.answer ? 'var(--success)' : 'var(--text-secondary)' }}>
                        <span style={{ fontWeight: '700' }}>A.</span> {q.option_a}
                        {q.option_a === q.answer && <Check size={12} style={{ color: 'var(--success)' }} />}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: q.option_b === q.answer ? 'var(--success)' : 'var(--text-secondary)' }}>
                        <span style={{ fontWeight: '700' }}>B.</span> {q.option_b}
                        {q.option_b === q.answer && <Check size={12} style={{ color: 'var(--success)' }} />}
                      </div>
                      {q.option_c && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: q.option_c === q.answer ? 'var(--success)' : 'var(--text-secondary)' }}>
                          <span style={{ fontWeight: '700' }}>C.</span> {q.option_c}
                          {q.option_c === q.answer && <Check size={12} style={{ color: 'var(--success)' }} />}
                        </div>
                      )}
                      {q.option_d && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: q.option_d === q.answer ? 'var(--success)' : 'var(--text-secondary)' }}>
                          <span style={{ fontWeight: '700' }}>D.</span> {q.option_d}
                          {q.option_d === q.answer && <Check size={12} style={{ color: 'var(--success)' }} />}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px', borderTop: '1px solid var(--border-glass)', paddingTop: '16px' }}>
              <button onClick={() => setViewingExam(null)} className="btn btn-secondary">
                Close Questions
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
