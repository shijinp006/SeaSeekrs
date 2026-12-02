// Runs in the browser before the site becomes interactive.
//
// The pages animate from one to the next with view transitions: React's (PageTransition, the picture that "morphs"
// between pages) and the browser's own for full page loads (@view-transition in globals.css). When one starts while
// another is still running (a quick second click, a link during the animation, a tab that goes to the background), the
// browser skips or aborts it: "Transition was skipped", "Navigation transition active", "Document hidden". The page
// still changes, only that one animation is left out, but React chains .then()/.finally() on the transition's promises
// without a rejection handler, so the rejection goes unhandled and Next.js shows it as a runtime error.
//
// Next's dev overlay listens on window too and ignores event.defaultPrevented, so preventDefault() alone is not enough:
// these listeners run in the capture phase (which fires before bubble-phase listeners on window, whatever the order
// they were added in) and stop the event so the overlay never sees it. Only cancelled transitions are stopped; every
// other error still reaches the overlay and the console.

const cancelledTransition = (reason: unknown) =>
  reason instanceof DOMException &&
  (reason.name === "AbortError" || reason.name === "InvalidStateError") &&
  /transition/i.test(reason.message);

window.addEventListener(
  "unhandledrejection",
  (event) => {
    if (!cancelledTransition(event.reason)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  },
  { capture: true },
);

window.addEventListener(
  "error",
  (event) => {
    if (!cancelledTransition(event.error)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  },
  { capture: true },
);

// While a page animates to the next (about 1.5 s, sometimes two animations in a row: the loading view, then the page),
// what is on screen is a picture of the pages, not the pages themselves: a click on the pager or a link there went to
// whatever the new page had at that spot, or nowhere, so "Next page" seemed to work only sometimes. A press during an
// animation now ends it at once, and any that starts in the next second (the rest of that page change, or the one the
// click itself starts) is skipped too: the page shows as it is and the click lands on what is seen. globals.css lets
// clicks through the animation itself (:root::view-transition).
let running: ViewTransition | null = null;
let hurryUntil = 0;
if (typeof document.startViewTransition === "function") {
  const start = document.startViewTransition.bind(document);
  document.startViewTransition = ((...args: Parameters<typeof start>) => {
    const transition = start(...args);
    running = transition;
    if (performance.now() < hurryUntil) transition.skipTransition();
    transition.finished
      .finally(() => {
        if (running === transition) running = null;
      })
      .catch(() => {});
    return transition;
  }) as typeof document.startViewTransition;
  window.addEventListener(
    "pointerdown",
    (event) => {
      if (!running || !event.isPrimary) return;
      hurryUntil = performance.now() + 1000;
      running.skipTransition();
    },
    { capture: true },
  );
}
