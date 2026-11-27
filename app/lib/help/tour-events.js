// Guided-tour launch signal. Client-safe and import-free: any button can call
// startGuidedTour(); the <GuidedTour/> runner listens for TOUR_START_EVENT.

export const TOUR_START_EVENT = 'stnaed:tour:start';

export function startGuidedTour() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(TOUR_START_EVENT));
}
