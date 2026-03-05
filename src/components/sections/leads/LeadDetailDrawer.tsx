'use client';

import { useState, useEffect, memo } from 'react';
import type { 
  Lead, 
  LeadStage, 
  LeadActivity, 
  LeadTask, 
  LeadActivityType,
  CallOutcome,
  LostReason,
  ConversionToContactOptions,
  ConversionToDealOptions 
} from './types';
import {
  X,
  Maximize2,
  Minimize2,
  ChevronLeft,
  ChevronRight,
  Mail,
  Phone,
  Building,
  Globe,
  User,
  Tag,
  Flame,
  Thermometer,
  Snowflake,
  FileText,
  Calendar,
  Plus,
  Check,
  Trash2,
  Clock,
  AlertTriangle,
  Send,
  ExternalLink,
  Star,
  ArrowRightCircle,
  Ban,
  BellOff,
} from 'lucide-react';

interface LeadDetailDrawerProps {
  lead: Lead;
  stages: LeadStage[];
  activities: LeadActivity[];
  tasks: LeadTask[];
  users: { id: string; name: string; avatarUrl?: string }[];
  isOpen: boolean;
  isExpanded: boolean;
  onClose: () => void;
  onToggleExpand: () => void;
  onNavigatePrev?: () => void;
  onNavigateNext?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
  onUpdateLead: (updates: Partial<Lead>) => Promise<void>;
  onMoveLead: (stageId: string) => Promise<void>;
  onUpdateScore: (score: number) => Promise<void>;
  onLogActivity: (data: {
    type: LeadActivityType;
    subject: string;
    description?: string;
    callOutcome?: CallOutcome;
    duration?: number;
  }) => Promise<void>;
  onCreateTask: (data: {
    title: string;
    description?: string;
    dueDate: string;
    priority: 'HIGH' | 'MEDIUM' | 'LOW';
  }) => Promise<void>;
  onCompleteTask: (taskId: string) => Promise<void>;
  onConvertToContact: (options: ConversionToContactOptions) => Promise<void>;
  onConvertToDeal: (options: ConversionToDealOptions) => Promise<void>;
  onMarkAsLost: (reason: LostReason, otherReason?: string) => Promise<void>;
  onSnoozeLead: (until: string, reason?: string) => Promise<void>;
  onDeleteLead: () => Promise<void>;
}

const LOST_REASON_LABELS: Record<LostReason, string> = {
  NOT_SUITABLE: 'Not Suitable',
  BAD_TIMING: 'Bad Timing',
  COMPETITOR: 'Went with Competitor',
  BUDGET: 'Budget Issues',
  NO_RESPONSE: 'No Response',
  NOT_INTERESTED: 'Not Interested',
  DUPLICATE: 'Duplicate Lead',
  INVALID_CONTACT: 'Invalid Contact',
  OTHER: 'Other',
};

const CALL_OUTCOME_LABELS: Record<CallOutcome, string> = {
  CONNECTED: 'Connected',
  VOICEMAIL: 'Left Voicemail',
  NO_ANSWER: 'No Answer',
  BUSY: 'Busy',
  WRONG_NUMBER: 'Wrong Number',
  CALLBACK_REQUESTED: 'Callback Requested',
};

interface QuickLogBarProps {
  onLogActivity: (data: {
    type: LeadActivityType;
    subject: string;
    description?: string;
    callOutcome?: CallOutcome;
    duration?: number;
  }) => Promise<void>;
}

