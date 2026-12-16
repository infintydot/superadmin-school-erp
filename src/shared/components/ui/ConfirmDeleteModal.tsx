import { Trash2 } from 'lucide-react';
import { AlertBanner } from './AlertBanner';
import { Button } from './Button';
import { Modal } from './Modal';

interface ConfirmDeleteModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  itemName: string;
  description?: string;
  error?: string | null;
  isLoading?: boolean;
  onConfirm: () => void | Promise<void>;
}

export function ConfirmDeleteModal({
  open,
  onOpenChange,
  title,
  itemName,
  description,
  error,
  isLoading,
  onConfirm,
}: ConfirmDeleteModalProps) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} title={title} description={description}>
      <div className="space-y-4">
        {error ? <AlertBanner variant="error" message={error} /> : null}
        <AlertBanner
          variant="warning"
          title="Confirm Deletion"
          message={`Are you sure you want to permanently delete "${itemName}"? This action cannot be undone.`}
        />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            isLoading={isLoading}
            onClick={() => void onConfirm()}
          >
            <Trash2 className="h-4 w-4" /> Delete
          </Button>
        </div>
      </div>
    </Modal>
  );
}
