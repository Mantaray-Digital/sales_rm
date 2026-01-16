'use client';

import { useState } from 'react';
import {
  ClipboardCheck,
  CheckCircle,
  XCircle,
  Clock,
  User,
  FileText,
  X,
  Eye,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import {
  approveRequest,
  rejectRequest,
  cancelRequest,
  type PendingApproval,
  type ApprovalStatus,
} from './actions';
import { formatDistanceToNow } from 'date-fns';

interface PendingApprovalsClientProps {
  approvals: PendingApproval[];
  userRole: 'ADMIN' | 'MANAGER' | 'REP';
}

const STATUS_COLORS: Record<ApprovalStatus, string> = {
  PENDING: 'bg-yellow-100 dark:bg-yellow-950/30 text-yellow-600 dark:text-yellow-400',
  APPROVED: 'bg-green-100 dark:bg-green-950/30 text-green-600 dark:text-green-400',
  REJECTED: 'bg-red-100 dark:bg-red-950/30 text-red-600 dark:text-red-400',
  EXPIRED: 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500',
  CANCELLED: 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500',
};

export function PendingApprovalsClient({
  approvals: initialApprovals,
  userRole,
}: PendingApprovalsClientProps) {
  const [approvals, setApprovals] = useState<PendingApproval[]>(
    Array.isArray(initialApprovals) ? initialApprovals : []
  );
  const [selectedApproval, setSelectedApproval] = useState<PendingApproval | null>(null);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [filter, setFilter] = useState<ApprovalStatus | 'ALL'>('PENDING');

  const canApprove = userRole === 'ADMIN' || userRole === 'MANAGER';

  const handleApprove = async (id: string) => {
    if (!canApprove) return;
    setIsLoading(true);
    const result = await approveRequest(id);
    if (result.success) {
      setApprovals(approvals.map((a) =>
        a.id === id ? { ...a, status: 'APPROVED' as ApprovalStatus } : a
      ));
      setSelectedApproval(null);
    }
    setIsLoading(false);
  };

  const handleReject = async () => {
    if (!rejectingId || !rejectNote.trim()) return;
    setIsLoading(true);
    const result = await rejectRequest(rejectingId, rejectNote);
    if (result.success) {
      setApprovals(approvals.map((a) =>
        a.id === rejectingId ? { ...a, status: 'REJECTED' as ApprovalStatus, reviewNote: rejectNote } : a
      ));
      setIsRejectModalOpen(false);
      setRejectingId(null);
      setRejectNote('');
      setSelectedApproval(null);
    }
    setIsLoading(false);
  };

  const handleCancel = async (id: string) => {
    if (!confirm('Are you sure you want to cancel this request?')) return;
    setIsLoading(true);
    const result = await cancelRequest(id);
    if (result.success) {
      setApprovals(approvals.map((a) =>
        a.id === id ? { ...a, status: 'CANCELLED' as ApprovalStatus } : a
      ));
    }
    setIsLoading(false);
  };

  const filteredApprovals = filter === 'ALL'
    ? approvals
    : approvals.filter((a) => a.status === filter);

  const pendingCount = approvals.filter((a) => a.status === 'PENDING').length;

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Header */}
      <div className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-5xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-3">
                Pending Approvals
                {pendingCount > 0 && (
                  <span className="px-2 py-0.5 text-sm bg-orange-100 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400 rounded-full">
                    {pendingCount}
                  </span>
                )}
              </h1>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                {canApprove
                  ? 'Review and approve team member requests'
                  : 'Track your pending approval requests'}
              </p>
            </div>
          </div>

          {/* Filters */}
          <div className="flex gap-2 mt-4">
            {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((status) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                  filter === status
                    ? 'bg-orange-100 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                {status === 'ALL' ? 'All' : status.charAt(0) + status.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Approvals List */}
      <div className="max-w-5xl mx-auto px-6 py-6">
        {filteredApprovals.length === 0 ? (
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-12 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
              <ClipboardCheck className="w-8 h-8 text-zinc-400" />
            </div>
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
              No Approvals Found
            </h3>
            <p className="text-zinc-600 dark:text-zinc-400">
              {filter === 'PENDING'
                ? 'No pending approvals to review'
                : 'No approvals match the current filter'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredApprovals.map((approval) => (
              <div
                key={approval.id}
                className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors"
              >
                <div className="flex items-start gap-4">
                  {/* Avatar */}
                  <div className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center flex-shrink-0">
                    {approval.requester.avatarUrl ? (
                      <img
                        src={approval.requester.avatarUrl}
                        alt={approval.requester.name}
                        className="w-10 h-10 rounded-full"
                      />
                    ) : (
                      <User className="w-5 h-5 text-zinc-400" />
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-sm text-zinc-900 dark:text-zinc-100">
                          <span className="font-medium">{approval.requester.name}</span>
                          {' requested to '}
                          <span className="font-medium lowercase">{approval.actionType}</span>
                          {' a '}
                          <span className="font-medium lowercase">{approval.entityType}</span>
                        </p>
                        <p className="text-xs text-zinc-500 mt-1 flex items-center gap-2">
                          <Clock className="w-3 h-3" />
                          {formatDistanceToNow(new Date(approval.createdAt), { addSuffix: true })}
                          <span className="text-zinc-300 dark:text-zinc-600">|</span>
                          Rule: {approval.approvalRule.name}
                        </p>
                      </div>
                      <span className={`px-2 py-0.5 text-xs font-medium rounded-full flex-shrink-0 ${STATUS_COLORS[approval.status]}`}>
                        {approval.status}
                      </span>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 mt-3">
                      <button
                        onClick={() => setSelectedApproval(approval)}
                        className="px-3 py-1.5 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg flex items-center gap-1"
                      >
                        <Eye className="w-4 h-4" />
                        View Details
                      </button>

                      {approval.status === 'PENDING' && (
                        <>
                          {canApprove && (
                            <>
                              <button
                                onClick={() => handleApprove(approval.id)}
                                disabled={isLoading}
                                className="px-3 py-1.5 text-sm bg-green-500 hover:bg-green-600 disabled:opacity-50 text-white rounded-lg flex items-center gap-1"
                              >
                                <CheckCircle className="w-4 h-4" />
                                Approve
                              </button>
                              <button
                                onClick={() => {
                                  setRejectingId(approval.id);
                                  setIsRejectModalOpen(true);
                                }}
                                disabled={isLoading}
                                className="px-3 py-1.5 text-sm bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white rounded-lg flex items-center gap-1"
                              >
                                <XCircle className="w-4 h-4" />
                                Reject
                              </button>
                            </>
                          )}
                          {!canApprove && (
                            <button
                              onClick={() => handleCancel(approval.id)}
                              disabled={isLoading}
                              className="px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg flex items-center gap-1"
                            >
                              <X className="w-4 h-4" />
                              Cancel Request
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selectedApproval && (
        <Modal
          title="Approval Details"
          onClose={() => setSelectedApproval(null)}
          wide
        >
          <div className="space-y-4">
            <div className="flex items-center gap-3 pb-4 border-b border-zinc-100 dark:border-zinc-800">
              <div className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
                {selectedApproval.requester.avatarUrl ? (
                  <img
                    src={selectedApproval.requester.avatarUrl}
                    alt={selectedApproval.requester.name}
                    className="w-10 h-10 rounded-full"
                  />
                ) : (
                  <User className="w-5 h-5 text-zinc-400" />
                )}
              </div>
              <div>
                <p className="font-medium text-zinc-900 dark:text-zinc-100">
                  {selectedApproval.requester.name}
                </p>
                <p className="text-sm text-zinc-500">
                  {formatDistanceToNow(new Date(selectedApproval.createdAt), { addSuffix: true })}
                </p>
              </div>
              <span className={`ml-auto px-2 py-0.5 text-xs font-medium rounded-full ${STATUS_COLORS[selectedApproval.status]}`}>
                {selectedApproval.status}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-zinc-500 mb-1">Entity Type</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-100">
                  {selectedApproval.entityType}
                </p>
              </div>
              <div>
                <p className="text-zinc-500 mb-1">Action</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-100">
                  {selectedApproval.actionType}
                </p>
              </div>
              <div>
                <p className="text-zinc-500 mb-1">Rule</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-100">
                  {selectedApproval.approvalRule.name}
                </p>
              </div>
            </div>

            {/* Payload Preview */}
            <div>
              <p className="text-sm text-zinc-500 mb-2">Request Data</p>
              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg">
                <pre className="text-xs text-zinc-700 dark:text-zinc-300 overflow-auto max-h-40">
                  {JSON.stringify(selectedApproval.payload, null, 2)}
                </pre>
              </div>
            </div>

            {/* Previous Data for Updates */}
            {selectedApproval.actionType === 'UPDATE' && selectedApproval.previousData && (
              <div>
                <p className="text-sm text-zinc-500 mb-2 flex items-center gap-2">
                  Previous Data <ArrowRight className="w-3 h-3" /> New Data
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-3 bg-red-50 dark:bg-red-950/20 rounded-lg">
                    <pre className="text-xs text-red-700 dark:text-red-300 overflow-auto max-h-32">
                      {JSON.stringify(selectedApproval.previousData, null, 2)}
                    </pre>
                  </div>
                  <div className="p-3 bg-green-50 dark:bg-green-950/20 rounded-lg">
                    <pre className="text-xs text-green-700 dark:text-green-300 overflow-auto max-h-32">
                      {JSON.stringify(selectedApproval.payload, null, 2)}
                    </pre>
                  </div>
                </div>
              </div>
            )}

            {/* Review Note */}
            {selectedApproval.reviewNote && (
              <div className="flex items-start gap-2 p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg">
                <AlertCircle className="w-4 h-4 text-zinc-500 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    Review Note
                  </p>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    {selectedApproval.reviewNote}
                  </p>
                </div>
              </div>
            )}

            {/* Actions */}
            {selectedApproval.status === 'PENDING' && canApprove && (
              <div className="flex justify-end gap-3 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  onClick={() => {
                    setRejectingId(selectedApproval.id);
                    setIsRejectModalOpen(true);
                  }}
                  disabled={isLoading}
                  className="px-4 py-2 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white text-sm font-medium rounded-lg flex items-center gap-2"
                >
                  <XCircle className="w-4 h-4" />
                  Reject
                </button>
                <button
                  onClick={() => handleApprove(selectedApproval.id)}
                  disabled={isLoading}
                  className="px-4 py-2 bg-green-500 hover:bg-green-600 disabled:opacity-50 text-white text-sm font-medium rounded-lg flex items-center gap-2"
                >
                  <CheckCircle className="w-4 h-4" />
                  Approve
                </button>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Reject Modal */}
      {isRejectModalOpen && (
        <Modal
          title="Reject Request"
          onClose={() => {
            setIsRejectModalOpen(false);
            setRejectingId(null);
            setRejectNote('');
          }}
        >
          <div className="space-y-4">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Please provide a reason for rejecting this request. This will be shared with the requester.
            </p>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Rejection Reason
              </label>
              <textarea
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
                rows={3}
                placeholder="Explain why this request is being rejected..."
              />
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <button
                onClick={() => {
                  setIsRejectModalOpen(false);
                  setRejectingId(null);
                  setRejectNote('');
                }}
                className="px-4 py-2 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                disabled={isLoading || !rejectNote.trim()}
                className="px-4 py-2 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white text-sm font-medium rounded-lg"
              >
                {isLoading ? 'Rejecting...' : 'Reject Request'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// Modal component
function Modal({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className={`relative bg-white dark:bg-zinc-900 rounded-xl shadow-xl mx-4 p-6 ${wide ? 'w-full max-w-2xl' : 'w-full max-w-md'}`}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">{title}</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded"
          >
            <X className="w-5 h-5 text-zinc-400" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
