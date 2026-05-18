'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Plus,
  CheckCircle2,
  Circle,
  Clock,
  AlertTriangle,
  Calendar,
  User,
  MoreHorizontal,
  Trash2,
  Pencil,
  Filter,
  Search,
  X,
  Link2,
  AlarmClock,
  ListTodo,
  Target,
} from 'lucide-react';
import {
  useCreateTask,
  useUpdateTask,
  useCompleteTask,
  useDeleteTask,
  useSnoozeTask,
} from '@/hooks/convex/useTasks';
import type { Id } from '@/convex/_generated/dataModel';

interface Task {
  _id: string;
  title: string;
  description?: string;
  status: 'TODO' | 'IN_PROGRESS' | 'COMPLETED';
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  dueDate?: number;
  completedAt?: number;
  snoozedUntil?: number;
  assignee?: { id: string; name: string; avatarUrl?: string } | null;
  contact?: { id: string; name: string } | null;
  account?: { id: string; name: string } | null;
  deal?: { id: string; name: string } | null;
  lead?: { id: string; name: string } | null;
  createdAt: number;
  updatedAt: number;
}

interface TaskStats {
  total: number;
  overdue: number;
  dueToday: number;
  upcoming: number;
  highPriority: number;
  completed: number;
  badgeCount: number;
}

interface TaskUser {
  id: string;
  name: string;
  avatarUrl?: string;
}

interface TasksClientProps {
  tasks: Task[];
  myTasks: Task[];
  stats: TaskStats;
  users: TaskUser[];
}

type ViewMode = 'my' | 'all';
type StatusFilter = '' | 'TODO' | 'IN_PROGRESS' | 'COMPLETED';
type PriorityFilter = '' | 'HIGH' | 'MEDIUM' | 'LOW';
type GroupBy = 'none' | 'dueDate' | 'priority' | 'related';

