/* ==========================================================================
   GENIUS HGMA (Hive Global Mind Archive) — Offline-Capable Pub-Sub Event Bus
   File: bus.js
   Exposes: window.HGMABus
   ========================================================================== */

(function (global) {
  "use strict";

  const QUEUE_STORAGE_KEY = "hgma_offline_queue";
  const LOG_STORAGE_KEY = "hgma_bus_event_log";

  const subscribers = new Map();
  let eventLog = [];

  try {
    eventLog = JSON.parse(localStorage.getItem(LOG_STORAGE_KEY) || "[]");
  } catch (_) {
    eventLog = [];
  }

  function readQueue() {
    try {
      return JSON.parse(localStorage.getItem(QUEUE_STORAGE_KEY) || "[]");
    } catch (_) {
      return [];
    }
  }

  function writeQueue(queue) {
    try {
      localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue));
    } catch (_) {
      // Ignore storage quota errors safely
    }
  }

  function recordLog(eventName, payload, queuedOffline) {
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      event: eventName,
      payload: payload || {},
      queuedOffline: Boolean(queuedOffline),
      online: Boolean(global.navigator && global.navigator.onLine),
      timestamp: new Date().toISOString()
    };
    eventLog.unshift(entry);
    if (eventLog.length > 150) {
      eventLog = eventLog.slice(0, 150);
    }
    try {
      localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(eventLog));
    } catch (_) {
      // Ignore storage quota errors safely
    }
    return entry;
  }

  function subscribe(eventName, handler) {
    if (typeof eventName !== "string" || typeof handler !== "function") {
      return () => {};
    }
    if (!subscribers.has(eventName)) {
      subscribers.set(eventName, new Set());
    }
    subscribers.get(eventName).add(handler);

    return function unsubscribe() {
      const set = subscribers.get(eventName);
      if (set) {
        set.delete(handler);
      }
    };
  }

  function notifySubscribers(eventName, payload, meta) {
    const set = subscribers.get(eventName);
    if (set) {
      set.forEach((fn) => {
        try {
          fn(payload, meta);
        } catch (err) {
          console.error(`[HGMABus] Handler error on "${eventName}":`, err);
        }
      });
    }

    const wildcardSet = subscribers.get("*");
    if (wildcardSet) {
      wildcardSet.forEach((fn) => {
        try {
          fn({ event: eventName, payload, meta });
        } catch (err) {
          console.error("[HGMABus] Wildcard handler error:", err);
        }
      });
    }
  }

  function publish(eventName, payload = {}, options = {}) {
    const isOnline = Boolean(global.navigator && global.navigator.onLine);
    const shouldQueueWhenOffline = options.queueWhenOffline !== false;
    let queuedOffline = false;

    if (!isOnline && shouldQueueWhenOffline) {
      const queue = readQueue();
      queue.push({
        event: eventName,
        payload,
        queuedAt: Date.now()
      });
      writeQueue(queue);
      queuedOffline = true;
    }

    const entry = recordLog(eventName, payload, queuedOffline);
    notifySubscribers(eventName, payload, entry);
    return entry;
  }

  function flushQueue(syncHandler) {
    if (global.navigator && !global.navigator.onLine) {
      return { flushed: 0, remaining: readQueue().length };
    }

    const queue = readQueue();
    if (queue.length === 0) {
      return { flushed: 0, remaining: 0 };
    }

    const remaining = [];
    let flushedCount = 0;

    queue.forEach((item) => {
      try {
        if (typeof syncHandler === "function") {
          syncHandler(item);
        }
        notifySubscribers(item.event, item.payload, { replayed: true, queuedAt: item.queuedAt });
        flushedCount += 1;
      } catch (_) {
        remaining.push(item);
      }
    });

    writeQueue(remaining);
    recordLog("bus:queue_flushed", { flushed: flushedCount, remaining: remaining.length }, false);
    notifySubscribers("bus:queue_flushed", { flushed: flushedCount, remaining: remaining.length }, { replayed: false });

    return { flushed: flushedCount, remaining: remaining.length };
  }

  function getQueueCount() {
    return readQueue().length;
  }

  function getEventLog() {
    return eventLog.slice();
  }

  function clearEventLog() {
    eventLog = [];
    try {
      localStorage.removeItem(LOG_STORAGE_KEY);
    } catch (_) {}
  }

  // Automatic flush when network returns
  if (global.addEventListener) {
    global.addEventListener("online", () => {
      flushQueue();
    });
  }

  global.HGMABus = {
    publish,
    subscribe,
    flushQueue,
    getQueueCount,
    getEventLog,
    clearEventLog
  };
})(window);
