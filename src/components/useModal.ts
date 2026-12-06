import { useEffect, useRef } from "react";

/** Open a mounted <dialog> as a modal. Unmount it (or call close) to dismiss; Esc fires onClose. */
export function useModal() {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return ref;
}
