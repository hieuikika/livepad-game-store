/* LivePad Game SDK - contract v1 (proposed, offline). */
(() => {
  const handlers = new Map();
  window.LivePadGame = Object.freeze({
    register(action, handler) {
      if (!/^[a-z][a-z0-9_]{0,63}$/.test(action) || typeof handler !== "function") throw new Error("Invalid action");
      if (handlers.has(action)) throw new Error("Duplicate action");
      handlers.set(action, handler);
    },
    dispatch(event) {
      if (!event || typeof event.action !== "string" || !handlers.has(event.action)) return {ok:false,error:"Unknown action"};
      try {
        return handlers.get(event.action)(Object.freeze({...event})) || {ok:true};

      } catch (_) { return {ok:false,error:"Game action failed"}; }
    }
  });
})();
