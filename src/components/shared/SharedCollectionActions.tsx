import React from 'react';
import { Check, CopyPlus, Link2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface SharedCollectionActionsProps {
  collectionName: string;
  isOwner?: boolean;
  isCopied?: boolean;
  isDuplicating?: boolean;
  isDuplicated?: boolean;
  onCopyLink: () => void;
  onDuplicate: () => void;
  compact?: boolean;
  className?: string;
}

export const SharedCollectionActions: React.FC<SharedCollectionActionsProps> = ({
  collectionName,
  isOwner = false,
  isCopied = false,
  isDuplicating = false,
  isDuplicated = false,
  onCopyLink,
  onDuplicate,
  compact = false,
  className,
}) => {
  return (
    <div className={cn('flex items-center gap-2 flex-wrap', className)}>
      <Button
        type="button"
        variant="outline"
        size={compact ? 'sm' : 'default'}
        onClick={onCopyLink}
        aria-label={`Bagikan link ${collectionName}`}
        className={cn(
          'gap-1.5 rounded-xl font-medium',
          compact ? 'h-9 px-3 text-xs' : 'h-10 px-4 text-sm',
          isCopied && 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
        )}
      >
        {isCopied ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
        <span>{isCopied ? 'Link Tersalin' : 'Bagikan Link'}</span>
      </Button>

      {!isOwner && (
        <Button
          type="button"
          variant={isDuplicated ? 'secondary' : 'default'}
          size={compact ? 'sm' : 'default'}
          onClick={onDuplicate}
          disabled={isDuplicating || isDuplicated}
          className={cn(
            'gap-1.5 rounded-xl font-semibold',
            compact ? 'h-9 px-3 text-xs' : 'h-10 px-4 text-sm'
          )}
        >
          {isDuplicating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : isDuplicated ? (
            <Check className="h-3.5 w-3.5" />
          ) : (
            <CopyPlus className="h-3.5 w-3.5" />
          )}
          <span>
            {isDuplicating
              ? 'Menyalin...'
              : isDuplicated
                ? 'Tersimpan di Koleksiku'
                : 'Salin ke Koleksiku'}
          </span>
        </Button>
      )}
    </div>
  );
};
