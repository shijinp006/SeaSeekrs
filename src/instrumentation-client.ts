// Runs in the browser before the site becomes interactive.
//
// The pages animate from one to the next with view transitions: React's (PageTransition, the picture that "morphs"
// between pages) and the browser's own for full page loads (@view-transition in globals.css). When one starts while
// another is still running (a quick second click, a link during the animation, a tab that goes to the background), the
// browser skips or aborts it: "Transition was skipped", "Navigation transition active", "Document hidden". The page
// still changes, only that one animation is left out, but React does not catch the promise of the cancelled transition,
// so Next.js shows it as a runtime error. Only those are let go here; every other error still shows.

const cancelledTransition = (reason: unknown) =>
  reason instanceof DOMException &&
  (reason.name === "AbortError" || reason.name === "InvalidStateError") &&
  /transition/i.test(reason.message);

window.addEventListener("unhandledrejection", (event) => {
  if (cancelledTransition(event.reason)) event.preventDefault();
});

window.addEventListener("error", (event) => {
  if (cancelledTransition(event.error)) event.preventDefault();
});
