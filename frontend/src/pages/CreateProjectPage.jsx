import React, { useState, useEffect } from 'react';
import { ArrowLeft, Users, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import './Dashboard.css';

const CreateProjectPage = () => {
  const navigate = useNavigate();
  const [projectName, setProjectName] = useState('');
  const [description, setDescription] = useState('');
  const [availableUsers, setAvailableUsers] = useState([]);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const user = JSON.parse(localStorage.getItem('user'));

  useEffect(() => {
    const fetchUsers = async () => {
      if (!user || user.role !== 'admin') {
        navigate('/auth');
        return;
      }

      try {
        const response = await fetch('/api/auth/users', {
          headers: {
            'Authorization': `Bearer ${user.token}`
          }
        });
        const data = await response.json();
        if (response.ok) {
          setAvailableUsers(data);
        }
      } catch (err) {
        console.error('Failed to fetch users');
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, []);

  const toggleUser = (userId) => {
    if (selectedUsers.includes(userId)) {
      setSelectedUsers(selectedUsers.filter(id => id !== userId));
    } else {
      setSelectedUsers([...selectedUsers, userId]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.token}`
        },
        body: JSON.stringify({
          name: projectName,
          description,
          members: selectedUsers
        })
      });

      if (response.ok) {
        navigate('/admin-dashboard');
      } else {
        alert('Failed to create project');
      }
    } catch (err) {
      alert('Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="dashboard-layout" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <Loader2 className="animate-spin" size={48} color="var(--primary-color)" />
      </div>
    );
  }

  return (
    <div className="dashboard-layout">
      <main className="dashboard-content" style={{marginLeft: 0, width: '100%', maxWidth: '800px', margin: '0 auto'}}>
        <header className="content-header" style={{marginTop: '2rem'}}>
          <button className="btn-secondary" style={{display: 'flex', alignItems: 'center', gap: '8px', background: 'transparent', border: '1px solid var(--border-color)', color: 'white', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer'}} onClick={() => navigate('/admin-dashboard')}>
            <ArrowLeft size={18} /> Back to Dashboard
          </button>
        </header>

        <div className="glass-panel" style={{padding: '3rem', marginTop: '1rem'}}>
          <h1 style={{marginBottom: '2rem', color: 'white'}}>Create New Project</h1>
          
          <form onSubmit={handleSubmit} style={{display: 'flex', flexDirection: 'column', gap: '1.5rem'}}>
            <div className="input-group">
              <label style={{color: 'var(--text-muted)', marginBottom: '0.5rem', display: 'block'}}>Project Name</label>
              <input 
                type="text" 
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="e.g. Website Redesign"
                required
                style={{width: '100%', padding: '0.875rem', borderRadius: '8px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-color)', color: 'white', outline: 'none'}}
              />
            </div>

            <div className="input-group">
              <label style={{color: 'var(--text-muted)', marginBottom: '0.5rem', display: 'block'}}>Description</label>
              <textarea 
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Briefly describe the project goals..."
                rows="4"
                style={{width: '100%', padding: '0.875rem', borderRadius: '8px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-color)', color: 'white', resize: 'vertical', outline: 'none'}}
              />
            </div>

            <div className="input-group">
              <label style={{color: 'var(--text-muted)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '8px'}}>
                <Users size={16}/> Assign Team Members
              </label>
              <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem'}}>
                {availableUsers.map(u => (
                  <div 
                    key={u._id} 
                    onClick={() => toggleUser(u._id)}
                    style={{
                      padding: '1rem', 
                      borderRadius: '8px', 
                      border: `1px solid ${selectedUsers.includes(u._id) ? 'var(--primary-color)' : 'var(--border-color)'}`,
                      background: selectedUsers.includes(u._id) ? 'rgba(99, 102, 241, 0.1)' : 'rgba(0,0,0,0.2)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      transition: 'all 0.2s'
                    }}
                  >
                    <div style={{display: 'flex', alignItems: 'center', gap: '12px'}}>
                      <img src={u.photo} alt={u.name} style={{width: '36px', height: '36px', borderRadius: '50%'}} />
                      <div style={{display: 'flex', flexDirection: 'column'}}>
                        <span style={{color: 'white', fontWeight: '500', fontSize: '0.95rem'}}>{u.name}</span>
                        <span style={{color: 'var(--text-muted)', fontSize: '0.75rem'}}>{u.employeeId || 'N/A'}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button type="submit" className="btn-primary" disabled={submitting} style={{marginTop: '1rem', padding: '1rem', fontSize: '1.1rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px'}}>
              {submitting ? <Loader2 className="animate-spin" size={20} /> : 'Create Project'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
};

export default CreateProjectPage;