const QuickLogBar = memo(function QuickLogBar({ onLogActivity }: QuickLogBarProps) {
  const [isLogging, setIsLogging] = useState<LeadActivityType | null>(null);
  const [logDescription, setLogDescription] = useState('');
  const [logCallOutcome, setLogCallOutcome] = useState<CallOutcome>('CONNECTED');
  const [saving, setSaving] = useState(false);

  const handleLogActivity = async (type: LeadActivityType) => {
    if (!logDescription.trim() && type !== 'CALL') return;
    
    setSaving(true);
    try {
      await onLogActivity({
        type,
        subject: type === 'CALL' ? `Call - ${CALL_OUTCOME_LABELS[logCallOutcome]}` : `${type.charAt(0) + type.slice(1).toLowerCase()}`,
        description: logDescription,
        callOutcome: type === 'CALL' ? logCallOutcome : undefined,
      });
      setLogDescription('');
      setIsLogging(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
      <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">Log Activity</h3>
      
      {isLogging ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">
            {isLogging === 'CALL' && <><Phone className="w-4 h-4" /> Log Call</>}
            {isLogging === 'EMAIL' && <><Mail className="w-4 h-4" /> Log Email</>}
            {isLogging === 'NOTE' && <><FileText className="w-4 h-4" /> Add Note</>}
            {isLogging === 'MEETING' && <><Calendar className="w-4 h-4" /> Log Meeting</>}
          </div>
          
          {isLogging === 'CALL' && (
            <select
              value={logCallOutcome}
              onChange={(e) => setLogCallOutcome(e.target.value as CallOutcome)}
              className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg"
            >
              {Object.entries(CALL_OUTCOME_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          )}
          
          <textarea
            value={logDescription}
            onChange={(e) => setLogDescription(e.target.value)}
            placeholder={isLogging === 'NOTE' ? 'Write your note...' : 'Add details...'}
            rows={3}
            className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg resize-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
          />
          
          <div className="flex gap-2">
            <button
              onClick={() => handleLogActivity(isLogging)}
              disabled={saving || (!logDescription.trim() && isLogging !== 'CALL')}
              className="flex-1 px-4 py-2 text-sm font-medium bg-orange-500 text-white rounded-lg hover:bg-orange-600 disabled:bg-orange-300 disabled:cursor-not-allowed transition-colors"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
            <button
              onClick={() => { setIsLogging(null); setLogDescription(''); }}
              className="px-4 py-2 text-sm font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-2">
          <button
            onClick={() => setIsLogging('CALL')}
            className="flex flex-col items-center gap-1.5 p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800 hover:bg-orange-50 dark:hover:bg-orange-950/30 transition-colors group"
          >
            <Phone className="w-5 h-5 text-zinc-500 group-hover:text-orange-500" />
            <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400 group-hover:text-orange-600 dark:group-hover:text-orange-400">Call</span>
          </button>
          <button
            onClick={() => setIsLogging('EMAIL')}
            className="flex flex-col items-center gap-1.5 p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800 hover:bg-orange-50 dark:hover:bg-orange-950/30 transition-colors group"
          >
            <Mail className="w-5 h-5 text-zinc-500 group-hover:text-orange-500" />
            <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400 group-hover:text-orange-600 dark:group-hover:text-orange-400">Email</span>
          </button>
          <button
            onClick={() => setIsLogging('NOTE')}
            className="flex flex-col items-center gap-1.5 p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800 hover:bg-orange-50 dark:hover:bg-orange-950/30 transition-colors group"
          >
            <FileText className="w-5 h-5 text-zinc-500 group-hover:text-orange-500" />
            <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400 group-hover:text-orange-600 dark:group-hover:text-orange-400">Note</span>
          </button>
          <button
            onClick={() => setIsLogging('MEETING')}
            className="flex flex-col items-center gap-1.5 p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800 hover:bg-orange-50 dark:hover:bg-orange-950/30 transition-colors group"
          >
            <Calendar className="w-5 h-5 text-zinc-500 group-hover:text-orange-500" />
            <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400 group-hover:text-orange-600 dark:group-hover:text-orange-400">Meeting</span>
          </button>
        </div>
      )}
    </div>
  );
});

interface TasksSectionProps {
  tasks: LeadTask[];
  onCreateTask: (data: {
    title: string;
    description?: string;
    dueDate: string;
    priority: 'HIGH' | 'MEDIUM' | 'LOW';
  }) => Promise<void>;
  onCompleteTask: (taskId: string) => Promise<void>;
}

const TasksSection = memo(function TasksSection({ tasks, onCreateTask, onCompleteTask }: TasksSectionProps) {
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDueDate, setNewTaskDueDate] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<'HIGH' | 'MEDIUM' | 'LOW'>('MEDIUM');
  const [saving, setSaving] = useState(false);

  const handleCreateTask = async () => {
    if (!newTaskTitle.trim() || !newTaskDueDate) return;
    setSaving(true);
    try {
      await onCreateTask({
        title: newTaskTitle,
        dueDate: newTaskDueDate,
        priority: newTaskPriority,
      });
      setNewTaskTitle('');
      setNewTaskDueDate('');
      setNewTaskPriority('MEDIUM');
      setShowTaskForm(false);
    } finally {
      setSaving(false);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'HIGH': return 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300';
      case 'MEDIUM': return 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300';
      case 'LOW': return 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300';
      default: return 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300';
    }
  };

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Tasks</h3>
        <button
          onClick={() => setShowTaskForm(true)}
          className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
        >
          <Plus className="w-4 h-4 text-zinc-500" />
        </button>
      </div>

      {showTaskForm && (
        <div className="mb-4 p-3 bg-zinc-50 dark:bg-zinc-800 rounded-lg space-y-3">
          <input
            type="text"
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            placeholder="Task title"
            className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              value={newTaskDueDate}
              onChange={(e) => setNewTaskDueDate(e.target.value)}
              className="px-3 py-2 text-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
            />
            <select
              value={newTaskPriority}
              onChange={(e) => setNewTaskPriority(e.target.value as 'HIGH' | 'MEDIUM' | 'LOW')}
              className="px-3 py-2 text-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
            >
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleCreateTask}
              disabled={saving || !newTaskTitle.trim() || !newTaskDueDate}
              className="flex-1 px-3 py-2 text-sm font-medium bg-orange-500 text-white rounded-lg hover:bg-orange-600 disabled:bg-orange-300"
            >
              {saving ? 'Creating...' : 'Create Task'}
            </button>
            <button
              onClick={() => setShowTaskForm(false)}
              className="px-3 py-2 text-sm font-medium bg-zinc-100 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300 rounded-lg"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {tasks.length === 0 && !showTaskForm ? (
        <p className="text-sm text-zinc-500 text-center py-4">No tasks yet</p>
      ) : (
        <div className="space-y-2">
          {tasks.map((task) => (
            <div
              key={task.id}
              className={`flex items-start gap-3 p-3 rounded-lg ${
                task.status === 'COMPLETED' ? 'bg-zinc-50 dark:bg-zinc-800/50 opacity-60' : 'bg-zinc-50 dark:bg-zinc-800'
              }`}
            >
              <button
                onClick={() => onCompleteTask(task.id)}
                disabled={task.status === 'COMPLETED'}
                className={`mt-0.5 w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                  task.status === 'COMPLETED'
                    ? 'bg-green-500 border-green-500'
                    : 'border-zinc-300 dark:border-zinc-600 hover:border-orange-500'
                }`}
              >
                {task.status === 'COMPLETED' && <Check className="w-3 h-3 text-white" />}
              </button>
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium ${
                  task.status === 'COMPLETED' ? 'text-zinc-500 line-through' : 'text-zinc-900 dark:text-zinc-100'
                }`}>
                  {task.title}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`px-1.5 py-0.5 text-xs font-medium rounded ${getPriorityColor(task.priority)}`}>
                    {task.priority}
                  </span>
                  <span className="text-xs text-zinc-500 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(task.dueDate).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
});

export function LeadDetailDrawer({
  lead,
  stages,
  activities,
  tasks,
  users,
  isOpen,
  isExpanded,
  onClose,
  onToggleExpand,
  onNavigatePrev,
  onNavigateNext,
  hasPrev = false,
  hasNext = false,
  onUpdateLead,
  onMoveLead,
  onUpdateScore,
  onLogActivity,
  onCreateTask,
  onCompleteTask,
  onConvertToContact,
  onConvertToDeal,
  onMarkAsLost,
  onSnoozeLead,
  onDeleteLead,
}: LeadDetailDrawerProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'activity' | 'tasks'>('overview');
  const [showLostModal, setShowLostModal] = useState(false);
  const [lostReason, setLostReason] = useState<LostReason>('NOT_INTERESTED');
  const [lostReasonOther, setLostReasonOther] = useState('');
  const [showSnoozeModal, setShowSnoozeModal] = useState(false);
  const [snoozeDate, setSnoozeDate] = useState('');
  const [snoozeReason, setSnoozeReason] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setActiveTab('overview');
      setShowLostModal(false);
      setShowSnoozeModal(false);
      setShowDeleteConfirm(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const leadName = [lead.firstName, lead.lastName].filter(Boolean).join(' ') || 'Unknown Lead';
  const currentStage = stages.find(s => s.id === lead.stageId);

  const getTemperatureIcon = (temp: Lead['temperature']) => {
    switch (temp) {
      case 'HOT': return <Flame className="w-4 h-4 text-red-500" />;
      case 'WARM': return <Thermometer className="w-4 h-4 text-amber-500" />;
      case 'COLD': return <Snowflake className="w-4 h-4 text-blue-500" />;
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 70) return 'bg-green-500';
    if (score >= 40) return 'bg-amber-500';
    return 'bg-red-500';
  };

  const handleMarkAsLost = async () => {
    setSaving(true);
    try {
      await onMarkAsLost(lostReason, lostReason === 'OTHER' ? lostReasonOther : undefined);
      setShowLostModal(false);
    } finally {
      setSaving(false);
    }
  };

  const handleSnooze = async () => {
    if (!snoozeDate) return;
    setSaving(true);
    try {
      await onSnoozeLead(snoozeDate, snoozeReason);
      setShowSnoozeModal(false);
    } finally {
      setSaving(false);
    }
  };

  const ContactInfoSection = () => (
    <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
      <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-4">Contact Information</h3>
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <Mail className="w-4 h-4 text-zinc-400" />
          {lead.email ? (
            <a href={`mailto:${lead.email}`} className="text-sm text-orange-600 hover:text-orange-700 dark:text-orange-400">
              {lead.email}
            </a>
          ) : (
            <span className="text-sm text-zinc-400">No email</span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <Phone className="w-4 h-4 text-zinc-400" />
          {lead.phone ? (
            <a href={`tel:${lead.phone}`} className="text-sm text-orange-600 hover:text-orange-700 dark:text-orange-400">
              {lead.phone}
            </a>
          ) : (
            <span className="text-sm text-zinc-400">No phone</span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <Building className="w-4 h-4 text-zinc-400" />
          <span className="text-sm text-zinc-700 dark:text-zinc-300">{lead.company || 'No company'}</span>
        </div>
        <div className="flex items-center gap-3">
          <User className="w-4 h-4 text-zinc-400" />
          <span className="text-sm text-zinc-700 dark:text-zinc-300">{lead.jobTitle || 'No title'}</span>
        </div>
        {lead.website && (
          <div className="flex items-center gap-3">
            <Globe className="w-4 h-4 text-zinc-400" />
            <a 
              href={lead.website.startsWith('http') ? lead.website : `https://${lead.website}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-orange-600 hover:text-orange-700 dark:text-orange-400 flex items-center gap-1"
            >
              {lead.website}
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}
      </div>

      <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800">
        <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2 block">Owner</label>
        <select
          value={lead.ownerId || ''}
          onChange={(e) => onUpdateLead({ ownerId: e.target.value || null })}
          className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
        >
          <option value="">Unassigned</option>
          {users.map(user => (
            <option key={user.id} value={user.id}>{user.name}</option>
          ))}
        </select>
      </div>

      {lead.tags && lead.tags.length > 0 && (
        <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800">
          <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2 block">Tags</label>
          <div className="flex flex-wrap gap-1.5">
            {lead.tags.map(tag => (
              <span
                key={tag.id}
                className="px-2 py-0.5 text-xs font-medium rounded-full"
                style={{ backgroundColor: `${tag.color}20`, color: tag.color }}
              >
                {tag.name}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const ScoringSection = () => (
    <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
      <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-4">Lead Scoring</h3>
      
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Score</label>
          <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{lead.score}/100</span>
        </div>
        <div className="relative">
          <div className="h-2 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
            <div 
              className={`h-full ${getScoreColor(lead.score)} transition-all`}
              style={{ width: `${lead.score}%` }}
            />
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={lead.score}
            onChange={(e) => onUpdateScore(parseInt(e.target.value))}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2 block">Temperature</label>
          <div className="flex gap-1">
            {(['HOT', 'WARM', 'COLD'] as const).map(temp => (
              <button
                key={temp}
                onClick={() => onUpdateLead({ temperature: temp })}
                className={`flex-1 py-2 text-xs font-medium rounded-lg transition-colors ${
                  lead.temperature === temp
                    ? temp === 'HOT' ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                    : temp === 'WARM' ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                    : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                    : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                }`}
              >
                {temp}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2 block">Priority</label>
          <div className="flex gap-1">
            {(['HIGH', 'MEDIUM', 'LOW'] as const).map(p => (
              <button
                key={p}
                onClick={() => onUpdateLead({ priority: p })}
                className={`flex-1 py-2 text-xs font-medium rounded-lg transition-colors ${
                  lead.priority === p
                    ? p === 'HIGH' ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                    : p === 'MEDIUM' ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                    : 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300'
                    : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Status</span>
          <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
            lead.status === 'ACTIVE' ? 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
            : lead.status === 'CONVERTED' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
            : 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
          }`}>
            {lead.status}
          </span>
        </div>
      </div>
    </div>
  );

  const StageSelector = () => (
    <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
      <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-4">Pipeline Stage</h3>
      <div className="space-y-2">
        {stages.map(stage => (
          <button
            key={stage.id}
            onClick={() => onMoveLead(stage.id)}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition-colors ${
              stage.id === lead.stageId
                ? 'bg-orange-50 dark:bg-orange-950/30 border-2 border-orange-500'
                : 'bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:border-orange-300 dark:hover:border-orange-700'
            }`}
          >
            <div className="flex items-center gap-2">
              <div 
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: stage.color || '#6b7280' }}
              />
              <span className={`text-sm font-medium ${
                stage.id === lead.stageId ? 'text-orange-700 dark:text-orange-300' : 'text-zinc-700 dark:text-zinc-300'
              }`}>
                {stage.name}
              </span>
            </div>
            {stage.isConvertible && (
              <Star className="w-4 h-4 text-amber-500" />
            )}
          </button>
        ))}
      </div>
    </div>
  );

  const ActionsSection = () => (
    <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-3">
      <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-4">Actions</h3>
      
      {lead.status !== 'CONVERTED' && lead.status !== 'LOST' && (
        <>
          <button
            onClick={() => onConvertToContact({ createNewAccount: false })}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-colors"
          >
            <User className="w-4 h-4" />
            Convert to Contact
          </button>

          {currentStage?.isConvertible && (
            <button
              onClick={() => onConvertToDeal({ 
                createNewAccount: true, 
                accountName: lead.company || leadName,
                dealName: `Deal - ${leadName}` 
              })}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
            >
              <ArrowRightCircle className="w-4 h-4" />
              Convert to Deal
            </button>
          )}

          <button
            onClick={() => setShowLostModal(true)}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
          >
            <Ban className="w-4 h-4" />
            Mark as Lost
          </button>

          <button
            onClick={() => setShowSnoozeModal(true)}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
          >
            <BellOff className="w-4 h-4" />
            Snooze Lead
          </button>
        </>
      )}

      {lead.snoozeUntil && (
        <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-lg">
          <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300">
            <BellOff className="w-4 h-4" />
            <span className="text-sm font-medium">Snoozed until {new Date(lead.snoozeUntil).toLocaleDateString()}</span>
          </div>
          {lead.snoozeReason && (
            <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">{lead.snoozeReason}</p>
          )}
        </div>
      )}

      {lead.status === 'LOST' && lead.lostReason && (
        <div className="p-3 bg-red-50 dark:bg-red-950/30 rounded-lg">
          <div className="flex items-center gap-2 text-red-700 dark:text-red-300">
            <Ban className="w-4 h-4" />
            <span className="text-sm font-medium">Lost: {LOST_REASON_LABELS[lead.lostReason]}</span>
          </div>
          {lead.lostReasonOther && (
            <p className="text-xs text-red-600 dark:text-red-400 mt-1">{lead.lostReasonOther}</p>
          )}
        </div>
      )}

      <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800">
        <button
          onClick={() => setShowDeleteConfirm(true)}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors"
        >
          <Trash2 className="w-4 h-4" />
          Delete Lead
        </button>
      </div>
    </div>
  );

  const ActivityTimeline = () => (
    <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
      <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-4">Activity Timeline</h3>
      {activities.length === 0 ? (
        <p className="text-sm text-zinc-500 text-center py-8">No activities yet</p>
      ) : (
        <div className="space-y-4">
          {activities.map((activity, index) => (
            <div key={activity.id} className="flex gap-3">
              <div className="relative">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  activity.type === 'CALL' ? 'bg-blue-100 dark:bg-blue-950' :
                  activity.type === 'EMAIL' ? 'bg-green-100 dark:bg-green-950' :
                  activity.type === 'MEETING' ? 'bg-purple-100 dark:bg-purple-950' :
                  activity.type === 'NOTE' ? 'bg-amber-100 dark:bg-amber-950' :
                  'bg-zinc-100 dark:bg-zinc-800'
                }`}>
                  {activity.type === 'CALL' && <Phone className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
                  {activity.type === 'EMAIL' && <Mail className="w-4 h-4 text-green-600 dark:text-green-400" />}
                  {activity.type === 'MEETING' && <Calendar className="w-4 h-4 text-purple-600 dark:text-purple-400" />}
                  {activity.type === 'NOTE' && <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400" />}
                  {activity.type === 'STAGE_CHANGE' && <ArrowRightCircle className="w-4 h-4 text-zinc-600 dark:text-zinc-400" />}
                </div>
                {index < activities.length - 1 && (
                  <div className="absolute top-8 left-1/2 -translate-x-1/2 w-px h-full bg-zinc-200 dark:bg-zinc-700" />
                )}
              </div>
              <div className="flex-1 pb-4">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {activity.subject}
                  </span>
                  {activity.callOutcome && (
                    <span className="px-1.5 py-0.5 text-xs font-medium bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 rounded">
                      {CALL_OUTCOME_LABELS[activity.callOutcome]}
                    </span>
                  )}
                </div>
                {activity.description && (
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">{activity.description}</p>
                )}
                <div className="flex items-center gap-2 mt-2 text-xs text-zinc-500">
                  <span>{new Date(activity.occurredAt).toLocaleString()}</span>
                  {activity.user && <span>by {activity.user.name}</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const drawerClass = isExpanded
    ? 'fixed inset-0 z-50'
    : 'fixed inset-y-0 right-0 w-[520px] z-50';

  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-40" onClick={onClose} />
      
      <div className={`${drawerClass} bg-zinc-50 dark:bg-zinc-950 shadow-2xl flex flex-col transition-all duration-300`}>
        <div className="flex items-center justify-between px-6 py-4 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              <button
                onClick={onNavigatePrev}
                disabled={!hasPrev}
                className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-5 h-5 text-zinc-500" />
              </button>
              <button
                onClick={onNavigateNext}
                disabled={!hasNext}
                className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight className="w-5 h-5 text-zinc-500" />
              </button>
            </div>
            
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">{leadName}</h2>
                {getTemperatureIcon(lead.temperature)}
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span
                  className="px-2 py-0.5 text-xs font-medium rounded-full"
                  style={{ backgroundColor: `${currentStage?.color || '#6b7280'}20`, color: currentStage?.color || '#6b7280' }}
                >
                  {currentStage?.name || 'Unknown Stage'}
                </span>
                {lead.company && (
                  <span className="text-sm text-zinc-500">{lead.company}</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onToggleExpand}
              className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              {isExpanded ? (
                <Minimize2 className="w-5 h-5 text-zinc-500" />
              ) : (
                <Maximize2 className="w-5 h-5 text-zinc-500" />
              )}
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <X className="w-5 h-5 text-zinc-500" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-hidden">
          {isExpanded ? (
            <div className="h-full flex">
              <div className="w-[300px] border-r border-zinc-200 dark:border-zinc-800 overflow-y-auto p-4 space-y-4">
                <ContactInfoSection />
                <ScoringSection />
                <StageSelector />
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                <QuickLogBar onLogActivity={onLogActivity} />
                <ActivityTimeline />
              </div>

              <div className="w-[300px] border-l border-zinc-200 dark:border-zinc-800 overflow-y-auto p-4 space-y-4">
                <TasksSection tasks={tasks} onCreateTask={onCreateTask} onCompleteTask={onCompleteTask} />
                <ActionsSection />
              </div>
            </div>
          ) : (
            <>
              <div className="flex border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
                {(['overview', 'activity', 'tasks'] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
                      activeTab === tab
                        ? 'text-orange-600 dark:text-orange-400 border-b-2 border-orange-500'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </button>
                ))}
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {activeTab === 'overview' && (
                  <>
                    <ContactInfoSection />
                    <ScoringSection />
                    <StageSelector />
                    <ActionsSection />
                  </>
                )}
                {activeTab === 'activity' && (
                  <>
                    <QuickLogBar onLogActivity={onLogActivity} />
                    <ActivityTimeline />
                  </>
                )}
                {activeTab === 'tasks' && (
                  <TasksSection tasks={tasks} onCreateTask={onCreateTask} onCompleteTask={onCompleteTask} />
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {showLostModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowLostModal(false)} />
          <div className="relative bg-white dark:bg-zinc-900 rounded-xl shadow-xl w-full max-w-md p-6">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">Mark Lead as Lost</h3>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2 block">Reason</label>
                <select
                  value={lostReason}
                  onChange={(e) => setLostReason(e.target.value as LostReason)}
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                >
                  {Object.entries(LOST_REASON_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
              {lostReason === 'OTHER' && (
                <div>
                  <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2 block">Details</label>
                  <textarea
                    value={lostReasonOther}
                    onChange={(e) => setLostReasonOther(e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg resize-none"
                  />
                </div>
              )}
              <div className="flex gap-3">
                <button
                  onClick={handleMarkAsLost}
                  disabled={saving}
                  className="flex-1 px-4 py-2 text-sm font-medium bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:bg-red-300 transition-colors"
                >
                  {saving ? 'Saving...' : 'Mark as Lost'}
                </button>
                <button
                  onClick={() => setShowLostModal(false)}
                  className="px-4 py-2 text-sm font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 rounded-lg"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showSnoozeModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowSnoozeModal(false)} />
          <div className="relative bg-white dark:bg-zinc-900 rounded-xl shadow-xl w-full max-w-md p-6">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">Snooze Lead</h3>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2 block">Remind me on</label>
                <input
                  type="date"
                  value={snoozeDate}
                  onChange={(e) => setSnoozeDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2 block">Reason (optional)</label>
                <textarea
                  value={snoozeReason}
                  onChange={(e) => setSnoozeReason(e.target.value)}
                  placeholder="e.g., Call back in a month"
                  rows={2}
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg resize-none"
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleSnooze}
                  disabled={saving || !snoozeDate}
                  className="flex-1 px-4 py-2 text-sm font-medium bg-orange-500 text-white rounded-lg hover:bg-orange-600 disabled:bg-orange-300 transition-colors"
                >
                  {saving ? 'Saving...' : 'Snooze'}
                </button>
                <button
                  onClick={() => setShowSnoozeModal(false)}
                  className="px-4 py-2 text-sm font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 rounded-lg"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showDeleteConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowDeleteConfirm(false)} />
          <div className="relative bg-white dark:bg-zinc-900 rounded-xl shadow-xl w-full max-w-md p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-950 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Delete Lead</h3>
                <p className="text-sm text-zinc-500">This action cannot be undone.</p>
              </div>
            </div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-6">
              Are you sure you want to delete <strong>{leadName}</strong>? All associated activities and tasks will also be deleted.
            </p>
            <div className="flex gap-3">
              <button
                onClick={async () => {
                  await onDeleteLead();
                  setShowDeleteConfirm(false);
                  onClose();
                }}
                className="flex-1 px-4 py-2 text-sm font-medium bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
              >
                Delete
              </button>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 text-sm font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 rounded-lg"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default LeadDetailDrawer;