export function TasksClient({ tasks, myTasks, stats, users }: TasksClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { createTask, isLoading: isCreating } = useCreateTask();
  const { updateTask } = useUpdateTask();
  const { completeTask } = useCompleteTask();
  const { deleteTask } = useDeleteTask();
  const { snoozeTask } = useSnoozeTask();

  const [viewMode, setViewMode] = useState<ViewMode>('my');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [groupBy, setGroupBy] = useState<GroupBy>('none');
  const [showFilters, setShowFilters] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [snoozeTaskId, setSnoozeTaskId] = useState<string | null>(null);

  useEffect(() => {
    if (searchParams.get('create') === 'true') {
      setIsCreateModalOpen(true);
      const params = new URLSearchParams(searchParams.toString());
      params.delete('create');
      const qs = params.toString();
      router.replace(qs ? `/tasks?${qs}` : '/tasks');
    }
  }, [searchParams, router]);

  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    dueDate: '',
    priority: 'MEDIUM' as 'HIGH' | 'MEDIUM' | 'LOW',
    assigneeId: '',
  });

  const baseTasks = viewMode === 'my' ? myTasks : tasks;

  const filteredTasks = useMemo(() => {
    let result = [...baseTasks];

    if (statusFilter) {
      result = result.filter((t) => t.status === statusFilter);
    }

    if (priorityFilter) {
      result = result.filter((t) => t.priority === priorityFilter);
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (t) =>
          t.title.toLowerCase().includes(query) ||
          t.description?.toLowerCase().includes(query)
      );
    }

    return result;
  }, [baseTasks, statusFilter, priorityFilter, searchQuery]);

  const groupedTasks = useMemo(() => {
    if (groupBy === 'none') {
      return { 'All Tasks': filteredTasks };
    }

    const groups: Record<string, Task[]> = {};
    const now = Date.now();
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    filteredTasks.forEach((task) => {
      let groupKey: string;

      if (groupBy === 'dueDate') {
        if (!task.dueDate) {
          groupKey = 'No Due Date';
        } else if (task.dueDate < now) {
          groupKey = 'Overdue';
        } else if (task.dueDate <= endOfToday.getTime()) {
          groupKey = 'Due Today';
        } else {
          const date = new Date(task.dueDate);
          const tomorrow = new Date();
          tomorrow.setDate(tomorrow.getDate() + 1);
          tomorrow.setHours(23, 59, 59, 999);
          if (task.dueDate <= tomorrow.getTime()) {
            groupKey = 'Tomorrow';
          } else {
            groupKey = 'Upcoming';
          }
        }
      } else if (groupBy === 'priority') {
        groupKey = task.priority;
      } else {
        if (task.lead) {
          groupKey = `Lead: ${task.lead.name}`;
        } else if (task.deal) {
          groupKey = `Deal: ${task.deal.name}`;
        } else if (task.contact) {
          groupKey = `Contact: ${task.contact.name}`;
        } else {
          groupKey = 'No Related Record';
        }
      }

      if (!groups[groupKey]) {
        groups[groupKey] = [];
      }
      groups[groupKey].push(task);
    });

    return groups;
  }, [filteredTasks, groupBy]);

  const handleComplete = async (taskId: string) => {
    try {
      await completeTask(taskId as Id<'tasks'>);
    } catch (error) {
      console.error('Failed to complete task:', error);
    }
  };

  const handleDelete = async (taskId: string) => {
    if (!confirm('Are you sure you want to delete this task?')) return;
    try {
      await deleteTask(taskId as Id<'tasks'>);
    } catch (error) {
      console.error('Failed to delete task:', error);
    }
  };

  const handleSnooze = async (taskId: string, hours: number) => {
    try {
      const until = Date.now() + hours * 60 * 60 * 1000;
      await snoozeTask(taskId as Id<'tasks'>, until);
      setSnoozeTaskId(null);
    } catch (error) {
      console.error('Failed to snooze task:', error);
    }
  };

  const handleCreateTask = async () => {
    if (!newTask.title.trim()) return;
    try {
      await createTask({
        title: newTask.title,
        description: newTask.description || undefined,
        dueDate: newTask.dueDate ? new Date(newTask.dueDate).getTime() : undefined,
        priority: newTask.priority,
        assigneeId: newTask.assigneeId ? (newTask.assigneeId as Id<'users'>) : undefined,
      });
      setIsCreateModalOpen(false);
      setNewTask({
        title: '',
        description: '',
        dueDate: '',
        priority: 'MEDIUM',
        assigneeId: '',
      });
    } catch (error) {
      console.error('Failed to create task:', error);
    }
  };

  const handleUpdateTask = async () => {
    if (!editingTask) return;
    try {
      await updateTask(editingTask._id as Id<'tasks'>, {
        title: editingTask.title,
        description: editingTask.description || undefined,
        priority: editingTask.priority,
        dueDate: editingTask.dueDate,
      });
      setEditingTask(null);
    } catch (error) {
      console.error('Failed to update task:', error);
    }
  };

  const getRelatedLink = (task: Task) => {
    if (task.lead) return { type: 'Lead', name: task.lead.name, href: `/leads?lead=${task.lead.id}` };
    if (task.deal) return { type: 'Deal', name: task.deal.name, href: `/pipeline?deal=${task.deal.id}` };
    if (task.contact) return { type: 'Contact', name: task.contact.name, href: `/contacts?contact=${task.contact.id}` };
    return null;
  };

  const formatDueDate = (timestamp?: number) => {
    if (!timestamp) return null;
    const date = new Date(timestamp);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const isTomorrow = date.toDateString() === tomorrow.toDateString();

    if (isToday) return 'Today';
    if (isTomorrow) return 'Tomorrow';
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getDueDateStyle = (timestamp?: number) => {
    if (!timestamp) return '';
    const now = Date.now();
    if (timestamp < now) return 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30';
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);
    if (timestamp <= endOfToday.getTime()) return 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30';
    return 'text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800';
  };

  const getPriorityStyle = (priority: string) => {
    switch (priority) {
      case 'HIGH':
        return 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900';
      case 'MEDIUM':
        return 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900';
      default:
        return 'text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700';
    }
  };

  const hasActiveFilters = statusFilter || priorityFilter || searchQuery;

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Header */}
      <div className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="pl-14 pr-6 py-4 lg:px-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl lg:text-2xl font-bold text-zinc-900 dark:text-zinc-100">Tasks</h1>
              <p className="hidden sm:block text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">Manage and track your tasks</p>
            </div>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="flex items-center gap-2 px-3 py-2 lg:px-4 lg:py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">New Task</span>
            </button>
          </div>
        </div>
      </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 px-4 lg:px-6 pt-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
              <ListTodo className="w-3.5 h-3.5" />
              Active Tasks
            </div>
            <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">{stats.total}</div>
          </div>
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
              <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
              Overdue
            </div>
            <div className="text-2xl font-bold text-red-500">{stats.overdue}</div>
          </div>
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
              <Clock className="w-3.5 h-3.5 text-amber-500" />
              Due Today
            </div>
            <div className="text-2xl font-bold text-amber-500">{stats.dueToday}</div>
          </div>
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
              <Target className="w-3.5 h-3.5 text-orange-500" />
              High Priority
            </div>
            <div className="text-2xl font-bold text-orange-500">{stats.highPriority}</div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 px-4 lg:px-6 py-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
            <input
              type="text"
              placeholder="Search tasks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-50 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center bg-zinc-100 dark:bg-zinc-800 rounded-lg p-1">
              <button
                onClick={() => setViewMode('my')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  viewMode === 'my'
                    ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50'
                }`}
              >
                My Tasks
              </button>
              <button
                onClick={() => setViewMode('all')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  viewMode === 'all'
                    ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50'
                }`}
              >
                All Tasks
              </button>
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="px-3 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
              <option value="">All Status</option>
              <option value="TODO">To Do</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as PriorityFilter)}
              className="px-3 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
              <option value="">All Priority</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>

            <select
              value={groupBy}
              onChange={(e) => setGroupBy(e.target.value as GroupBy)}
              className="hidden sm:block px-3 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
              <option value="none">No Grouping</option>
              <option value="dueDate">Group by Due Date</option>
              <option value="priority">Group by Priority</option>
              <option value="related">Group by Related</option>
            </select>

            {hasActiveFilters && (
              <button
                onClick={() => {
                  setStatusFilter('');
                  setPriorityFilter('');
                  setSearchQuery('');
                }}
                className="text-sm font-medium text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-300 transition-colors"
              >
                Clear all
              </button>
            )}
          </div>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="mx-4 lg:mx-6 mb-4 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-12 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
              <ListTodo className="w-8 h-8 text-zinc-400" />
            </div>
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
              {hasActiveFilters ? 'No tasks match your filters' : 'No tasks yet'}
            </h3>
            <p className="text-zinc-500 dark:text-zinc-400 mb-4">
              {hasActiveFilters
                ? 'Try adjusting your filters to see more tasks.'
                : 'Create your first task to get started.'}
            </p>
            {!hasActiveFilters && (
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium transition-colors"
              >
                <Plus className="w-5 h-5" />
                Create Task
              </button>
            )}
          </div>
        ) : (
          <div className="px-4 lg:px-6 pb-4 space-y-6">
            {Object.entries(groupedTasks).map(([groupName, groupTasks]) => (
              <div key={groupName}>
                {groupBy !== 'none' && (
                  <h2 className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-3">
                    {groupName} ({groupTasks.length})
                  </h2>
                )}
                <div className="space-y-2">
                  {groupTasks.map((task) => {
                    const related = getRelatedLink(task);
                    const isDropdownOpen = activeDropdown === task._id;
                    const isSnoozeOpen = snoozeTaskId === task._id;

                    return (
                      <div
                        key={task._id}
                        className={`bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 transition-all hover:border-zinc-300 dark:hover:border-zinc-700 ${
                          task.status === 'COMPLETED' ? 'opacity-60' : ''
                        }`}
                      >
                        <div className="flex items-start gap-4">
                          <button
                            onClick={() => handleComplete(task._id)}
                            disabled={task.status === 'COMPLETED'}
                            className={`flex-shrink-0 mt-0.5 transition-colors ${
                              task.status === 'COMPLETED'
                                ? 'text-green-500'
                                : 'text-zinc-300 dark:text-zinc-600 hover:text-green-500'
                            }`}
                          >
                            {task.status === 'COMPLETED' ? (
                              <CheckCircle2 className="w-6 h-6" />
                            ) : (
                              <Circle className="w-6 h-6" />
                            )}
                          </button>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-4">
                              <div
                                className={`font-medium text-zinc-900 dark:text-zinc-100 ${
                                  task.status === 'COMPLETED' ? 'line-through' : ''
                                }`}
                              >
                                {task.title}
                              </div>
                              <div className="flex items-center gap-2 flex-shrink-0">
                                {task.dueDate && (
                                  <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${getDueDateStyle(
                                      task.dueDate
                                    )}`}
                                  >
                                    <Calendar className="w-3 h-3" />
                                    {formatDueDate(task.dueDate)}
                                  </span>
                                )}
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${getPriorityStyle(
                                    task.priority
                                  )}`}
                                >
                                  {task.priority}
                                </span>
                              </div>
                            </div>

                            {task.description && (
                              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1 line-clamp-2">
                                {task.description}
                              </p>
                            )}

                            <div className="flex items-center gap-4 mt-2">
                              {related && (
                                <button
                                  onClick={() => router.push(related.href)}
                                  className="inline-flex items-center gap-1 text-xs text-orange-600 dark:text-orange-400 hover:underline"
                                >
                                  <Link2 className="w-3 h-3" />
                                  {related.type}: {related.name}
                                </button>
                              )}
                              {task.assignee && (
                                <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                                  {task.assignee.avatarUrl ? (
                                    <img
                                      src={task.assignee.avatarUrl}
                                      alt={task.assignee.name}
                                      className="w-4 h-4 rounded-full"
                                    />
                                  ) : (
                                    <User className="w-3 h-3" />
                                  )}
                                  {task.assignee.name}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="relative flex-shrink-0">
                            <button
                              onClick={() => setActiveDropdown(isDropdownOpen ? null : task._id)}
                              className="p-2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                            >
                              <MoreHorizontal className="w-5 h-5" />
                            </button>

                            {isDropdownOpen && (
                              <div className="absolute right-0 top-full mt-1 w-48 bg-white dark:bg-zinc-900 rounded-lg shadow-lg border border-zinc-200 dark:border-zinc-700 py-1 z-10">
                                <button
                                  onClick={() => {
                                    setEditingTask(task);
                                    setActiveDropdown(null);
                                  }}
                                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                                >
                                  <Pencil className="w-4 h-4" />
                                  Edit
                                </button>
                                <button
                                  onClick={() => {
                                    setSnoozeTaskId(task._id);
                                    setActiveDropdown(null);
                                  }}
                                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                                >
                                  <AlarmClock className="w-4 h-4" />
                                  Snooze
                                </button>
                                <button
                                  onClick={() => {
                                    handleDelete(task._id);
                                    setActiveDropdown(null);
                                  }}
                                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                                >
                                  <Trash2 className="w-4 h-4" />
                                  Delete
                                </button>
                              </div>
                            )}

                            {isSnoozeOpen && (
                              <div className="absolute right-0 top-full mt-1 w-48 bg-white dark:bg-zinc-900 rounded-lg shadow-lg border border-zinc-200 dark:border-zinc-700 py-1 z-10">
                                <div className="px-4 py-2 text-xs font-semibold text-zinc-500 uppercase">
                                  Snooze for
                                </div>
                                {[
                                  { label: '1 hour', hours: 1 },
                                  { label: '4 hours', hours: 4 },
                                  { label: '1 day', hours: 24 },
                                  { label: '1 week', hours: 168 },
                                ].map((option) => (
                                  <button
                                    key={option.hours}
                                    onClick={() => handleSnooze(task._id, option.hours)}
                                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                                  >
                                    {option.label}
                                  </button>
                                ))}
                                <button
                                  onClick={() => setSnoozeTaskId(null)}
                                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                                >
                                  Cancel
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}


      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-zinc-200 dark:border-zinc-800">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Create Task</h2>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  placeholder="Enter task title"
                  className="w-full px-4 py-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Description
                </label>
                <textarea
                  value={newTask.description}
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                  placeholder="Add details..."
                  rows={3}
                  className="w-full px-4 py-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Due Date
                  </label>
                  <input
                    type="datetime-local"
                    value={newTask.dueDate}
                    onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })}
                    className="w-full px-4 py-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Priority
                  </label>
                  <select
                    value={newTask.priority}
                    onChange={(e) =>
                      setNewTask({ ...newTask, priority: e.target.value as 'HIGH' | 'MEDIUM' | 'LOW' })
                    }
                    className="w-full px-4 py-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="HIGH">High</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LOW">Low</option>
                  </select>
                </div>
              </div>
              {users.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Assignee
                  </label>
                  <select
                    value={newTask.assigneeId}
                    onChange={(e) => setNewTask({ ...newTask, assigneeId: e.target.value })}
                    className="w-full px-4 py-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="">Assign to me</option>
                    {users.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3 p-4 border-t border-zinc-200 dark:border-zinc-800">
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="px-4 py-2 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateTask}
                disabled={!newTask.title.trim() || isCreating}
                className="px-4 py-2 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 dark:disabled:bg-orange-800 text-white rounded-lg font-medium transition-colors"
              >
                {isCreating ? 'Creating...' : 'Create Task'}
              </button>
            </div>
          </div>
        </div>
      )}

      {editingTask && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-zinc-200 dark:border-zinc-800">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Edit Task</h2>
              <button
                onClick={() => setEditingTask(null)}
                className="p-2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={editingTask.title}
                  onChange={(e) => setEditingTask({ ...editingTask, title: e.target.value })}
                  className="w-full px-4 py-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Description
                </label>
                <textarea
                  value={editingTask.description || ''}
                  onChange={(e) => setEditingTask({ ...editingTask, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Due Date
                  </label>
                  <input
                    type="datetime-local"
                    value={
                      editingTask.dueDate
                        ? new Date(editingTask.dueDate).toISOString().slice(0, 16)
                        : ''
                    }
                    onChange={(e) =>
                      setEditingTask({
                        ...editingTask,
                        dueDate: e.target.value ? new Date(e.target.value).getTime() : undefined,
                      })
                    }
                    className="w-full px-4 py-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Priority
                  </label>
                  <select
                    value={editingTask.priority}
                    onChange={(e) =>
                      setEditingTask({
                        ...editingTask,
                        priority: e.target.value as 'HIGH' | 'MEDIUM' | 'LOW',
                      })
                    }
                    className="w-full px-4 py-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="HIGH">High</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LOW">Low</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Status
                </label>
                <select
                  value={editingTask.status}
                  onChange={(e) =>
                    setEditingTask({
                      ...editingTask,
                      status: e.target.value as 'TODO' | 'IN_PROGRESS' | 'COMPLETED',
                    })
                  }
                  className="w-full px-4 py-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  <option value="TODO">To Do</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="COMPLETED">Completed</option>
                </select>
              </div>
            </div>
            <div className="flex justify-between p-4 border-t border-zinc-200 dark:border-zinc-800">
              <button
                onClick={() => {
                  handleDelete(editingTask._id);
                  setEditingTask(null);
                }}
                className="px-4 py-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors"
              >
                Delete
              </button>
              <div className="flex gap-3">
                <button
                  onClick={() => setEditingTask(null)}
                  className="px-4 py-2 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateTask}
                  disabled={!editingTask.title.trim()}
                  className="px-4 py-2 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 dark:disabled:bg-orange-800 text-white rounded-lg font-medium transition-colors"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {(activeDropdown || snoozeTaskId) && (
        <div
          className="fixed inset-0 z-[5]"
          onClick={() => {
            setActiveDropdown(null);
            setSnoozeTaskId(null);
          }}
        />
      )}
    </div>
  );
}
