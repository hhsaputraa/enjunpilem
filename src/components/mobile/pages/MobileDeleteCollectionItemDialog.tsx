import React from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export interface MobileDeleteCollectionItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemTitle?: string | null;
  onConfirm: () => void;
}

export const MobileDeleteCollectionItemDialog: React.FC<MobileDeleteCollectionItemDialogProps> = ({
  open,
  onOpenChange,
  itemTitle,
  onConfirm,
}) => {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="border-border bg-card text-card-foreground max-w-[90%] rounded-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-base font-bold text-center">Hapus dari Koleksi?</AlertDialogTitle>
          <AlertDialogDescription className="text-xs text-center text-muted-foreground leading-relaxed mt-1">
            Apakah Anda yakin ingin menghapus <span className="text-foreground font-black">"{itemTitle}"</span> dari daftar koleksi ini?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-row gap-2 mt-4">
          <AlertDialogCancel className="flex-1 bg-card border-border hover:bg-accent text-foreground rounded-xl h-12 mt-0">Batal</AlertDialogCancel>
          <AlertDialogAction
            className="flex-1 bg-destructive text-destructive-foreground hover:bg-destructive/95 rounded-xl h-12 font-bold"
            onClick={onConfirm}
          >
            Hapus
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
