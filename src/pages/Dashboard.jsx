import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  PlusCircle, 
  LogOut, 
  Briefcase, 
  FolderPlus, 
  X, 
  AlertTriangle, 
  RefreshCw,
  FolderOpen,
  User,
  ShieldCheck,
  Sparkles
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import ProjectCard from '../components/ProjectCard';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState(null);

  // Fetch Projects List
  const fetchProjects = async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const response = await api.get('/projects');
      if (response.data && response.data.projects) {
        setProjects(response.data.projects);
      } else {
        setProjects([]);
      }
    } catch (err) {
      console.error('Failed to retrieve projects list:', err);
      setFetchError('Error connecting to Server API. Unable to retrieve project list.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  // Handle Logout
  const handleLogoutAction = () => {
    logout();
    navigate('/login');
  };

  // Submit New Project Form
  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setCreateError('Project Name is required.');
      return;
    }
    setCreateLoading(true);
    setCreateError(null);

    try {
      await api.post('/projects', {
        name: name.trim(),
        description: description.trim()
      });
      
      // Cleanup & Close
      setName('');
      setDescription('');
      setIsModalOpen(false);
      
      // Refresh Lists
      await fetchProjects();
    } catch (err) {
      console.error('Failed to create project:', err);
      if (err.response && err.response.data) {
        const data = err.response.data;
        if (data.errors) {
          setCreateError(data.errors.map(e => `${e.path || 'Field'}: ${e.msg}`).join(', '));
        } else {
          setCreateError(data.error || 'Failed to deploy project workspace.');
        }
      } else {
        setCreateError('Network error. Unable to establish safe connection.');
      }
    } finally {
      setCreateLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans flex flex-col">
      
      {/* Dynamic Top Navbar */}
      <header className="bg-slate-950 border-b border-slate-850 px-6 py-4 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-500/15 text-emerald-400 p-2 rounded-xl border border-emerald-500/20">
            <FolderOpen className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-sm font-extrabold text-white tracking-widest uppercase">Apex Workspace</h1>
            <p className="text-[10px] text-slate-500 font-mono">Project Orchestrator Server</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2.5 bg-slate-900/80 border border-slate-850 px-3.5 py-1.5 rounded-xl">
            <User className="w-4 h-4 text-emerald-400" />
            <div className="text-left">
              <p className="text-xs font-bold text-white leading-none">{user?.name || 'Administrator'}</p>
              <p className="text-[9px] text-slate-500 mt-0.5">{user?.email || 'admin@example.com'}</p>
            </div>
          </div>

          <button
            onClick={handleLogoutAction}
            className="flex items-center gap-1.5 bg-rose-500/10 hover:bg-rose-500 text-rose-450 hover:text-white border border-rose-500/20 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer transition duration-200"
            title="Terminate Authorized Session"
            id="nv-logout-btn"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      {/* Main Workspace Dashboard */}
      <main className="flex-1 p-6 md:p-8 max-w-7xl mx-auto w-full space-y-6">
        
        {/* Dashboard Title Panel */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-950 border border-slate-850 p-6 rounded-2xl shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
          
          <div className="space-y-1">
            <h2 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-emerald-400" />
              DEPLOYED WORKSPACES
            </h2>
            <p className="text-xs text-slate-400 max-w-xl">
              Manage your assigned collaborative workspaces, coordinate task trackers, and invite project members.
            </p>
          </div>

          <button
            onClick={() => {
              setCreateError(null);
              setIsModalOpen(true);
            }}
            className="bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg transition duration-200 cursor-pointer w-full sm:w-auto"
            id="db-create-workspace-btn"
          >
            <PlusCircle className="w-4 h-4" />
            Create Project
          </button>
        </div>

        {/* Catch Project Fetch Errors */}
        {fetchError && (
          <div className="bg-rose-500/10 border border-rose-500/25 p-4 rounded-xl flex items-center justify-between gap-4 text-xs text-rose-300">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
              <p className="font-semibold">{fetchError}</p>
            </div>
            <button 
              onClick={fetchProjects}
              className="px-3 py-1.5 bg-rose-500/15 hover:bg-rose-500 text-white cursor-pointer rounded-lg font-bold flex items-center gap-1.5 transition"
            >
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              Retry Fetch
            </button>
          </div>
        )}

        {/* Content Listings State Grid */}
        <div className="z-10 relative">
          {loading ? (
            /* Elegant Pulse Skeleton Grid */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="bg-slate-950 border border-slate-850 rounded-2xl p-6 space-y-6 h-48 animate-pulse">
                  <div className="space-y-2.5">
                    <div className="h-4 bg-slate-900 rounded-lg w-2/3" />
                    <div className="h-3 bg-slate-900 rounded-lg w-full" />
                    <div className="h-3 bg-slate-900 rounded-lg w-4/5" />
                  </div>
                  <div className="pt-4 border-t border-slate-900 flex items-center gap-4">
                    <div className="h-4 bg-slate-900 rounded-lg w-16" />
                    <div className="h-4 bg-slate-900 rounded-lg w-16" />
                  </div>
                </div>
              ))}
            </div>
          ) : projects.length === 0 ? (
            /* Friendly Empty state interface */
            <div className="bg-slate-950 border border-dashed border-slate-850 rounded-2xl p-12 text-center flex flex-col items-center justify-center space-y-4 max-w-md mx-auto mt-6 shadow-xl">
              <div className="bg-emerald-500/10 text-emerald-400 p-4 rounded-2xl border border-emerald-500/20">
                <Briefcase className="w-10 h-10" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-extrabold text-white">No active workspaces</h3>
                <p className="text-xs text-slate-400 leading-relaxed max-w-xs">
                  Create your first workflow workspace to invite collaborators and tracking project constraints tasks successfully.
                </p>
              </div>
              <button
                onClick={() => {
                  setCreateError(null);
                  setIsModalOpen(true);
                }}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 px-5 rounded-xl text-xs flex items-center gap-2 transition duration-200 cursor-pointer shadow-md mt-2"
              >
                <FolderPlus className="w-4 h-4" />
                Create your first project
              </button>
            </div>
          ) : (
            /* Project listings dynamic map grid */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {projects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Deploy Workspace Creation Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            
            {/* Dark glass backdrop overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (!createLoading) setIsModalOpen(false);
              }}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm cursor-pointer"
            />

            {/* Modal Dialog container card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: 'spring', duration: 0.35 }}
              className="bg-slate-950 border border-slate-850 rounded-2xl shadow-2xl p-6 max-w-md w-full relative z-10"
            >
              
              {/* Header section with Close Button */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-900 mb-5">
                <div className="flex items-center gap-2">
                  <div className="bg-emerald-500/15 text-emerald-400 p-1.5 rounded-lg border border-emerald-500/20">
                    <FolderPlus className="w-4 h-4" />
                  </div>
                  <h3 className="font-extrabold text-sm text-white uppercase tracking-wider">Deploy Project Spec</h3>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  disabled={createLoading}
                  className="text-slate-500 hover:text-slate-200 p-1 bg-slate-900/60 hover:bg-slate-900 rounded-lg border border-slate-850/80 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Creation notification alert messages */}
              {createError && (
                <div className="mb-4 bg-rose-500/10 border border-rose-500/30 text-rose-300 p-3.5 rounded-xl text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-450 shrink-0 mt-0.5" />
                  <span className="leading-relaxed font-semibold">{createError}</span>
                </div>
              )}

              {/* Create workspace form fields */}
              <form onSubmit={handleCreateProject} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 tracking-wider block uppercase">Workspace Name</label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    placeholder="e.g. Relational Data migration"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-slate-900/60 border border-slate-850 hover:border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl py-2.5 px-3.5 text-xs text-white placeholder:text-slate-600 outline-none transition"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 tracking-wider block uppercase">Description Specification</label>
                  <textarea
                    rows={3}
                    maxLength={350}
                    placeholder="Detailed explanation outlining key operational project variables (optional)..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full bg-slate-900/60 border border-slate-850 hover:border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl py-2.5 px-3.5 text-xs text-white placeholder:text-slate-600 outline-none transition resize-none"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-3 border-t border-slate-900">
                  <button
                    type="button"
                    disabled={createLoading}
                    onClick={() => setIsModalOpen(false)}
                    className="bg-slate-900/80 hover:bg-slate-900 text-slate-400 hover:text-slate-250 border border-slate-850 font-semibold py-2 px-4 rounded-xl text-xs cursor-pointer transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createLoading || !name.trim()}
                    className="bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-bold py-2 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow"
                  >
                    {createLoading ? 'Deploying...' : 'Deploy Project'}
                    <ShieldCheck className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default Dashboard;
