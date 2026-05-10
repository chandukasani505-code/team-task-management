import React, { useState, useEffect } from 'react';
import { 
  CheckCircle, LayoutDashboard, LogOut, MessageSquare, Send, 
  X, Clock, Filter, Loader2, Calendar, AlertCircle
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer 
} from 'recharts';
import './Dashboard.css';

const MemberDashboard = () => {
  const navigate = useNavigate();
  const [isMessageModalOpen, setIsMessageModalOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [filter, setFilter] = useState('All');
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chatHistory, setChatHistory] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);

  const user = JSON.parse(localStorage.getItem('user'));

  useEffect(() => {
    const fetchData = async () => {
      if (!user) { navigate('/auth'); return; }

      try {
        const headers = { 'Authorization': `Bearer ${user.token}` };
        const [tasksRes, projectsRes] = await Promise.all([
          fetch('/api/tasks', { headers }),
          fetch('/api/projects', { headers })
        ]);

        const tData = await tasksRes.json();
        const pData = await projectsRes.json();

        if (tasksRes.ok) setTasks(tData);
        if (projectsRes.ok) setProjects(pData);
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    };
    fetchData();
  }, []);

  const fetchChat = async () => {
    if (!user) return;
    setChatLoading(true);
    try {
      // Find an admin to chat with
      const usersRes = await fetch('/api/auth/users', {
        headers: { 'Authorization': `Bearer ${user.token}` }
      });
      const users = await usersRes.json();
      const admin = users.find(u => u.role === 'admin');
      
      if (admin) {
        const res = await fetch(`/api/messages/${admin._id}`, {
          headers: { 'Authorization': `Bearer ${user.token}` }
        });
        const history = await res.json();
        setChatHistory(history);
      }
    } catch (err) { console.error(err); }
    finally { setChatLoading(false); }
  };

  useEffect(() => {
    if (isMessageModalOpen) fetchChat();
  }, [isMessageModalOpen]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    
    try {
      const usersRes = await fetch('/api/auth/users', {
        headers: { 'Authorization': `Bearer ${user.token}` }
      });
      const users = await usersRes.json();
      const admin = users.find(u => u.role === 'admin');

      if (!admin) {
        alert('No administrator found');
        return;
      }

      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.token}`
        },
        body: JSON.stringify({ receiverId: admin._id, text: message })
      });

      if (res.ok) {
        setMessage('');
        fetchChat(); // Refresh chat
      }
    } catch (err) { console.error(err); }
  };
  const updateTaskStatus = async (taskId, newStatus) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.token}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        setTasks(tasks.map(t => t._id === taskId ? { ...t, status: newStatus } : t));
      }
    } catch (err) { console.error(err); }
  };

  const filteredTasks = filter === 'All' ? tasks : tasks.filter(t => t.status === filter);
  
  // Data for small trend chart
  const trendData = [
    { name: 'Mon', count: 2 },
    { name: 'Tue', count: 5 },
    { name: 'Wed', count: 3 },
    { name: 'Thu', count: 8 },
    { name: 'Fri', count: 6 },
  ];

  if (loading) {
    return (
      <div className="dashboard-layout" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <Loader2 className="animate-spin" size={48} color="var(--primary-color)" />
      </div>
    );
  }

  const currentProject = projects[0] || { name: 'Onboarding', members: [] };

  return (
    <div className="dashboard-layout">
      <aside className="sidebar glass-panel">
        <div className="sidebar-header">
          <h2>Member Portal</h2>
        </div>
        <nav className="sidebar-nav">
          <button className={`nav-item ${filter !== 'Completed' ? 'active' : ''}`} onClick={() => setFilter('All')}><LayoutDashboard size={18} /> <span>Workspace</span></button>
          <button className={`nav-item ${filter === 'Completed' ? 'active' : ''}`} onClick={() => setFilter('Completed')}><CheckCircle size={18} /> <span>Done</span></button>
          <button className="nav-item" onClick={() => setIsMessageModalOpen(true)} style={{marginTop: 'auto', background: 'rgba(99, 102, 241, 0.1)', color: 'var(--primary-color)'}}>
            <MessageSquare size={18} /> <span>Talk to Admin</span>
          </button>
        </nav>
        <div className="sidebar-footer">
          <button className="nav-item text-danger" onClick={() => { localStorage.removeItem('user'); navigate('/auth'); }}><LogOut size={18} /> <span>Logout</span></button>
        </div>
      </aside>
      
      <main className="dashboard-content">
        <header className="content-header">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <h1>Welcome, {user?.name.split(' ')[0]}</h1>
            <p className="text-muted">You have {tasks.filter(t => t.status !== 'Completed').length} active tasks for today.</p>
          </motion.div>
        </header>

        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem', marginBottom: '2rem' }}>
          <section className="glass-panel" style={{ padding: '2rem', borderLeft: '5px solid var(--primary-color)', display: 'flex', justifyContent: 'space-between' }}>
             <div>
               <h4 style={{ color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', marginBottom: '0.5rem' }}>Active Project</h4>
               <h2 style={{ fontSize: '1.8rem' }}>{currentProject.name}</h2>
               <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Calendar size={16} color="var(--primary-color)"/> <span style={{ fontSize: '0.85rem' }}>Phase 2 Development</span></div>
               </div>
             </div>
             <div style={{ width: '200px', height: '100px' }}>
                <ResponsiveContainer width="100%" height="100%">
                   <AreaChart data={trendData}>
                      <Area type="monotone" dataKey="count" stroke="var(--primary-color)" fill="rgba(99, 102, 241, 0.2)" strokeWidth={3} />
                   </AreaChart>
                </ResponsiveContainer>
             </div>
          </section>

          <section className="glass-panel" style={{ padding: '1.5rem' }}>
             <h4 style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginBottom: '1rem' }}>TEAM PROJECT MEMBERS</h4>
             <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                {(currentProject.members || []).map(m => (
                  <img key={m._id} src={m.photo} title={m.name} style={{ width: '40px', height: '40px', borderRadius: '12px', border: '2px solid rgba(255,255,255,0.1)' }} alt="" />
                ))}
             </div>
          </section>
        </div>

        <div className="stats-grid">
           {['Pending', 'In Progress', 'Completed'].map(status => (
             <motion.div 
               whileHover={{ scale: 1.02 }}
               key={status}
               className={`stat-card glass-panel ${filter === status ? 'active' : ''}`}
               style={{ cursor: 'pointer', borderBottom: filter === status ? '4px solid var(--primary-color)' : 'none' }}
               onClick={() => setFilter(status)}
             >
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                   <h3>{status}</h3>
                   {status === 'Pending' && <Clock size={18} color="var(--warning-color)"/>}
                   {status === 'In Progress' && <Loader2 className="animate-spin" size={18} color="var(--primary-color)"/>}
                   {status === 'Completed' && <CheckCircle size={18} color="var(--success-color)"/>}
                </div>
                <div className="stat-value">{tasks.filter(t => t.status === status).length}</div>
             </motion.div>
           ))}
        </div>

        <section className="recent-section">
           <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2>{filter === 'All' ? 'Your Workspace' : `${filter} Assignments`}</h2>
           </div>

           <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <AnimatePresence mode="popLayout">
                {filteredTasks.map(task => (
                  <motion.div 
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    key={task._id} 
                    className="glass-panel"
                    style={{ padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.02)' }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '0.5rem' }}>
                         <h3 style={{ fontSize: '1.1rem', color: task.status === 'Completed' ? 'var(--text-muted)' : 'white' }}>{task.title}</h3>
                         {task.priority === 'High' && <span className="badge badge-pending" style={{ fontSize: '0.6rem' }}>Urgent</span>}
                      </div>
                      <div style={{ display: 'flex', gap: '1.5rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Clock size={14}/> Due: {new Date(task.dueDate).toLocaleDateString()}</span>
                        <span>Project: {task.project?.name || 'Onboarding'}</span>
                      </div>
                    </div>
                    <select 
                      value={task.status} 
                      onChange={(e) => updateTaskStatus(task._id, e.target.value)}
                      className="glass-panel"
                      style={{ padding: '0.6rem 1rem', background: 'rgba(0,0,0,0.3)', color: 'white', border: '1px solid var(--border-color)', outline: 'none', cursor: 'pointer' }}
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">Working</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </motion.div>
                ))}
              </AnimatePresence>
              {filteredTasks.length === 0 && (
                <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                   <AlertCircle size={48} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
                   <p>No tasks found in this category.</p>
                </div>
              )}
           </div>
        </section>
      </main>

      <AnimatePresence>
        {isMessageModalOpen && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(4px)' }}>
            <motion.div initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }} className="glass-panel" style={{ width: '500px', height: '600px', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
               <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.02)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: 'var(--grad-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                       <MessageSquare color="white" size={20} />
                    </div>
                    <div>
                      <h3 style={{ fontSize: '1rem' }}>Support Chat</h3>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Talking to Administrator</p>
                    </div>
                  </div>
                  <button onClick={() => setIsMessageModalOpen(false)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                    <X size={24} />
                  </button>
               </div>
               
               <div style={{ flex: 1, padding: '1.5rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {chatLoading ? <div style={{ textAlign: 'center' }}><Loader2 className="animate-spin" size={24} /></div> : (
                    chatHistory.map((msg, i) => (
                      <div key={i} style={{ 
                        alignSelf: msg.senderId === user._id ? 'flex-end' : 'flex-start',
                        maxWidth: '80%',
                        padding: '0.75rem 1rem',
                        borderRadius: '16px',
                        background: msg.senderId === user._id ? 'var(--grad-primary)' : 'rgba(255,255,255,0.05)',
                        color: 'white',
                        fontSize: '0.9rem',
                        border: msg.senderId === user._id ? 'none' : '1px solid var(--border-color)'
                      }}>
                        {msg.text}
                        <div style={{ fontSize: '0.65rem', opacity: 0.6, marginTop: '4px', textAlign: 'right' }}>
                          {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    ))
                  )}
                  {chatHistory.length === 0 && !chatLoading && (
                    <div style={{ textAlign: 'center', color: 'var(--text-muted)', marginTop: '2rem' }}>
                       <p>Start a conversation with the admin.</p>
                    </div>
                  )}
               </div>

               <form onSubmit={handleSendMessage} style={{ padding: '1.5rem', background: 'rgba(0,0,0,0.2)', display: 'flex', gap: '0.75rem' }}>
                  <input 
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Ask a question..."
                    style={{ flex: 1, background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '0.75rem 1rem', color: 'white', outline: 'none' }}
                  />
                  <button type="submit" className="btn-primary" style={{ padding: '0.75rem' }}>
                    <Send size={20} />
                  </button>
               </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default MemberDashboard;
