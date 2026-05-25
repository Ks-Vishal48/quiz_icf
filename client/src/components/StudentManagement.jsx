import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash, Search, User, Clock, Eye } from './Icons';

export default function StudentManagement({ onViewReview, addToast }) {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('add'); // 'add' or 'edit'
  const [currentId, setCurrentId] = useState(null);
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [department, setDepartment] = useState('');
  const [saving, setSaving] = useState(false);

  // Student history states
  const [historyStudent, setHistoryStudent] = useState(null);
  const [studentAttempts, setStudentAttempts] = useState([]);
  const [loadingAttempts, setLoadingAttempts] = useState(false);

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudentHistory = async (student) => {
    setHistoryStudent(student);
    setLoadingAttempts(true);
    try {
      const response = await fetch(`/api/attempts/student/${student.id}`);
      if (!response.ok) throw new Error('Failed to load student history');
      const data = await response.json();
      setStudentAttempts(data);
    } catch (err) {
      addToast(err.message, 'error');
      setHistoryStudent(null);
    } finally {
      setLoadingAttempts(false);
    }
  };

  const fetchStudents = async () => {
    try {
      const response = await fetch('/api/students');
      if (!response.ok) throw new Error('Failed to load students');
      const data = await response.json();
      setStudents(data);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdd = () => {
    setModalMode('add');
    setCurrentId(null);
    setUsername('');
    setName('');
    setPassword('');
    setDepartment('');
    setShowModal(true);
  };

  const handleOpenEdit = (student) => {
    setModalMode('edit');
    setCurrentId(student.id);
    setUsername(student.username);
    setName(student.name);
    setPassword(student.password);
    setDepartment(student.department || '');
    setShowModal(true);
  };

  const handleDelete = async (id, sName) => {
    if (!window.confirm(`Are you sure you want to delete student "${sName}"? This will delete all their quiz attempts as well.`)) {
      return;
    }

    try {
      const response = await fetch(`/api/students/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete student');
      addToast(`Deleted student "${sName}"`, 'success');
      fetchStudents();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!username.trim() || !name.trim() || !password.trim()) {
      addToast('Username, Name, and Password are required', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        username: username.trim(),
        name: name.trim(),
        password: password.trim(),
        department: department.trim()
      };

      const url = modalMode === 'add' ? '/api/students' : `/api/students/${currentId}`;
      const method = modalMode === 'add' ? 'POST' : 'PUT';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to save student');
      }

      addToast(modalMode === 'add' ? 'Student added successfully!' : 'Student updated successfully!', 'success');
      setShowModal(false);
      fetchStudents();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.username.toLowerCase().includes(search.toLowerCase()) ||
    (s.department && s.department.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div>
      {/* Search and Action Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', gap: '16px', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', width: '300px' }}>
          <input 
            type="text" 
            className="form-input" 
            placeholder="Search by name, ID or dept..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: '44px' }}
          />
          <Search size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
        </div>
        
        <button onClick={handleOpenAdd} className="btn btn-primary">
          <Plus size={18} />
          Register Student
        </button>
      </div>

      {/* Directory Table */}
      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading directory...</div>
      ) : filteredStudents.length === 0 ? (
        <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
          {search ? 'No students match your search criteria.' : 'No registered students found.'}
        </div>
      ) : (
        <div className="table-container">
          <table className="premium-table">
            <thead>
              <tr>
                <th>Name (Click to view history)</th>
                <th>Student ID / Login ID</th>
                <th>Password</th>
                <th>Department</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map(student => (
                <tr key={student.id}>
                  <td 
                    onClick={() => fetchStudentHistory(student)}
                    style={{ cursor: 'pointer' }}
                    title="Click to view student test history"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ 
                        width: '36px', 
                        height: '36px', 
                        borderRadius: '50%', 
                        background: 'var(--primary-glow)', 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center',
                        color: 'var(--primary-hover)',
                        transition: 'all 0.2s ease'
                      }} className="clickable-avatar">
                        <User size={16} />
                      </div>
                      <div className="clickable-name" style={{ fontWeight: '600', color: 'white', transition: 'all 0.2s ease' }}>{student.name}</div>
                    </div>
                  </td>
                  <td>
                    <span className="badge badge-cyan">{student.username}</span>
                  </td>
                  <td>
                    <code style={{ background: 'rgba(255,255,255,0.04)', padding: '4px 8px', borderRadius: '4px', fontFamily: 'monospace' }}>
                      {student.password}
                    </code>
                  </td>
                  <td>
                    <span style={{ color: student.department ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                      {student.department || 'Not Assigned'}
                    </span>
                  </td>
                  <td>
                    <div className="action-buttons" style={{ justifyContent: 'flex-end' }}>
                      <button 
                        onClick={() => fetchStudentHistory(student)}
                        className="btn-icon btn-icon-primary"
                        style={{ color: 'var(--accent-cyan)' }}
                        title="View Test History"
                      >
                        <Clock size={16} />
                      </button>
                      <button 
                        onClick={() => handleOpenEdit(student)}
                        className="btn-icon btn-icon-primary"
                        title="Edit Details"
                      >
                        <Edit size={16} />
                      </button>
                      <button 
                        onClick={() => handleDelete(student.id, student.name)}
                        className="btn-icon btn-icon-danger"
                        title="Delete Student"
                      >
                        <Trash size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Register/Edit Student Modal */}
      {showModal && (
        <div className="modal-overlay">
          <form onSubmit={handleSave} className="modal-content glass-panel glow-card">
            <h3 style={{ fontSize: '1.4rem', marginBottom: '20px', color: 'white' }}>
              {modalMode === 'add' ? 'Register New Student' : 'Edit Student Details'}
            </h3>

            <div className="form-group">
              <label className="form-label" htmlFor="sName">Full Name</label>
              <input 
                type="text" 
                id="sName" 
                className="form-input" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. John Doe"
                required
                disabled={saving}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="sUser">Student ID / Login ID</label>
              <input 
                type="text" 
                id="sUser" 
                className="form-input" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. 1001 or john_doe"
                required
                disabled={saving}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="sPass">Login Password</label>
              <input 
                type="text" 
                id="sPass" 
                className="form-input" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password for login"
                required
                disabled={saving}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="sDept">Department / Section</label>
              <input 
                type="text" 
                id="sDept" 
                className="form-input" 
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g. Electrical or Mechanical"
                disabled={saving}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '28px' }}>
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
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save Student'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* View Student History Modal */}
      {historyStudent && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel glow-card" style={{ maxWidth: '640px', width: '100%' }}>
            <h3 style={{ fontSize: '1.4rem', marginBottom: '8px', color: 'white' }}>Test History</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '24px' }}>
              Showing completed test attempts for <strong>{historyStudent.name}</strong> (Login ID: {historyStudent.username})
            </p>

            {loadingAttempts ? (
              <div style={{ padding: '30px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading history...</div>
            ) : studentAttempts.length === 0 ? (
              <div style={{ padding: '30px', textAlign: 'center', color: 'var(--text-secondary)', border: '1px dashed var(--border-glass)', borderRadius: '8px' }}>
                This student has not completed any exams yet.
              </div>
            ) : (
              <div className="table-container" style={{ maxHeight: '320px', overflowY: 'auto' }}>
                <table className="premium-table">
                  <thead>
                    <tr>
                      <th>Exam Name</th>
                      <th>Score</th>
                      <th>Date Completed</th>
                      <th style={{ textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentAttempts.map(attempt => {
                      const pct = Math.round((attempt.score / attempt.total_questions) * 100) || 0;
                      return (
                        <tr key={attempt.id}>
                          <td><div style={{ fontWeight: '500', color: 'white' }}>{attempt.exam_title}</div></td>
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <span style={{ fontWeight: '600', color: pct >= 50 ? 'var(--success)' : 'var(--error)' }}>
                                {attempt.score} / {attempt.total_questions}
                              </span>
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{pct}% accuracy</span>
                            </div>
                          </td>
                          <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                            {new Date(attempt.completed_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <button 
                              onClick={() => {
                                setHistoryStudent(null);
                                onViewReview(attempt.id);
                              }}
                              className="btn btn-secondary"
                              style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                            >
                              <Eye size={12} />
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

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px', borderTop: '1px solid var(--border-glass)', paddingTop: '16px' }}>
              <button onClick={() => setHistoryStudent(null)} className="btn btn-secondary">
                Close History
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
