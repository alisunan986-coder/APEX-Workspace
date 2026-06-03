import React from 'react';
import { Calendar, User, Eye, ArrowRight } from 'lucide-react';

const TaskCard = ({ task, onClick }) => {
  // Color-coded priority configuration
  const priorityConfig = {
    low: {
      bg: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
      label: 'Low Priority'
    },
    medium: {
      bg: 'bg-amber-500/10 border-amber-500/20 text-amber-400',
      label: 'Medium Priority'
    },
    high: {
      bg: 'bg-rose-500/10 border-rose-500/20 text-rose-400',
      label: 'High Priority'
    }
  };

  const priority = task.priority?.toLowerCase() || 'medium';
  const config = priorityConfig[priority] || priorityConfig.medium;

  // Format Due Date
  const formatDueDate = (dateStr) => {
    if (!dateStr) return null;
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return null;
      return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return null;
    }
  };

  const formattedDate = formatDueDate(task.dueDate);
  const assigneeName = task.assignee?.name || 'Unassigned';

  return (
    <div
      onClick={onClick}
      className="group bg-slate-950 hover:bg-slate-900 border border-slate-850 hover:border-emerald-500/30 rounded-xl p-4 transition-all duration-200 cursor-pointer shadow-md relative overflow-hidden flex flex-col justify-between"
      id={`task-card-${task.id}`}
    >
      {/* Visual Accent bar depending on priority */}
      <div className={`absolute top-0 left-0 w-1 h-full ${
        priority === 'high' ? 'bg-rose-500' : priority === 'medium' ? 'bg-amber-500' : 'bg-emerald-500'
      }`} />

      <div className="space-y-3">
        {/* Priority and Actions */}
        <div className="flex items-center justify-between">
          <span className={`text-[9px] font-bold px-2 py-0.5 rounded border ${config.bg} uppercase tracking-wider`}>
            {config.label}
          </span>
          <span className="text-[10px] text-slate-500 group-hover:text-emerald-400 font-medium flex items-center gap-1 transition">
            <Eye className="w-3.5 h-3.5" />
            <span>Details</span>
          </span>
        </div>

        {/* Task Title & Snippet */}
        <div className="space-y-1">
          <h4 className="font-bold text-sm text-slate-200 group-hover:text-white transition duration-150 line-clamp-1">
            {task.title}
          </h4>
          {task.description && (
            <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
              {task.description}
            </p>
          )}
        </div>
      </div>

      {/* Meta Footer (Due Date & Target Assignee) */}
      <div className="mt-4 pt-3 border-t border-slate-900/60 flex items-center justify-between text-[11px] gap-2">
        <div className="flex items-center gap-1 text-slate-400 bg-slate-900/40 px-2 py-1 rounded-md border border-slate-850/60">
          <User className="w-3.5 h-3.5 text-emerald-500/70" />
          <span className="font-medium truncate max-w-[80px]" title={assigneeName}>
            {assigneeName}
          </span>
        </div>

        {formattedDate && (
          <div className="flex items-center gap-1 text-slate-400 font-mono">
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <span>{formattedDate}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default TaskCard;
