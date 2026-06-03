import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  PlusCircle, 
  Users, 
  UserPlus, 
  Trash2, 
  Briefcase, 
  Layers, 
  HelpCircle, 
  AlertTriangle, 
  RefreshCw,
  Sparkles,
  Inbox,
  UserCheck,
  Activity,
  X
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import Column from '../components/Column';
import TaskModal from '../components/TaskModal';

const ProjectBoard = () => {
  const { id: projectId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  // Project Info state
  const [project, setProject] = useState(null);
  
  // Tasks state
  const [tasks, setTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [tasksError, setTasksError] = useState(null);

  // Members state
  const [members, setMembers] = useState([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteError, setInviteError] = useState(null);
  const [inviteSuccess, setInviteSuccess] = useState(null);

  // Task Modal configuration states
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [defaultStatus, setDefaultStatus] = useState('todo');

  // Fetch Project board aggregate data
  const fetchBoardData = async () => {
    setTasksLoading(true);
    setTasksError(null);
    try {
      // 1. Fetch current project from projects list (or details if available)
      const projResponse = await api.get('/projects');
      if (projResponse.data && projResponse.data.projects) {
        const found = projResponse.data.projects.find(p => String(p.id) === String(projectId));
        if (found) {
          setProject(found);
        } else {
          // If we couldn't find the project, redirect to dashboard
          navigate('/dashboard');
          return;
        }
      }

      // 2. Fetch all tasks for the specific project
      const tasksResponse = await api.get(`/projects/${projectId}/tasks`);
      if (tasksResponse.data && tasksResponse.data.tasks) {
        setTasks(tasksResponse.data.tasks);
      } else {
        setTasks([]);
      }

      // 3. Fetch project members listing
      const membersResponse = await api.get(`/projects/${projectId}/members`);
      if (membersResponse.data && membersResponse.data.members) {
        setMembers(membersResponse.data.members);
      } else {
        setMembers([]);
      }

    } catch (err) {
      console.error('Failed to load Board analytics:', err);
      setTasksError('Error loading workspace documents. Please verify API server status.');
    } finally {
      setTasksLoading(false);
    }
  };

  useEffect(() => {
    if (projectId) {
      fetchBoardData();
    }
  }, [projectId]);

  // Handle Invitation delivery
  const handleInviteUser = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;

    setInviteLoading(true);
    setInviteError(null);
    setInviteSuccess(null);

    try {
      const response = await api.post(`/projects/${projectId}/members`, {
        email: inviteEmail.trim()
      });
      
      setInviteSuccess(response.data.message || 'User invited successfully!');
      setInviteEmail('');
      
      // Refresh board data
      await fetchBoardData();
    } catch (err) {
      console.error('Failed to invite project collaborator:', err);
      if (err.response && err.response.data) {
        setInviteError(err.response.data.error || 'Failed to complete project invitation.');
      } else {
        setInviteError('Network error. Suggest checking connection.');
      }
    } finally {
      setInviteLoading(false);
    }
  };

  // Remove member action
  const handleRemoveMember = async (userId) => {
    if (userId === project?.ownerId) {
      alert('The project owner cannot be removed from the project.');
      return;
    }
    if (!window.confirm('Are you key certain you want to remove this member from the project?')) return;

    try {
      await api.delete(`/projects/${projectId}/members/${userId}`);
      await fetchBoardData();
    } catch (err) {
      console.error('Failed to purge project member:', err);
      alert('Only the workspace owner can remove members.');
    }
  };

  // Callback after task modal manipulation (Add/Update/Delete) succeeds
  const handleTaskSubmitSuccess = () => {
    fetchBoardData();
  };

  // Open Task Modal for a brand new task
  const handleOpenAddTask = (columnStatus) => {
    setSelectedTask(null);
    setDefaultStatus(columnStatus || 'todo');
    setIsTaskModalOpen(true);
  };

  // Open Task Modal for editing an existing task
  const handleOpenEditTask = (task) => {
    // Inject the default status if needed
    setSelectedTask(task);
    setIsTaskModalOpen(true);
  };

  // Task filtering helpers
  const getTasksByStatus = (statusName) => {
    return tasks.filter(task => task.status?.toLowerCase() === statusName);
  };

  // Check if current user is owner
  const isOwner = project && user && project.ownerId === user.id;

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans flex flex-col">
      
      {/* Top Navbar */}
      <header className="bg-slate-950 border-b border-slate-850 px-6 py-4 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-4">
          <Link
            to="/dashboard"
            className="flex items-center justify-center p-2 bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-350 hover:text-white rounded-xl transition cursor-pointer"
            id="back-to-dashboard-lnk"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          
          <div className="flex items-center gap-3">
            <div className="bg-emerald-500/15 text-emerald-400 p-2 rounded-xl border border-emerald-500/20">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold text-white tracking-widest uppercase">
                {project ? project.name : 'Apex Board Workspace'}
              </h1>
              <p className="text-[10px] text-slate-500 font-mono">
                Collaborative board workspace console
              </p>
            </div>
          </div>
        </div>

        <div className="hidden lg:flex items-center gap-3 bg-slate-900 border border-slate-850 rounded-xl px-4 py-1.5 text-xs text-slate-400 font-medium">
          <Activity className="w-4 h-4 text-emerald-400 animate-pulse" />
          <span>Sync status: <strong className="text-white">Authoritative Node</strong></span>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 p-6 md:p-8 max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        
        {/* LEFT 3 COLUMNS: Kanban Board Workspace */}
        <section className="lg:col-span-3 space-y-6">
          
          {/* Workspace Title Panel */}
          <div className="bg-slate-950 border border-slate-850 p-6 rounded-2xl shadow-xl relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
            
            <div className="space-y-1">
              <span className="text-[9px] font-mono font-bold bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded uppercase tracking-wider">
                Workspace
              </span>
              <h2 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-400" />
                DASHBOARD BOARD
              </h2>
              <p className="text-xs text-slate-400 max-w-xl">
                {project?.description || 'Build core feature specifications, assign team members and track tasks visually.'}
              </p>
            </div>

            <button
              onClick={() => handleOpenAddTask('todo')}
              className="bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg transition duration-200 cursor-pointer"
              id="top-add-task-btn"
            >
              <PlusCircle className="w-4 h-4" />
              Add New Task
            </button>
          </div>

          {/* Catch board fetching/connection errors */}
          {tasksError && (
            <div className="bg-rose-500/10 border border-rose-500/25 p-4 rounded-xl flex items-center justify-between gap-4 text-xs text-rose-300">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-405 shrink-0" />
                <p className="font-semibold">{tasksError}</p>
              </div>
              <button 
                onClick={fetchBoardData}
                className="px-3 py-1.5 bg-rose-500/15 hover:bg-rose-500 text-white cursor-pointer rounded-lg font-bold flex items-center gap-1.5 transition"
              >
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                Reset Board
              </button>
            </div>
          )}

          {/* Kanban Columns setup */}
          {tasksLoading ? (
            /* Pulsing skeleton workspace grid */
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((columnId) => (
                <div key={columnId} className="bg-slate-950/40 border border-slate-850 rounded-2xl p-5 space-y-6 h-[60vh] animate-pulse">
                  <div className="flex items-center justify-between border-b border-slate-900 pb-3">
                    <div className="h-4 bg-slate-900 rounded-lg w-24" />
                    <div className="h-4 bg-slate-900 rounded-full w-6" />
                  </div>
                  <div className="space-y-4">
                    <div className="bg-slate-950 border border-slate-850 rounded-xl p-4 space-y-3 h-28">
                      <div className="h-4 bg-slate-900 rounded w-2/3" />
                      <div className="h-3 bg-slate-900 rounded w-full" />
                    </div>
                    <div className="bg-slate-950 border border-slate-850 rounded-xl p-4 h-28" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* Standard Grid Columns */
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
              
              <Column
                title="To Do"
                status="todo"
                tasks={getTasksByStatus('todo')}
                onAddTask={handleOpenAddTask}
                onEditTask={handleOpenEditTask}
              />

              <Column
                title="In Progress"
                status="in_progress"
                tasks={getTasksByStatus('in_progress')}
                onAddTask={handleOpenAddTask}
                onEditTask={handleOpenEditTask}
              />

              <Column
                title="Done"
                status="done"
                tasks={getTasksByStatus('done')}
                onAddTask={handleOpenAddTask}
                onEditTask={handleOpenEditTask}
              />

            </div>
          )}

        </section>

        {/* RIGHT COLUMN: Collaborators & Invites sidebar panel */}
        <aside className="space-y-6">
          
          {/* Members widget card */}
          <div className="bg-slate-950 border border-slate-850 rounded-2xl p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-900 pb-3">
              <h3 className="text-sm font-bold text-slate-305 tracking-wider flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-405" />
                PROJECT COLLABORATORS
              </h3>
              <span className="text-[10px] font-bold bg-slate-900 border border-slate-850 text-slate-400 px-2 py-0.5 rounded">
                {members.length} team
              </span>
            </div>

            {/* List members */}
            <div className="space-y-3 max-h-48 overflow-y-auto pr-1 scrollbar-thin">
              {members.map((member) => {
                const memberIsOwner = member.id === project?.ownerId;
                return (
                  <div 
                    key={member.id}
                    className="flex items-center justify-between bg-slate-900/60 hover:bg-slate-900 border border-slate-850/80 rounded-xl p-3 text-xs transition duration-150"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0">
                        {member.name ? member.name.charAt(0) : 'U'}
                      </div>
                      <div className="min-w-0">
                        <p className="font-extrabold text-slate-200 truncate leading-snug">
                          {member.name}
                        </p>
                        <p className="text-[10px] text-slate-500 truncate mt-0.5 leading-none">
                          {member.email}
                        </p>
                      </div>
                    </div>

                    {memberIsOwner ? (
                      <span className="text-[9px] font-bold bg-emerald-500/15 border border-emerald-500/25 text-emerald-400 px-1.5 py-0.5 rounded uppercase tracking-wider flex-shrink-0">
                        Owner
                      </span>
                    ) : isOwner ? (
                      <button
                        onClick={() => handleRemoveMember(member.id)}
                        className="text-slate-500 hover:text-rose-400 p-1 bg-slate-950 hover:bg-slate-900 border border-slate-850/80 rounded-lg transition shrink-0 cursor-pointer"
                        title="Remove member access"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>

            {/* Invitation workflow (Owner exclusive feature ideally) */}
            <div className="border-t border-slate-900 pt-5 space-y-4">
              <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                <UserPlus className="w-3.5 h-3.5" /> INVITE TEAM MEMBER
              </span>

              {inviteError && (
                <div className="bg-rose-500/10 border border-rose-500/25 p-3 rounded-lg text-xs text-rose-350 leading-relaxed font-semibold">
                  {inviteError}
                </div>
              )}

              {inviteSuccess && (
                <div className="bg-emerald-500/10 border border-emerald-500/25 p-3 rounded-lg text-xs text-emerald-300 leading-relaxed font-semibold">
                  {inviteSuccess}
                </div>
              )}

              <form onSubmit={handleInviteUser} className="space-y-3">
                <input
                  type="email"
                  required
                  placeholder="name@collaborator.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="w-full bg-slate-900/60 border border-slate-850 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl py-2 px-3 text-xs text-white placeholder:text-slate-600 outline-none transition"
                />
                <button
                  type="submit"
                  disabled={inviteLoading || !inviteEmail.trim()}
                  className="w-full bg-slate-900 border border-slate-800 hover:border-slate-700 hover:text-emerald-400 text-slate-300 font-bold py-2 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5 transition"
                >
                  {inviteLoading ? 'Sending Invitation...' : 'Send Invite'}
                </button>
              </form>
            </div>
          </div>

          {/* Quick instructions panel card */}
          <div className="bg-slate-950 border border-slate-850 rounded-2xl p-6 shadow-md space-y-3">
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest block">
              Instructions
            </span>
            <h4 className="text-xs font-bold text-slate-300">Kanban Board Guide</h4>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Click any task card in the status columns to inspect detail parameters, allocate assignees, update priorities, or delete task models permanently.
            </p>
          </div>

        </aside>

      </main>

      {/* Single shared Task modal instance */}
      <TaskModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        onSubmitSuccess={handleTaskSubmitSuccess}
        projectId={projectId}
        members={members}
        initialTask={selectedTask}
      />

    </div>
  );
};

export default ProjectBoard;
