/* Edsizer editor history manager. Keeps base image references immutable. */
export function createHistoryManager({ state, onUpdate, syncControls, scheduleRender, scheduleAutosave }) {
  if (!state || !Array.isArray(state.history) || !Array.isArray(state.future)) {
    throw new TypeError("History state must provide history and future arrays.");
  }

  function snapshot() {
    return {
      source: state.source,
      adjustments: { ...state.adjustments },
      style: state.style,
      layers: structuredClone(state.layers)
    };
  }

  function updateHistory() {
    onUpdate();
  }

  function recordHistory() {
    state.history.push(snapshot());

    // Keep fewer snapshots for larger images to limit memory pressure.
    const limit = state.source && state.source.width * state.source.height > 8000000 ? 3 : 8;
    while (state.history.length > limit) state.history.shift();

    state.future = [];
    updateHistory();
  }

  function restoreSnapshot(saved) {
    state.source = saved.source;
    state.adjustments = saved.adjustments;
    state.style = saved.style;
    state.layers = saved.layers;
    state.selectedLayer = state.layers.at(-1)?.id || null;
    syncControls();
    scheduleRender();
    scheduleAutosave();
  }

  function mutate(callback) {
    recordHistory();
    callback();
    syncControls();
    scheduleRender();
    scheduleAutosave();
  }

  function undo() {
    if (!state.history.length) return;
    state.future.push(snapshot());
    restoreSnapshot(state.history.pop());
  }

  function redo() {
    if (!state.future.length) return;
    state.history.push(snapshot());
    restoreSnapshot(state.future.pop());
  }

  return Object.freeze({ snapshot, recordHistory, updateHistory, restoreSnapshot, mutate, undo, redo });
}
