import React from 'react';
import TaskCard from './TaskCard';
import { PlusCircle } from 'lucide-react';

const Column = ({ title, status, tasks = [], onAddTask, onEditTask }) => {
  // Styles depending on column type
  const statusStyles = {
    todo: {
      accent: 'bg-indigo-500',
      text: 'text-indigo-400',
      badge: 'bg-indigo-500/10 border-indigo-500/20 text-indigo-300'
    },
    in_progress: {
      accent: 'bg-amber-500',
      text: 'text-amber-400',
      badge: 'bg-amber-500/10 border-amber-500/20 text-amber-300'
    },
    done: {
      accent: 'bg-emerald-500',
      text: 'text-emerald-400',
      badge: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
    }
  };

  const style = statusStyles[status] || statusStyles.todo;

  return (
    <div className="flex flex-col bg-slate-950/40 border border-slate-850/80 rounded-2xl p-4 md:p-5 h-full space-y-4 max-h-[80vh] overflow-hidden">
      
      {/* Column Title Header Banner */}
      <div className="flex items-center justify-between border-b border-slate-900 pb-3 flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <div className={`w-2 h-2 rounded-full ${style.accent}`} />
          <h3 className="font-extrabold text-sm text-slate-200 uppercase tracking-wider">
            {title}
          </h3>
          <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${style.badge}`}>
            {tasks.length}
          </span>
        </div>

        {/* Add Task Quick Trigger */}
        <button
          onClick={() => onAddTask(status)}
          className="text-slate-500 hover:text-emerald-400 p-1 hover:bg-slate-900/60 rounded-lg transition duration-150 cursor-pointer"
          title={`Add task to ${title}`}
          id={`col-add-btn-${status}`}
        >
          <PlusCircle className="w-5 h-5" />
        </button>
      </div>

      {/* Task Cards list stream */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-3 scrollbar-thin">
        {tasks.length === 0 ? (
          <div className="border border-dashed border-slate-900 border-spacing-2.5 p-8 rounded-xl text-center text-xs text-slate-550 flex flex-col items-center justify-center space-y-2 h-40">
            <span className="font-medium text-slate-500">No active tasks</span>
            <button
              onClick={() => onAddTask(status)}
              className="text-[10px] text-emerald-500 hover:text-emerald-400 font-semibold uppercase tracking-wider"
            >
              + Create task
            </button>
          </div>
        ) : (
          tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onClick={() => onEditTask(task)}
            />
          ))
        )}
      </div>

    </div>
  );
};

export default Column;
