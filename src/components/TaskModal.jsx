import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Calendar, User, AlignLeft, AlertCircle, Trash2, FolderPlus, Save, Layers } from 'lucide-react';
import api from '../services/api';

const TaskModal = ({ isOpen, onClose, onSubmitSuccess, projectId, members = [], initialTask = null }) => {
  const isEditMode = !!initialTask;

  // Form states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');
  const [assignedTo, setAssignedTo] = useState('');

  // Operational states
  const [loading, setLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  // Helper date parsing/formatting to YYYY-MM-DD for standard html date inputs
  const formatDateForInput = (dateStr) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return '';
      return d.toISOString().split('T')[0];
    } catch {
      return '';
    }
  };

  // Sync form states with initialTask when opening the modal
  useEffect(() => {
    if (initialTask) {
      setTitle(initialTask.title || '');
      setDescription(initialTask.description || '');
      setPriority(initialTask.priority?.toLowerCase() || 'medium');
      setDueDate(formatDateForInput(initialTask.dueDate));
      setAssignedTo(initialTask.assignee?.id || initialTask.assignedTo || '');
    } else {
      // Clear form for fresh task creation
      setTitle('');
      setDescription('');
      setPriority('medium');
      setDueDate('');
      setAssignedTo('');
    }
    setErrorMsg(null);
  }, [initialTask, isOpen]);

  if (!isOpen) return null;

  // Handle Create or Update submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('Task Title is required.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    // Build API payload
    const payload = {
      title: title.trim(),
      description: description.trim() || null,
      priority,
      dueDate: dueDate || null,
      assignedTo: assignedTo || null
    };

    try {
      if (isEditMode) {
        // PATCH /api/tasks/:id
        await api.patch(`/tasks/${initialTask.id}`, payload);
      } else {
        // POST /api/projects/:id/tasks
        await api.post(`/projects/${projectId}/tasks`, payload);
      }

      onSubmitSuccess();
      onClose();
    } catch (err) {
      console.error('Failed to save task:', err);
      if (err.response && err.response.data) {
        const data = err.response.data;
        if (data.errors) {
          setErrorMsg(data.errors.map(e => `${e.path || 'Field'}: ${e.msg}`).join(', '));
        } else {
          setErrorMsg(data.error || 'Failed to complete task submission.');
        }
      } else {
        setErrorMsg('Network error. Unable to establish safe connection.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Handle Delete task
  const handleDelete = async () => {
    if (!initialTask) return;
    if (!window.confirm('Are you key certain you want to permanently delete this task?')) return;

    setDeleteLoading(true);
    setErrorMsg(null);

    try {
      // DELETE /api/tasks/:id
      await api.delete(`/tasks/${initialTask.id}`);
      onSubmitSuccess();
      onClose();
    } catch (err) {
      console.error('Failed to delete task:', err);
      if (err.response && err.response.data) {
        setErrorMsg(err.response.data.error || 'Failed to delete task.');
      } else {
        setErrorMsg('Network error. Unable to establish safe connection.');
      }
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop glass overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => {
            if (!loading && !deleteLoading) onClose();
          }}
          className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm cursor-pointer"
        />

        {/* Modal dialog wrapper card */}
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
                <Layers className="w-4 h-4" />
              </div>
              <h3 className="font-extrabold text-sm text-white uppercase tracking-wider">
                {isEditMode ? 'Modify Task Specification' : 'Deploy New Task'}
              </h3>
            </div>
            <button
              onClick={onClose}
              disabled={loading || deleteLoading}
              className="text-slate-500 hover:text-slate-200 p-1 bg-slate-900/60 hover:bg-slate-900 rounded-lg border border-slate-850/80 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Creation/validation error notices */}
          {errorMsg && (
            <div className="mb-4 bg-rose-500/10 border border-rose-500/30 text-rose-300 p-3.5 rounded-xl text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-450 shrink-0 mt-0.5" />
              <span className="leading-relaxed font-semibold">{errorMsg}</span>
            </div>
          )}

          {/* Form Content */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Title field */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 tracking-wider block uppercase">Task Title</label>
              <input
                type="text"
                required
                maxLength={120}
                placeholder="e.g. Implement schema validations"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-slate-900/60 border border-slate-850 hover:border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl py-2.5 px-3.5 text-xs text-white placeholder:text-slate-650 outline-none transition"
              />
            </div>

            {/* Description textarea */}
            <div className="space-y-1.5 opacity-90">
              <label className="text-[10px] font-bold text-slate-400 tracking-wider block uppercase flex items-center gap-1">
                <AlignLeft className="w-3 h-3 text-slate-550" /> Description
              </label>
              <textarea
                rows={3}
                maxLength={450}
                placeholder="Explicate specific deliverables or task definitions..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-slate-900/60 border border-slate-850 hover:border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl py-2.5 px-3.5 text-xs text-white placeholder:text-slate-650 outline-none transition resize-none"
              />
            </div>

            {/* Priority state dropdown */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 tracking-wider block uppercase">Priority Rank</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full bg-slate-900/60 border border-slate-850 focus:border-emerald-500 hover:border-slate-800 focus:ring-1 focus:ring-emerald-500 rounded-xl py-2.5 px-3.5 text-xs text-white outline-none transition"
                >
                  <option value="low" className="bg-slate-950 text-slate-200">Low Priority</option>
                  <option value="medium" className="bg-slate-950 text-slate-200">Medium Priority</option>
                  <option value="high" className="bg-slate-950 text-slate-200">High Priority</option>
                </select>
              </div>

              {/* Due Date entry */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 tracking-wider block uppercase flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-slate-555" /> Due Date
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full bg-slate-900/60 border border-slate-850 focus:border-emerald-500 hover:border-slate-800 focus:ring-1 focus:ring-emerald-500 rounded-xl py-2 px-3.5 text-xs text-white outline-none transition"
                />
              </div>
            </div>

            {/* Assigned Member select list */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 tracking-wider block uppercase flex items-center gap-1">
                <User className="w-3 h-3 text-slate-555" /> Assign To Project Member
              </label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full bg-slate-900/60 border border-slate-850 focus:border-emerald-500 hover:border-slate-800 focus:ring-1 focus:ring-emerald-500 rounded-xl py-2.5 px-3.5 text-xs text-white outline-none transition"
              >
                <option value="" className="bg-slate-950 text-slate-500">Unassigned / Open Task</option>
                {members.map((member) => (
                  <option key={member.id} value={member.id} className="bg-slate-950 text-slate-200">
                    {member.name} ({member.email})
                  </option>
                ))}
              </select>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-900 mt-6">
              {isEditMode ? (
                <button
                  type="button"
                  disabled={loading || deleteLoading}
                  onClick={handleDelete}
                  className="bg-rose-500/10 hover:bg-rose-500 text-rose-450 hover:text-white border border-rose-500/20 font-bold py-2 px-3.5 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  {deleteLoading ? 'Purging...' : 'Delete'}
                </button>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={loading || deleteLoading}
                  onClick={onClose}
                  className="bg-slate-900/85 hover:bg-slate-900 text-slate-450 hover:text-slate-250 border border-slate-850 font-semibold py-2 px-4 rounded-xl text-xs cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || deleteLoading || !title.trim()}
                  className="bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-bold py-2 px-4-6 rounded-xl text-xs flex items-center gap-1.5 shadow"
                >
                  {isEditMode ? (
                    <>
                      <Save className="w-4 h-4" />
                      {loading ? 'Saving...' : 'Save Changes'}
                    </>
                  ) : (
                    <>
                      <FolderPlus className="w-4 h-4" />
                      {loading ? 'Creating...' : 'Add Task'}
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default TaskModal;
