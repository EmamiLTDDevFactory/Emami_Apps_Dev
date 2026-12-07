// In-app dialogs replacing window.confirm / prompt / alert. Promise based; <DialogHost/> (mounted once in Shell) renders them.
export type DialogReq =
  | { kind: 'confirm'; title: string; message: string; okLabel: string; danger: boolean; resolve: (v: boolean) => void }
  | { kind: 'prompt'; title: string; message: string; initial: string; required: boolean; okLabel: string; resolve: (v: string | null) => void }
  | { kind: 'alert'; title: string; message: string; resolve: () => void };

let listener: ((r: DialogReq) => void) | null = null;
export const onDialog = (fn: ((r: DialogReq) => void) | null) => { listener = fn; };

export function askConfirm(message: string, o: { title?: string; okLabel?: string; danger?: boolean } = {}): Promise<boolean> {
  return new Promise((resolve) => {
    if (!listener) return resolve(false);
    listener({ kind: 'confirm', title: o.title ?? 'Please confirm', message, okLabel: o.okLabel ?? 'Confirm', danger: !!o.danger, resolve });
  });
}
/** Resolves to the typed text, or null when cancelled. required => empty text is not accepted. */
export function askText(message: string, o: { title?: string; initial?: string; required?: boolean; okLabel?: string } = {}): Promise<string | null> {
  return new Promise((resolve) => {
    if (!listener) return resolve(null);
    listener({ kind: 'prompt', title: o.title ?? 'Enter details', message, initial: o.initial ?? '', required: !!o.required, okLabel: o.okLabel ?? 'Save', resolve });
  });
}
export function showInfo(message: string, title = 'Details'): Promise<void> {
  return new Promise((resolve) => { if (!listener) return resolve(); listener({ kind: 'alert', title, message, resolve }); });
}
