import React, { useState, useRef, useEffect } from 'react';
import { 
  Plus, Folder, Users, LayoutDashboard, LogOut, Bell, 
  UserPlus, ChevronDown, X, Send, Loader2, PieChart as PieIcon, 
  BarChart as BarIcon, TrendingUp, Calendar, Search
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, BarChart, 
  Bar, XAxis, YAxis, Tooltip, CartesianGrid, AreaChart, Area 
} from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import './Dashboard.css';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444'];

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [showNotifications, setShowNotifications] = useState(false);
  const [expandedProject, setExpandedProject] = useState(null);
  const [showAddTask, setShowAddTask] = useState(null);
  const [showAddProjectMember, setShowAddProjectMember] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [memberSearchQuery, setMemberSearchQuery] = useState('');
  
  // Real Data State
  const [projects, setProjects] = useState([]);
  const [members, setMembers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  // Chat State
  const [activeChat, setActiveChat] = useState(null);
  const [replyText, setReplyText] = useState('');
  const chatEndRef = useRef(null);

  const user = JSON.parse(localStorage.getItem('user'));

  // Get Auth Headers
  const getAuthHeaders = () => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${user?.token}`
  });

  const fetchData = async () => {
    if (!user || user.role !== 'admin') {
      navigate('/auth');
      return;
    }

    setLoading(true);
    try {
      const [projectsRes, membersRes, tasksRes] = await Promise.all([
        fetch('/api/projects', { headers: getAuthHeaders() }),
        fetch('/api/auth/users', { headers: getAuthHeaders() }),
        fetch('/api/tasks', { headers: getAuthHeaders() })
      ]);

      const [pData, mData, tData] = await Promise.all([
        projectsRes.json(),
        membersRes.json(),
        tasksRes.json()
      ]);

      if (projectsRes.ok) setProjects(pData);
      if (membersRes.ok) setMembers(mData);
      if (tasksRes.ok) setTasks(tData);

    } catch (err) {
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const toggleProject = (id) => {
    setExpandedProject(expandedProject === id ? null : id);
  };

  // Process data for charts
  const taskStatusData = [
    { name: 'Pending', value: tasks.filter(t => t.status === 'Pending').length },
    { name: 'In Progress', value: tasks.filter(t => t.status === 'In Progress').length },
    { name: 'Completed', value: tasks.filter(t => t.status === 'Completed').length },
  ].filter(d => d.value > 0);

  const teamEfficiencyData = members.map(m => ({
    name: m.name.split(' ')[0],
    completed: tasks.filter(t => t.assignee?._id === m._id && t.status === 'Completed').length,
    total: tasks.filter(t => t.assignee?._id === m._id).length
  })).slice(0, 5);

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ receiverId: activeChat._id, text: replyText })
      });

      if (res.ok) {
        const newMessage = await res.json();
        setReplyText('');
        // Refresh chat
        const chatRes = await fetch(`http://127.0.0.1:5005/api/messages/${activeChat._id}`, { headers: getAuthHeaders() });
        const chatData = await chatRes.json();
        setActiveChat(prev => ({ ...prev, history: chatData }));
      }
    } catch (err) { console.error(err); }
  };

  const openChat = async (member) => {
    try {
      const res = await fetch(`/api/messages/${member._id}`, { headers: getAuthHeaders() });
      const history = await res.json();
      setActiveChat({ ...member, history });
    } catch (err) { console.error(err); }
  };

  const renderOverview = () => (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
      <div className="stats-grid">
        <div className="stat-card glass-panel" style={{ borderLeft: '4px solid var(--primary-color)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3>Active Projects</h3>
              <div className="stat-value">{projects.length}</div>
            </div>
            <Folder size={32} color="var(--primary-color)" opacity={0.5} />
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--success-color)', marginTop: '0.5rem' }}>+2 this month</p>
        </div>
        <div className="stat-card glass-panel" style={{ borderLeft: '4px solid var(--secondary-color)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3>Total Team</h3>
              <div className="stat-value">{members.length}</div>
            </div>
            <Users size={32} color="var(--secondary-color)" opacity={0.5} />
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>{members.filter(m => m.role === 'admin').length} Admins</p>
        </div>
        <div className="stat-card glass-panel" style={{ borderLeft: '4px solid var(--warning-color)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3>Pending Tasks</h3>
              <div className="stat-value">{tasks.filter(t => t.status !== 'Completed').length}</div>
            </div>
            <TrendingUp size={32} color="var(--warning-color)" opacity={0.5} />
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--danger-color)', marginTop: '0.5rem' }}>14 Overdue</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '2rem', marginBottom: '2rem' }}>
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}><PieIcon size={18}/> Task Distribution</h3>
          <div style={{ height: '300px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={taskStatusData} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                  {taskStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: '#1e293b', border: 'none', borderRadius: '8px', color: 'white' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '1.5rem', marginTop: '1rem' }}>
            {taskStatusData.map((d, i) => (
              <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: COLORS[i] }}></div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{d.name}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}><BarIcon size={18}/> Team Performance</h3>
          <div style={{ height: '300px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={teamEfficiencyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip cursor={{ fill: 'rgba(255,255,255,0.05)' }} contentStyle={{ background: '#1e293b', border: 'none', borderRadius: '8px' }} />
                <Bar dataKey="completed" fill="var(--primary-color)" radius={[4, 4, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </motion.div>
  );

  const renderProjects = () => (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
      <div className="glass-panel" style={{ padding: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <h2 style={{ color: 'white' }}>Project Portfolio</h2>
          <div style={{ display: 'flex', gap: '1rem' }}>
             <div className="input-wrapper" style={{ background: 'rgba(0,0,0,0.2)', padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '8px' }}>
               <Search size={18} color="var(--text-muted)" />
               <input 
                type="text" 
                placeholder="Search projects..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ background: 'transparent', border: 'none', color: 'white', outline: 'none' }}
               />
             </div>
             <button className="btn-primary" onClick={() => navigate('/admin/create-project')}>
                <Plus size={18} /> New Project
             </button>
          </div>
        </div>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {projects.filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase())).map(proj => (
            <div key={proj._id} className="glass-panel" style={{ overflow: 'hidden', background: 'rgba(255,255,255,0.02)' }}>
              <div 
                style={{ padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
                onClick={() => toggleProject(proj._id)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                   <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'var(--grad-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Folder color="white" size={24} />
                   </div>
                   <div>
                      <h3 style={{ color: 'white', fontSize: '1.1rem', marginBottom: '0.25rem' }}>{proj.name}</h3>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{proj.description}</p>
                   </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
                   <div style={{ textAlign: 'right' }}>
                      <div style={{ color: 'white', fontWeight: '600' }}>{proj.members?.length || 0}</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem', textTransform: 'uppercase' }}>Contributors</div>
                   </div>
                   <ChevronDown size={20} color="var(--text-muted)" style={{ transform: expandedProject === proj._id ? 'rotate(180deg)' : 'none', transition: 'transform 0.3s' }} />
                </div>
              </div>
              
              <AnimatePresence>
                {expandedProject === proj._id && (
                  <motion.div 
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    style={{ padding: '1.5rem', borderTop: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.2)' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                      <h4 style={{ color: 'white', fontSize: '0.9rem' }}>Project Team</h4>
                      <button className="btn-secondary" style={{ fontSize: '0.75rem', padding: '0.4rem 0.8rem' }} onClick={() => setShowAddProjectMember(proj)}>
                        <UserPlus size={14} /> Assign Member
                      </button>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '1rem' }}>
                       {proj.members.map(m => (
                         <div key={m._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', borderRadius: '12px', background: 'rgba(255,255,255,0.05)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                               <img src={m.photo} style={{ width: '32px', height: '32px', borderRadius: '50%' }} alt="" />
                               <div>
                                  <div style={{ color: 'white', fontSize: '0.85rem', fontWeight: '500' }}>{m.name}</div>
                                  <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>{m.employeeId || 'MEM-001'}</div>
                               </div>
                            </div>
                            <button onClick={() => setShowAddTask({member: m, project: proj})} style={{ background: 'transparent', border: 'none', color: 'var(--primary-color)', cursor: 'pointer' }}>
                               <Plus size={18} />
                            </button>
                         </div>
                       ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );

  return (
    <div className="dashboard-layout">
      <aside className="sidebar glass-panel">
        <div className="sidebar-header">
          <h2>TTMang Pro</h2>
        </div>
        <nav className="sidebar-nav">
          <button className={`nav-item ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}><LayoutDashboard size={18} /> <span>Overview</span></button>
          <button className={`nav-item ${activeTab === 'projects' ? 'active' : ''}`} onClick={() => setActiveTab('projects')}><Folder size={18} /> <span>Projects</span></button>
          <button className={`nav-item ${activeTab === 'members' ? 'active' : ''}`} onClick={() => setActiveTab('members')}><Users size={18} /> <span>Team</span></button>
        </nav>
        <div className="sidebar-footer">
          <button className="nav-item text-danger" onClick={() => { localStorage.removeItem('user'); navigate('/auth'); }}><LogOut size={18} /> <span>Logout</span></button>
        </div>
      </aside>
      
      <main className="dashboard-content">
        <header className="content-header">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <h1>Dashboard</h1>
            <p className="text-muted">Welcome back, {user?.name || 'Administrator'}</p>
          </motion.div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
            <div style={{ position: 'relative' }}>
              <div className="glass-panel" style={{ padding: '0.75rem', borderRadius: '12px', cursor: 'pointer' }} onClick={() => setShowNotifications(!showNotifications)}>
                <Bell size={22} color="var(--text-muted)" />
                <div style={{ position: 'absolute', top: '-5px', right: '-5px', background: 'var(--danger-color)', width: '12px', height: '12px', borderRadius: '50%', border: '2px solid var(--bg-color)' }}></div>
              </div>
              
              <AnimatePresence>
                {showNotifications && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="glass-panel" 
                    style={{ position: 'absolute', top: '60px', right: 0, width: '300px', zIndex: 100, padding: '1rem' }}
                  >
                    <h3 style={{ fontSize: '0.9rem', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>Recent Activity</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      <div style={{ fontSize: '0.8rem' }}>
                        <p style={{ color: 'white' }}><strong>System:</strong> Database backup completed.</p>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>2 mins ago</span>
                      </div>
                      <div style={{ fontSize: '0.8rem' }}>
                        <p style={{ color: 'white' }}><strong>Task:</strong> New task assigned to Chandu.</p>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>15 mins ago</span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <button className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }} onClick={() => navigate('/admin/create-project')}>
              <Plus size={18} /> Create Project
            </button>
          </div>
        </header>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '5rem' }}><Loader2 className="animate-spin" size={48} color="var(--primary-color)" /></div>
        ) : (
          <>
            {activeTab === 'overview' && renderOverview()}
            {activeTab === 'projects' && renderProjects()}
            {activeTab === 'members' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-panel" style={{ padding: '2rem' }}>
                 <h2 style={{ marginBottom: '2rem' }}>Team Directory</h2>
                 <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
                    {members.map(member => (
                      <div key={member._id} className="glass-panel" style={{ padding: '1.5rem', display: 'flex', gap: '1rem', alignItems: 'center', background: 'rgba(255,255,255,0.02)' }}>
                         <img src={member.photo} style={{ width: '60px', height: '60px', borderRadius: '16px' }} alt="" />
                         <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: '700', fontSize: '1.1rem' }}>{member.name}</div>
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{member.email}</div>
                            <div style={{ marginTop: '0.5rem' }}><span className="badge badge-progress" style={{ fontSize: '0.65rem' }}>{member.role}</span></div>
                         </div>
                         <button className="glass-panel" style={{ padding: '0.5rem', borderRadius: '10px' }} onClick={() => openChat(member)}>
                            <Send size={16} />
                         </button>
                      </div>
                    ))}
                 </div>
              </motion.div>
            )}
          </>
        )}
      </main>

      {/* Task Modal - Simplified for UI showcase */}
      {showAddTask && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(4px)' }}>
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="glass-panel" style={{ width: '400px', padding: '2rem' }}>
             <h2 style={{ marginBottom: '1.5rem' }}>Assign Task</h2>
             <form onSubmit={async (e) => {
               e.preventDefault();
               const res = await fetch('/api/tasks', {
                 method: 'POST',
                 headers: getAuthHeaders(),
                 body: JSON.stringify({
                   title: e.target.title.value,
                   dueDate: e.target.date.value,
                   project: showAddTask.project._id,
                   assignee: showAddTask.member._id,
                   priority: 'Medium'
                 })
               });
               if (res.ok) { 
                 setShowAddTask(null); 
                 fetchData(); // Refresh data
                 alert('Task Assigned!'); 
               }
             }}>
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Task Title</label>
                  <input name="title" required className="glass-panel" style={{ width: '100%', padding: '0.8rem', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-color)', color: 'white' }} />
                </div>
                <div style={{ marginBottom: '2rem' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Deadline</label>
                  <input name="date" type="date" required className="glass-panel" style={{ width: '100%', padding: '0.8rem', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-color)', color: 'white' }} />
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                   <button type="submit" className="btn-primary" style={{ flex: 1 }}>Assign Now</button>
                   <button type="button" className="btn-secondary" onClick={() => setShowAddTask(null)}>Cancel</button>
                </div>
             </form>
          </motion.div>
        </div>
      )}

      {/* Add Member to Project Modal */}
      {showAddProjectMember && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(4px)' }}>
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="glass-panel" style={{ width: '450px', padding: '2rem' }}>
             <h2 style={{ marginBottom: '1.5rem' }}>Add to Project</h2>
             <div style={{ marginBottom: '1.5rem' }}>
                <div className="input-wrapper" style={{ background: 'rgba(0,0,0,0.2)', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1rem' }}>
                   <Search size={18} color="var(--text-muted)" />
                   <input 
                    type="text" 
                    placeholder="Search team members..." 
                    value={memberSearchQuery}
                    onChange={(e) => setMemberSearchQuery(e.target.value)}
                    style={{ background: 'transparent', border: 'none', color: 'white', outline: 'none', width: '100%' }}
                   />
                </div>
                <div style={{ maxHeight: '300px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem', paddingRight: '0.5rem' }}>
                   {members
                    .filter(m => m.name.toLowerCase().includes(memberSearchQuery.toLowerCase()) || m.email.toLowerCase().includes(memberSearchQuery.toLowerCase()))
                    .map(member => {
                      const isAlreadyInProject = showAddProjectMember.members?.some(pm => pm._id === member._id);
                      return (
                        <div 
                          key={member._id} 
                          onClick={async () => {
                            if (isAlreadyInProject) return;
                            const res = await fetch(`/api/projects/${showAddProjectMember._id}/members`, {
                              method: 'POST',
                              headers: getAuthHeaders(),
                              body: JSON.stringify({ memberId: member._id })
                            });
                            if (res.ok) { 
                              setShowAddProjectMember(null); 
                              setMemberSearchQuery('');
                              fetchData(); 
                              alert(`${member.name} added to project!`); 
                            }
                          }}
                          style={{ 
                            padding: '0.75rem', 
                            borderRadius: '10px', 
                            background: 'rgba(255,255,255,0.05)', 
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'space-between',
                            cursor: isAlreadyInProject ? 'default' : 'pointer',
                            opacity: isAlreadyInProject ? 0.5 : 1,
                            transition: 'all 0.2s'
                          }}
                          className={isAlreadyInProject ? '' : 'member-item-hover'}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                             <img src={member.photo} style={{ width: '32px', height: '32px', borderRadius: '50%' }} alt="" />
                             <div>
                                <div style={{ color: 'white', fontSize: '0.9rem', fontWeight: '500' }}>{member.name}</div>
                                <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{member.email}</div>
                             </div>
                          </div>
                          {isAlreadyInProject ? <span className="badge badge-success" style={{ fontSize: '0.6rem' }}>Member</span> : <Plus size={16} color="var(--primary-color)" />}
                        </div>
                      );
                    })
                   }
                </div>
             </div>
             <div style={{ display: 'flex', gap: '1rem' }}>
                <button type="button" className="btn-secondary" style={{ flex: 1 }} onClick={() => { setShowAddProjectMember(null); setMemberSearchQuery(''); }}>Close</button>
             </div>
          </motion.div>
        </div>
      )}
      {/* Chat Modal */}
      <AnimatePresence>
        {activeChat && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(4px)' }}>
            <motion.div initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }} className="glass-panel" style={{ width: '500px', height: '600px', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
               <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.02)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <img src={activeChat.photo} style={{ width: '40px', height: '40px', borderRadius: '12px' }} alt="" />
                    <div>
                      <h3 style={{ fontSize: '1rem' }}>{activeChat.name}</h3>
                      <p style={{ fontSize: '0.75rem', color: 'var(--success-color)' }}>Online</p>
                    </div>
                  </div>
                  <button onClick={() => setActiveChat(null)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                    <X size={24} />
                  </button>
               </div>
               
               <div style={{ flex: 1, padding: '1.5rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {(activeChat.history || []).map((msg, i) => (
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
                  ))}
                  <div ref={chatEndRef} />
               </div>

               <form onSubmit={handleSendReply} style={{ padding: '1.5rem', background: 'rgba(0,0,0,0.2)', display: 'flex', gap: '0.75rem' }}>
                  <input 
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Type a message..."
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

export default AdminDashboard;
