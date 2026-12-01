"use client";

import Swal, { type SweetAlertIcon, type SweetAlertOptions } from "sweetalert2";

// One way to tell people what happened, for the website, the admin panel and the SEO studio:
// small toasts for "saved" and "failed", and a SweetAlert window for questions that need an answer.
// Their look is in globals.css (.swal2-*), so they follow the tone of the side they are shown on.

/**
 * Where a SweetAlert goes. An open <dialog> sits in the browser's top layer and makes the rest of the page inert,
 * so an alert in <body> would be hidden behind it and could not be clicked: it goes into the topmost open dialog.
 */
const host = (): HTMLElement => {
  const open = document.querySelectorAll<HTMLDialogElement>("dialog[open]");
  return open[open.length - 1] ?? document.body;
};

const base: SweetAlertOptions = {
  buttonsStyling: false,
  customClass: {
    popup: "ss-popup",
    title: "ss-title",
    htmlContainer: "ss-text",
    confirmButton: "ss-btn ss-btn-confirm",
    cancelButton: "ss-btn ss-btn-cancel",
    denyButton: "ss-btn ss-btn-cancel",
    actions: "ss-actions",
    validationMessage: "ss-validation",
  },
};

const toaster = Swal.mixin({
  ...base,
  toast: true,
  position: "top-end",
  showConfirmButton: false,
  showCloseButton: true,
  timer: 3200,
  timerProgressBar: true,
  customClass: { ...base.customClass, popup: "ss-popup ss-toast", title: "ss-toast-title", htmlContainer: "ss-toast-text" },
  didOpen: (el) => {
    el.addEventListener("mouseenter", Swal.stopTimer);
    el.addEventListener("mouseleave", Swal.resumeTimer);
  },
});

const show = (icon: SweetAlertIcon, title: string, text?: string, timer?: number) =>
  void toaster.fire({ icon, title, text, target: host(), ...(timer ? { timer } : {}) });

/** Small messages in the corner that go away by themselves */
export const toast = {
  success: (title: string, text?: string) => show("success", title, text),
  error: (title: string, text?: string) => show("error", title, text, 6000),
  warning: (title: string, text?: string) => show("warning", title, text, 5000),
  info: (title: string, text?: string) => show("info", title, text),
};

type Ask = {
  title: string;
  text?: string;
  /** the words on the button that does it */
  confirm?: string;
  cancel?: string;
  /** a red button, for what cannot be undone */
  danger?: boolean;
  icon?: SweetAlertIcon;
};

/** Asks a yes-or-no question in a window; true on yes */
export async function confirmAction({ title, text, confirm = "Yes", cancel = "Cancel", danger, icon = danger ? "warning" : "question" }: Ask) {
  const answer = await Swal.fire({
    ...base,
    target: host(),
    icon,
    title,
    text,
    showCancelButton: true,
    confirmButtonText: confirm,
    cancelButtonText: cancel,
    reverseButtons: true,
    focusCancel: danger,
    customClass: { ...base.customClass, confirmButton: `ss-btn ${danger ? "ss-btn-danger" : "ss-btn-confirm"}` },
  });
  return answer.isConfirmed;
}

/**
 * Asks, then does it while the window shows a spinner. The window stays open with the error if it fails.
 * Resolves to true once it is done.
 */
export async function confirmAndRun({ run, ...ask }: Ask & { run: () => Promise<{ ok: true } | { ok: false; error: string }> }) {
  const answer = await Swal.fire({
    ...base,
    target: host(),
    icon: ask.icon ?? (ask.danger ? "warning" : "question"),
    title: ask.title,
    text: ask.text,
    showCancelButton: true,
    confirmButtonText: ask.confirm ?? "Yes",
    cancelButtonText: ask.cancel ?? "Cancel",
    reverseButtons: true,
    focusCancel: ask.danger,
    showLoaderOnConfirm: true,
    allowOutsideClick: () => !Swal.isLoading(),
    allowEscapeKey: () => !Swal.isLoading(),
    customClass: { ...base.customClass, confirmButton: `ss-btn ${ask.danger ? "ss-btn-danger" : "ss-btn-confirm"}` },
    preConfirm: async () => {
      const r = await run();
      if (!r.ok) Swal.showValidationMessage(r.error);
      return r.ok;
    },
  });
  return answer.isConfirmed;
}

/** A window with a message and one button, for what must not be missed */
export const alertBox = (icon: SweetAlertIcon, title: string, text?: string) =>
  Swal.fire({ ...base, target: host(), icon, title, text, confirmButtonText: "OK" });
