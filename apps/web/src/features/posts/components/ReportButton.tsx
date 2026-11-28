import { useMutation } from '@tanstack/react-query';
import { Flag } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { REPORT_REASONS, type ReportReason } from '@devsphere/shared';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { errMsg } from '@/lib/utils';
import { postsApi } from '../api';
import { REPORT_REASON_LABELS } from '../labels';

export function ReportButton({ kind, id }: { kind: 'posts' | 'comments'; id: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason>('spam');
  const report = useMutation({
    mutationFn: () => postsApi.report(kind, id, reason),
    onSuccess: () => {
      toast.success('Report submitted');
      setOpen(false);
    },
    onError: (e) => toast.error(errMsg(e)),
  });

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1 text-xs text-muted hover:text-fg">
        <Flag className="size-3.5" aria-hidden /> Report
      </button>
    );
  }
  return (
    <span className="inline-flex items-center gap-2">
      <Select aria-label="Report reason" value={reason} onChange={(e) => setReason(e.target.value as ReportReason)} className="h-8 w-40 text-xs">
        {REPORT_REASONS.map((r) => (
          <option key={r} value={r}>
            {REPORT_REASON_LABELS[r]}
          </option>
        ))}
      </Select>
      <Button size="sm" variant="secondary" loading={report.isPending} onClick={() => report.mutate()}>
        Submit
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
        Cancel
      </Button>
    </span>
  );
}