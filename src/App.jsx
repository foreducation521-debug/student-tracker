import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import AuthPage from './components/AuthPage'
import StudentProfileModal from './components/StudentProfileModal'
import {
  Code2,
  Flame,
  Trophy,
  PlusCircle,
  LayoutList,
  Users,
  Shield,
  LogOut,
  CheckCircle2,
  FolderGit2,
  FileUp,
  Download,
  ExternalLink,
  Trash2,
  Pencil,
  Award,
  X,
} from 'lucide-react'

function getBadge(points, streak) {
  if (streak >= 14 || points >= 300) {
    return {
      label: 'Code Master',
      color: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    }
  }
  if (streak >= 7 || points >= 150) {
    return {
      label: 'Consistent Builder',
      color: 'bg-violet-500/20 text-violet-300 border-violet-500/40',
    }
  }
  if (points >= 50) {
    return {
      label: 'Rising Coder',
      color: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
    }
  }
  return {
    label: 'Starter',
    color: 'bg-slate-700/60 text-slate-300 border-slate-600',
  }
}

export default function App() {
  const [session, setSession] = useState(null)
  const [loadingSession, setLoadingSession] = useState(true)
  const [activeTab, setActiveTab] = useState('feed')

  // Data states
  const [profiles, setProfiles] = useState([])
  const [tasks, setTasks] = useState([])
  const [projects, setProjects] = useState([])
  const [assignments, setAssignments] = useState([])
  const [selectedStudent, setSelectedStudent] = useState(null)

  // Edit modal state
  const [editingItem, setEditingItem] = useState(null)

  // Forms
  const [taskTitle, setTaskTitle] = useState('')
  const [taskNotes, setTaskNotes] = useState('')
  const [projectTitle, setProjectTitle] = useState('')
  const [projectStatus, setProjectStatus] = useState('In Progress')
  const [projectDesc, setProjectDesc] = useState('')
  const [projectUrl, setProjectUrl] = useState('')
  const [assignTitle, setAssignTitle] = useState('')
  const [assignNotes, setAssignNotes] = useState('')
  const [assignFile, setAssignFile] = useState(null)

  const [submitting, setSubmitting] = useState(false)
  const [banner, setBanner] = useState({ type: '', text: '' })

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoadingSession(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session?.user) {
      fetchAllData(session.user)
    }
  }, [session])

  function notify(type, text) {
    setBanner({ type, text })
    setTimeout(() => setBanner({ type: '', text: '' }), 4000)
  }

  async function fetchAllData(user = session?.user) {
    const [profilesRes, tasksRes, projectsRes, assignmentsRes] = await Promise.all([
      supabase.from('profiles').select('*').order('points', { ascending: false }),
      supabase.from('daily_tasks').select('*').order('created_at', { ascending: false }),
      supabase.from('project_updates').select('*').order('created_at', { ascending: false }),
      supabase.from('assignments').select('*').order('created_at', { ascending: false }),
    ])

    let loadedProfiles = profilesRes.data || []

    if (user && !profilesRes.error && !loadedProfiles.some((p) => p.id === user.id)) {
      const { data: createdProfile } = await supabase
        .from('profiles')
        .upsert({
          id: user.id,
          full_name: user.user_metadata?.full_name || user.email.split('@')[0],
          role: 'student',
        })
        .select()
        .single()

      if (createdProfile) {
        loadedProfiles = [createdProfile, ...loadedProfiles]
      }
    }

    setProfiles(loadedProfiles)
    if (tasksRes.data) setTasks(tasksRes.data)
    if (projectsRes.data) setProjects(projectsRes.data)
    if (assignmentsRes.data) setAssignments(assignmentsRes.data)
  }

  const currentUser = profiles.find((p) => p.id === session?.user?.id)
  const isAdmin = currentUser?.role === 'admin'
  const profileMap = Object.fromEntries(profiles.map((p) => [p.id, p]))

  // 1. Log Daily Task
  async function handleLogTask(e) {
    e.preventDefault()
    if (!taskTitle.trim() || !currentUser) return
    setSubmitting(true)

    const today = new Date().toISOString().split('T')[0]
    const yesterdayDate = new Date()
    yesterdayDate.setDate(yesterdayDate.getDate() - 1)
    const yesterday = yesterdayDate.toISOString().split('T')[0]

    let newStreak = currentUser.current_streak || 0
    if (currentUser.last_task_date === today) {
      newStreak = Math.max(1, newStreak)
    } else if (currentUser.last_task_date === yesterday) {
      newStreak += 1
    } else {
      newStreak = 1
    }

    const { error: taskError } = await supabase.from('daily_tasks').insert({
      user_id: currentUser.id,
      title: taskTitle.trim(),
      notes: taskNotes.trim() || null,
      points_awarded: 10,
      completed_on: today,
    })

    if (taskError) {
      notify('error', taskError.message)
      setSubmitting(false)
      return
    }

    await supabase
      .from('profiles')
      .update({
        points: (currentUser.points || 0) + 10,
        current_streak: newStreak,
        last_task_date: today,
      })
      .eq('id', currentUser.id)

    setTaskTitle('')
    setTaskNotes('')
    await fetchAllData(session.user)
    notify('success', 'Daily task logged! +10 points earned.')
    setSubmitting(false)
    setActiveTab('feed')
  }

  // 2. Post Project Update
  async function handlePostProject(e) {
    e.preventDefault()
    if (!projectTitle.trim() || !projectDesc.trim() || !currentUser) return
    setSubmitting(true)

    const { error } = await supabase.from('project_updates').insert({
      user_id: currentUser.id,
      project_title: projectTitle.trim(),
      status: projectStatus,
      description: projectDesc.trim(),
      repo_or_demo_url: projectUrl.trim() || null,
    })

    if (error) {
      notify('error', error.message)
      setSubmitting(false)
      return
    }

    await supabase
      .from('profiles')
      .update({ points: (currentUser.points || 0) + 20 })
      .eq('id', currentUser.id)

    setProjectTitle('')
    setProjectDesc('')
    setProjectUrl('')
    await fetchAllData(session.user)
    notify('success', 'Project update posted! +20 points earned.')
    setSubmitting(false)
    setActiveTab('feed')
  }

  // 3. Upload Assignment
  async function handleUploadAssignment(e) {
    e.preventDefault()
    if (!assignTitle.trim() || !assignFile || !currentUser) return
    setSubmitting(true)

    const cleanName = assignFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const filePath = `${currentUser.id}/${Date.now()}_${cleanName}`

    const { error: uploadError } = await supabase.storage
      .from('assignments')
      .upload(filePath, assignFile)

    if (uploadError) {
      notify('error', `Upload failed: ${uploadError.message}`)
      setSubmitting(false)
      return
    }

    const { error: dbError } = await supabase.from('assignments').insert({
      user_id: currentUser.id,
      title: assignTitle.trim(),
      file_path: filePath,
      file_name: assignFile.name,
      notes: assignNotes.trim() || null,
    })

    if (dbError) {
      notify('error', dbError.message)
      setSubmitting(false)
      return
    }

    await supabase
      .from('profiles')
      .update({ points: (currentUser.points || 0) + 25 })
      .eq('id', currentUser.id)

    setAssignTitle('')
    setAssignNotes('')
    setAssignFile(null)
    e.target.reset()
    await fetchAllData(session.user)
    notify('success', 'Assignment uploaded! +25 points earned.')
    setSubmitting(false)
    setActiveTab('feed')
  }

  // Update / Edit an existing Task, Project, or Assignment
  async function handleSaveEdit(e) {
    e.preventDefault()
    if (!editingItem) return
    setSubmitting(true)

    let error = null

    if (editingItem.feedType === 'task') {
      const res = await supabase
        .from('daily_tasks')
        .update({
          title: editingItem.title.trim(),
          notes: editingItem.notes?.trim() || null,
        })
        .eq('id', editingItem.id)
      error = res.error
    } else if (editingItem.feedType === 'project') {
      const res = await supabase
        .from('project_updates')
        .update({
          project_title: editingItem.project_title.trim(),
          status: editingItem.status,
          description: editingItem.description.trim(),
          repo_or_demo_url: editingItem.repo_or_demo_url?.trim() || null,
        })
        .eq('id', editingItem.id)
      error = res.error
    } else if (editingItem.feedType === 'assignment') {
      let newFilePath = editingItem.file_path
      let newFileName = editingItem.file_name

      // If user picked a replacement file
      if (editingItem.newFile) {
        const cleanName = editingItem.newFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')
        const uploadPath = `${editingItem.user_id}/${Date.now()}_${cleanName}`
        const { error: upErr } = await supabase.storage
          .from('assignments')
          .upload(uploadPath, editingItem.newFile)

        if (upErr) {
          notify('error', `File update failed: ${upErr.message}`)
          setSubmitting(false)
          return
        }

        await supabase.storage.from('assignments').remove([editingItem.file_path])
        newFilePath = uploadPath
        newFileName = editingItem.newFile.name
      }

      const res = await supabase
        .from('assignments')
        .update({
          title: editingItem.title.trim(),
          notes: editingItem.notes?.trim() || null,
          file_path: newFilePath,
          file_name: newFileName,
        })
        .eq('id', editingItem.id)
      error = res.error
    }

    if (error) {
      notify('error', `Update failed: ${error.message}`)
      setSubmitting(false)
      return
    }

    setEditingItem(null)
    await fetchAllData(session.user)
    notify('success', 'Updated successfully!')
    setSubmitting(false)
  }

  // Delete an entry (for owner or admin) and deduct awarded points
  async function handleDeleteFeedItem(item) {
    if (!window.confirm('Are you sure you want to delete this entry?')) return

    const table =
      item.feedType === 'task'
        ? 'daily_tasks'
        : item.feedType === 'project'
        ? 'project_updates'
        : 'assignments'

    const pointsToDeduct =
      item.feedType === 'task' ? 10 : item.feedType === 'project' ? 20 : 25

    if (item.feedType === 'assignment' && item.file_path) {
      await supabase.storage.from('assignments').remove([item.file_path])
    }

    const { error } = await supabase.from(table).delete().eq('id', item.id)
    if (error) {
      notify('error', `Delete failed: ${error.message}`)
      return
    }

    const owner = profileMap[item.user_id]
    if (owner) {
      await supabase
        .from('profiles')
        .update({ points: Math.max(0, (owner.points || 0) - pointsToDeduct) })
        .eq('id', owner.id)
    }

    await fetchAllData(session.user)
    notify('success', 'Entry deleted.')
  }

  // Download Assignment via Signed URL
  async function handleDownloadAssignment(item) {
    const { data, error } = await supabase.storage
      .from('assignments')
      .createSignedUrl(item.file_path, 60)

    if (error || !data?.signedUrl) {
      notify('error', 'Could not open file.')
      return
    }
    window.open(data.signedUrl, '_blank')
  }

  // Admin: Toggle Role
  async function handleToggleRole(profile) {
    const nextRole = profile.role === 'admin' ? 'student' : 'admin'
    await supabase.from('profiles').update({ role: nextRole }).eq('id', profile.id)
    await fetchAllData(session.user)
    notify('success', `${profile.full_name} is now ${nextRole}.`)
  }

  if (loadingSession) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center">
        Loading CodeTrack...
      </div>
    )
  }

  if (!session) {
    return <AuthPage />
  }

  const combinedFeed = [
    ...tasks.map((t) => ({ ...t, feedType: 'task' })),
    ...projects.map((p) => ({ ...p, feedType: 'project' })),
    ...assignments.map((a) => ({ ...a, feedType: 'assignment' })),
  ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))

  const myBadge = getBadge(currentUser?.points || 0, currentUser?.current_streak || 0)

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-slate-900/90 backdrop-blur border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-600 text-white">
              <Code2 className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight text-white">CodeTrack</span>
              <span className="hidden sm:inline text-xs text-slate-400 ml-2">
                Student Coding & Project Hub
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-sm font-semibold">
              <Flame className="w-4 h-4" />
              <span>{currentUser?.current_streak || 0}d</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-sm font-semibold">
              <Trophy className="w-4 h-4" />
              <span>{currentUser?.points || 0} pts</span>
            </div>
            <button
              onClick={() => currentUser && setSelectedStudent(currentUser)}
              className="text-sm font-medium text-slate-200 hover:text-indigo-400 cursor-pointer"
            >
              {currentUser?.full_name || session.user.email}
            </button>
            <button
              onClick={() => supabase.auth.signOut()}
              title="Sign Out"
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {banner.text && (
          <div
            className={`mb-5 p-3.5 rounded-xl text-sm font-medium ${
              banner.type === 'error'
                ? 'bg-red-500/15 border border-red-500/40 text-red-300'
                : 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300'
            }`}
          >
            {banner.text}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setActiveTab('feed')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
              activeTab === 'feed'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
            }`}
          >
            <LayoutList className="w-4 h-4" /> Activity Feed
          </button>

          <button
            onClick={() => setActiveTab('log')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
              activeTab === 'log'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
            }`}
          >
            <PlusCircle className="w-4 h-4" /> Log Task / Project / Assignment
          </button>

          <button
            onClick={() => setActiveTab('leaderboard')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
              activeTab === 'leaderboard'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
            }`}
          >
            <Users className="w-4 h-4" /> Students & Leaderboard ({profiles.length})
          </button>

          {isAdmin && (
            <button
              onClick={() => setActiveTab('admin')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
                activeTab === 'admin'
                  ? 'bg-amber-600 text-white'
                  : 'bg-slate-900 text-amber-300 hover:bg-slate-800 border border-amber-500/30'
              }`}
            >
              <Shield className="w-4 h-4" /> Admin Panel
            </button>
          )}
        </div>

        {/* TAB 1: COMMUNITY FEED */}
        {activeTab === 'feed' && (
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              {combinedFeed.length === 0 ? (
                <div className="p-10 text-center bg-slate-900 border border-slate-800 rounded-2xl">
                  <p className="text-slate-300 font-medium">No activity posted yet.</p>
                  <p className="text-sm text-slate-500 mt-1">
                    Click “Log Task / Project / Assignment” to post your first update!
                  </p>
                </div>
              ) : (
                combinedFeed.map((item) => {
                  const author = profileMap[item.user_id]
                  const canManage = item.user_id === currentUser?.id || isAdmin
                  return (
                    <div
                      key={`${item.feedType}-${item.id}`}
                      className="p-5 bg-slate-900 border border-slate-800 rounded-2xl hover:border-slate-700 transition"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2.5">
                          <button
                            onClick={() => author && setSelectedStudent(author)}
                            className="w-9 h-9 rounded-full bg-indigo-600/25 border border-indigo-500/40 flex items-center justify-center font-bold text-indigo-300 text-sm cursor-pointer"
                          >
                            {author?.full_name?.[0]?.toUpperCase() || '?'}
                          </button>
                          <div>
                            <button
                              onClick={() => author && setSelectedStudent(author)}
                              className="font-semibold text-white hover:text-indigo-400 text-sm cursor-pointer"
                            >
                              {author?.full_name || 'Student'}
                            </button>
                            <p className="text-xs text-slate-500">
                              {new Date(item.created_at).toLocaleString()}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {item.feedType === 'task' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/15 text-emerald-300">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Daily Task (+10 pts)
                            </span>
                          )}
                          {item.feedType === 'project' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-violet-500/15 text-violet-300">
                              <FolderGit2 className="w-3.5 h-3.5" /> Project • {item.status}
                            </span>
                          )}
                          {item.feedType === 'assignment' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-sky-500/15 text-sky-300">
                              <FileUp className="w-3.5 h-3.5" /> Assignment (+25 pts)
                            </span>
                          )}

                          {canManage && (
                            <div className="flex items-center gap-1 ml-1">
                              <button
                                onClick={() => setEditingItem({ ...item, newFile: null })}
                                title="Edit"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-300 hover:bg-slate-800 cursor-pointer"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteFeedItem(item)}
                                title="Delete"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {item.feedType === 'task' && (
                        <div>
                          <h3 className="font-semibold text-white">{item.title}</h3>
                          {item.notes && (
                            <p className="text-sm text-slate-300 mt-1">{item.notes}</p>
                          )}
                        </div>
                      )}

                      {item.feedType === 'project' && (
                        <div>
                          <h3 className="font-semibold text-white text-lg">
                            {item.project_title}
                          </h3>
                          <p className="text-sm text-slate-300 mt-1">{item.description}</p>
                          {item.repo_or_demo_url && (
                            <a
                              href={item.repo_or_demo_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-indigo-400 hover:underline mt-2.5"
                            >
                              Open Repository / Demo <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      )}

                      {item.feedType === 'assignment' && (
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <h3 className="font-semibold text-white">{item.title}</h3>
                            <p className="text-xs text-slate-400 mt-0.5">{item.file_name}</p>
                            {item.notes && (
                              <p className="text-sm text-slate-300 mt-1">{item.notes}</p>
                            )}
                          </div>
                          <button
                            onClick={() => handleDownloadAssignment(item)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white cursor-pointer"
                          >
                            <Download className="w-4 h-4 text-sky-400" /> Download File
                          </button>
                        </div>
                      )}
                    </div>
                  )
                })
              )}
            </div>

            {/* Right Sidebar */}
            <div className="space-y-4">
              <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-white">Your Progress</h2>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${myBadge.color}`}
                  >
                    <Award className="w-3 h-3 inline mr-1" />
                    {myBadge.label}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3 mt-4">
                  <div className="p-3 rounded-xl bg-slate-800/60">
                    <p className="text-xs text-slate-400">Current Streak</p>
                    <p className="text-2xl font-bold text-amber-400 mt-0.5">
                      {currentUser?.current_streak || 0} days
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-800/60">
                    <p className="text-xs text-slate-400">Total Points</p>
                    <p className="text-2xl font-bold text-indigo-400 mt-0.5">
                      {currentUser?.points || 0}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setActiveTab('log')}
                  className="mt-4 w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white cursor-pointer"
                >
                  + Log Today’s Work
                </button>
              </div>

              <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl">
                <h2 className="font-bold text-white mb-3 flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-400" /> Top Learners
                </h2>
                <div className="space-y-2.5">
                  {profiles.slice(0, 5).map((student, idx) => (
                    <button
                      key={student.id}
                      onClick={() => setSelectedStudent(student)}
                      className="w-full flex items-center justify-between p-2.5 rounded-xl bg-slate-800/50 hover:bg-slate-800 text-left transition cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="text-xs font-bold text-slate-400 w-4">
                          #{idx + 1}
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-white">
                            {student.full_name}
                          </p>
                          <p className="text-xs text-slate-400">
                            {student.current_streak}d streak
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-bold text-indigo-400">
                        {student.points} pts
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: LOG FORMS */}
        {activeTab === 'log' && (
          <div className="grid md:grid-cols-3 gap-6">
            <form
              onSubmit={handleLogTask}
              className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-4"
            >
              <div className="flex items-center gap-2 text-emerald-400 font-bold">
                <CheckCircle2 className="w-5 h-5" />
                <h2>Log Daily Task (+10 pts)</h2>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  What did you practice today?
                </label>
                <input
                  type="text"
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="e.g. Solved 5 array problems in Python"
                  className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Notes / Key Takeaway (Optional)
                </label>
                <textarea
                  rows={3}
                  value={taskNotes}
                  onChange={(e) => setTaskNotes(e.target.value)}
                  placeholder="What did you learn or find tricky?"
                  className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-sm font-semibold text-white cursor-pointer"
              >
                {submitting ? 'Saving...' : 'Complete Daily Task'}
              </button>
            </form>

            <form
              onSubmit={handlePostProject}
              className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-4"
            >
              <div className="flex items-center gap-2 text-violet-400 font-bold">
                <FolderGit2 className="w-5 h-5" />
                <h2>Share Project Update (+20 pts)</h2>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Project Name</label>
                <input
                  type="text"
                  required
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  placeholder="e.g. Personal Expense Tracker"
                  className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Status</label>
                <select
                  value={projectStatus}
                  onChange={(e) => setProjectStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white"
                >
                  <option>Planning</option>
                  <option>In Progress</option>
                  <option>Completed</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  What are you building?
                </label>
                <textarea
                  rows={2}
                  required
                  value={projectDesc}
                  onChange={(e) => setProjectDesc(e.target.value)}
                  placeholder="Describe features, tech stack, or progress..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  GitHub / Live URL (Optional)
                </label>
                <input
                  type="url"
                  value={projectUrl}
                  onChange={(e) => setProjectUrl(e.target.value)}
                  placeholder="https://github.com/..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-sm font-semibold text-white cursor-pointer"
              >
                {submitting ? 'Posting...' : 'Post Project Update'}
              </button>
            </form>

            <form
              onSubmit={handleUploadAssignment}
              className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-4"
            >
              <div className="flex items-center gap-2 text-sky-400 font-bold">
                <FileUp className="w-5 h-5" />
                <h2>Upload Assignment (+25 pts)</h2>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Assignment Title
                </label>
                <input
                  type="text"
                  required
                  value={assignTitle}
                  onChange={(e) => setAssignTitle(e.target.value)}
                  placeholder="e.g. Week 2 Loops & Functions"
                  className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Select File (.py, .cpp, .js, .zip, .pdf)
                </label>
                <input
                  type="file"
                  required
                  onChange={(e) => setAssignFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-slate-800 file:text-white hover:file:bg-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Notes (Optional)</label>
                <textarea
                  rows={2}
                  value={assignNotes}
                  onChange={(e) => setAssignNotes(e.target.value)}
                  placeholder="Any comments about your solution..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-sm font-semibold text-white cursor-pointer"
              >
                {submitting ? 'Uploading...' : 'Upload Assignment'}
              </button>
            </form>
          </div>
        )}

        {/* TAB 3: STUDENTS & LEADERBOARD */}
        {activeTab === 'leaderboard' && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {profiles.map((student, index) => {
              const badge = getBadge(student.points, student.current_streak)
              return (
                <div
                  key={student.id}
                  onClick={() => setSelectedStudent(student)}
                  className="p-5 bg-slate-900 border border-slate-800 hover:border-indigo-500/50 rounded-2xl cursor-pointer transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-800 text-slate-300">
                      Rank #{index + 1}
                    </span>
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full border ${badge.color}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white mt-3">{student.full_name}</h3>
                  <div className="flex items-center gap-4 mt-3 text-sm">
                    <span className="text-amber-400 font-semibold">
                      <Flame className="w-4 h-4 inline mr-1" />
                      {student.current_streak}d streak
                    </span>
                    <span className="text-indigo-400 font-semibold">
                      <Trophy className="w-4 h-4 inline mr-1" />
                      {student.points} pts
                    </span>
                  </div>
                  <p className="text-xs text-indigo-400 mt-4">
                    Click to view profile & uploads →
                  </p>
                </div>
              )
            })}
          </div>
        )}

        {/* TAB 4: ADMIN PANEL */}
        {activeTab === 'admin' && isAdmin && (
          <div className="space-y-6">
            <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl">
              <h2 className="font-bold text-white text-lg mb-4">
                Manage Students & Roles
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="py-2">Student</th>
                      <th className="py-2">Role</th>
                      <th className="py-2">Streak</th>
                      <th className="py-2">Points</th>
                      <th className="py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {profiles.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 font-medium text-white">{p.full_name}</td>
                        <td className="py-3 capitalize text-slate-300">{p.role}</td>
                        <td className="py-3 text-amber-400">{p.current_streak}d</td>
                        <td className="py-3 text-indigo-400">{p.points}</td>
                        <td className="py-3">
                          {p.id !== currentUser.id && (
                            <button
                              onClick={() => handleToggleRole(p)}
                              className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-white cursor-pointer"
                            >
                              Make {p.role === 'admin' ? 'Student' : 'Admin'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl">
              <h2 className="font-bold text-white text-lg mb-4">Moderate Recent Posts</h2>
              <div className="space-y-2">
                {combinedFeed.slice(0, 15).map((item) => (
                  <div
                    key={`mod-${item.feedType}-${item.id}`}
                    className="flex items-center justify-between p-3 rounded-xl bg-slate-800/50 text-sm"
                  >
                    <div>
                      <span className="text-xs uppercase font-bold text-indigo-400 mr-2">
                        [{item.feedType}]
                      </span>
                      <span className="text-white font-medium">
                        {item.title || item.project_title}
                      </span>
                      <span className="text-xs text-slate-400 ml-2">
                        by {profileMap[item.user_id]?.full_name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setEditingItem({ ...item, newFile: null })}
                        className="p-1.5 text-indigo-400 hover:bg-indigo-500/10 rounded-lg cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteFeedItem(item)}
                        className="p-1.5 text-red-400 hover:bg-red-500/10 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Edit Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="font-bold text-lg text-white">
                Edit{' '}
                {editingItem.feedType === 'task'
                  ? 'Daily Task'
                  : editingItem.feedType === 'project'
                  ? 'Project Update'
                  : 'Assignment'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {editingItem.feedType === 'task' && (
              <>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Task Title</label>
                  <input
                    type="text"
                    required
                    value={editingItem.title}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, title: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Notes</label>
                  <textarea
                    rows={3}
                    value={editingItem.notes || ''}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, notes: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white"
                  />
                </div>
              </>
            )}

            {editingItem.feedType === 'project' && (
              <>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Project Name</label>
                  <input
                    type="text"
                    required
                    value={editingItem.project_title}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, project_title: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Status</label>
                  <select
                    value={editingItem.status}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, status: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white"
                  >
                    <option>Planning</option>
                    <option>In Progress</option>
                    <option>Completed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Description</label>
                  <textarea
                    rows={3}
                    required
                    value={editingItem.description}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, description: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    GitHub / Live URL
                  </label>
                  <input
                    type="url"
                    value={editingItem.repo_or_demo_url || ''}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        repo_or_demo_url: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white"
                  />
                </div>
              </>
            )}

            {editingItem.feedType === 'assignment' && (
              <>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Assignment Title
                  </label>
                  <input
                    type="text"
                    required
                    value={editingItem.title}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, title: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Replace File (Optional — current: {editingItem.file_name})
                  </label>
                  <input
                    type="file"
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        newFile: e.target.files?.[0] || null,
                      })
                    }
                    className="w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-slate-800 file:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Notes</label>
                  <textarea
                    rows={2}
                    value={editingItem.notes || ''}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, notes: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white"
                  />
                </div>
              </>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white cursor-pointer"
              >
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      <StudentProfileModal
        student={selectedStudent}
        tasks={tasks}
        projects={projects}
        assignments={assignments}
        onClose={() => setSelectedStudent(null)}
        onDownloadAssignment={handleDownloadAssignment}
      />
    </div>
  )
}