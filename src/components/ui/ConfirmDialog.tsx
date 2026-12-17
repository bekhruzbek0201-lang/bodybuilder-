import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel = "O'chirish",
  danger = true,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  body: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-sm text-dim">{body}</p>
      <div className="mt-5 flex gap-2">
        <Button variant="ghost" full onClick={onClose}>
          Bekor
        </Button>
        <Button variant={danger ? "danger" : "primary"} full onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

interface Ask {
  title: string;
  body: string;
  confirmLabel?: string;
  danger?: boolean;
}

export function useConfirm() {
  const [ask, setAsk] = useState<(Ask & { resolve: (ok: boolean) => void }) | null>(null);

  function confirm(options: Ask) {
    return new Promise<boolean>((resolve) => setAsk({ ...options, resolve }));
  }

  function close(ok: boolean) {
    ask?.resolve(ok);
    setAsk(null);
  }

  const dialog = (
    <ConfirmDialog
      open={Boolean(ask)}
      title={ask?.title ?? ""}
      body={ask?.body ?? ""}
      confirmLabel={ask?.confirmLabel}
      danger={ask?.danger ?? true}
      onConfirm={() => close(true)}
      onClose={() => close(false)}
    />
  );

  return { confirm, dialog };
}
