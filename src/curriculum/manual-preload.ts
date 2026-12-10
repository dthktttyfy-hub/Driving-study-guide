/**
 * Warm the on-demand manual banks when an activity screen opens. The banks
 * still load lazily (never at app startup), but by the time the learner
 * reaches a question figure or a cited passage they are usually in place, so
 * late arrivals cannot move a button under a click (#128).
 */
export function preloadManualContent () {
  void import('./figure-catalog')
  void import('./manual-evidence.json')
}
