import { X, Flame, Trophy, CheckCircle2, FolderGit2, FileText, Download, ExternalLink, Shield } from 'lucide-react'

export default function StudentProfileModal({
  student,
  tasks,
  projects,
  assignments,
  onClose,
  onDownloadAssignment,
}) {
  if (!student) return null

  const studentTasks = tasks.filter((t) => t.user_id === student.id)
  const studentProjects = projects.filter((p) => p.user_id === student.id)
  const studentAssignments = assignments.filter((a) => a.user_id === student.id)

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center text-lg font-bold text-indigo-300">
              {student.full_name?.[0]?.toUpperCase() || 'S'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-white">{student.full_name}</h2>
                {student.role === 'admin' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    <Shield className="w-3 h-3" /> Admin
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Joined {new Date(student.created_at).toLocaleDateString()}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-3 my-4">
          <div className="bg-slate-800/70 rounded-xl p-3 border border-slate-700/60">
            <div className="flex items-center gap-1.5 text-amber-400 text-xs font-medium">
              <Flame className="w-4 h-4" /> Streak
            </div>
            <p className="text-xl font-bold text-white mt-1">{student.current_streak} days</p>
          </div>
          <div className="bg-slate-800/70 rounded-xl p-3 border border-slate-700/60">
            <div className="flex items-center gap-1.5 text-indigo-400 text-xs font-medium">
              <Trophy className="w-4 h-4" /> Points
            </div>
            <p className="text-xl font-bold text-white mt-1">{student.points} pts</p>
          </div>
          <div className="bg-slate-800/70 rounded-xl p-3 border border-slate-700/60">
            <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-medium">
              <CheckCircle2 className="w-4 h-4" /> Tasks Done
            </div>
            <p className="text-xl font-bold text-white mt-1">{studentTasks.length}</p>
          </div>
        </div>

        {/* Projects */}
        <div className="mt-5">
          <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2 mb-2">
            <FolderGit2 className="w-4 h-4 text-violet-400" /> Projects ({studentProjects.length})
          </h3>
          {studentProjects.length === 0 ? (
            <p className="text-sm text-slate-500">No projects posted yet.</p>
          ) : (
            <div className="space-y-2">
              {studentProjects.map((proj) => (
                <div key={proj.id} className="p-3 rounded-xl bg-slate-800/50 border border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">{proj.project_title}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-300">
                      {proj.status}
                    </span>
                  </div>
                  <p className="text-sm text-slate-300 mt-1">{proj.description}</p>
                  {proj.repo_or_demo_url && (
                    <a
                      href={proj.repo_or_demo_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-indigo-400 hover:underline mt-2"
                    >
                      View Link <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Assignments */}
        <div className="mt-5">
          <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2 mb-2">
            <FileText className="w-4 h-4 text-sky-400" /> Assignments ({studentAssignments.length})
          </h3>
          {studentAssignments.length === 0 ? (
            <p className="text-sm text-slate-500">No assignments uploaded yet.</p>
          ) : (
            <div className="space-y-2">
              {studentAssignments.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-slate-800/50 border border-slate-800 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-medium text-white text-sm">{item.title}</p>
                    <p className="text-xs text-slate-400">{item.file_name}</p>
                    {item.notes && <p className="text-xs text-slate-300 mt-1">{item.notes}</p>}
                  </div>
                  <button
                    onClick={() => onDownloadAssignment(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-medium text-white shrink-0 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> File
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Daily Tasks */}
        <div className="mt-5">
          <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2 mb-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Recent Daily Tasks ({studentTasks.length})
          </h3>
          {studentTasks.length === 0 ? (
            <p className="text-sm text-slate-500">No daily tasks logged yet.</p>
          ) : (
            <div className="space-y-2">
              {studentTasks.slice(0, 8).map((task) => (
                <div key={task.id} className="p-2.5 rounded-lg bg-slate-800/40 border border-slate-800 text-sm">
                  <div className="flex justify-between">
                    <span className="font-medium text-slate-200">{task.title}</span>
                    <span className="text-xs text-slate-400">{task.completed_on}</span>
                  </div>
                  {task.notes && <p className="text-xs text-slate-400 mt-1">{task.notes}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}