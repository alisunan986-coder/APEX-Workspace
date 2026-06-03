import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Layers, Shield, ChevronRight } from 'lucide-react';

const ProjectCard = ({ project }) => {
  const navigate = useNavigate();

  const memberCount = project.members?.length || 0;
  const taskCount = project.tasks?.length || 0;
  const ownerName = project.owner?.name || 'Unknown Owner';

  return (
    <div
      onClick={() => navigate(`/projects/${project.id}`)}
      className="group bg-slate-950 hover:bg-slate-900 border border-slate-850 hover:border-emerald-500/40 rounded-2xl p-6 transition duration-300 shadow-lg cursor-pointer flex flex-col justify-between h-full relative overflow-hidden"
    >
      {/* Decorative hover gradient corner */}
      <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-emerald-500/10 transition duration-300 pointer-events-none" />

      <div className="space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5 flex-1">
            <h3 className="font-extrabold text-white text-base tracking-tight group-hover:text-emerald-400 transition duration-200">
              {project.name}
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed line-clamp-2 h-9">
              {project.description || 'No description provided for this workspace project.'}
            </p>
          </div>
          <div className="text-slate-500 group-hover:text-emerald-400 transition duration-200 mt-1">
            <ChevronRight className="w-5 h-5 transform group-hover:translate-x-1 transition" />
          </div>
        </div>

        {/* Owner element */}
        <div className="flex items-center gap-1.5 bg-slate-900/60 border border-slate-850/80 rounded-lg px-2.5 py-1 w-fit">
          <Shield className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-[10px] text-slate-400 font-medium">
            Owner: <span className="text-slate-200 font-bold">{ownerName}</span>
          </span>
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-slate-900 flex items-center justify-between gap-6 text-slate-500">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5" title="Registered Project Members">
            <Users className="w-4 h-4 text-emerald-500/75" />
            <span className="text-xs font-semibold text-slate-300">
              {memberCount} <span className="text-slate-500 font-normal">{memberCount === 1 ? 'member' : 'members'}</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5" title="Tasks Board Constraints">
            <Layers className="w-4 h-4 text-emerald-500/75" />
            <span className="text-xs font-semibold text-slate-300">
              {taskCount} <span className="text-slate-500 font-normal">{taskCount === 1 ? 'task' : 'tasks'}</span>
            </span>
          </div>
        </div>

        {project._datasource && (
          <span className="text-[9px] font-mono font-bold bg-slate-900 text-amber-500 border border-amber-500/20 px-1.5 py-0.5 rounded uppercase">
            Preview State
          </span>
        )}
      </div>
    </div>
  );
};

export default ProjectCard;
