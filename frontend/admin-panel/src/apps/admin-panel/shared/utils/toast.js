const listeners = new Set();
let nextId = 1;

function emit(event) {
  listeners.forEach((listener) => listener(event));
}

function push(variant, message, options = {}) {
  const text = typeof message === "string" ? message.trim() : String(message ?? "");
  if (!text) return null;
  const id = nextId++;
  const defaultDuration = variant === "error" || variant === "warning" ? 6000 : 4000;
  emit({
    type: "add",
    toast: {
      id,
      variant,
      message: text,
      duration: options.duration ?? defaultDuration,
    },
  });
  return id;
}

export const toast = {
  success: (message, options) => push("success", message, options),
  error: (message, options) => push("error", message, options),
  info: (message, options) => push("info", message, options),
  warning: (message, options) => push("warning", message, options),
  dismiss: (id) => emit({ type: "dismiss", id }),
  subscribe: (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

export function getErrorMessage(err, fallback = "Something went wrong. Please try again.") {
  return err?.data?.error || err?.data?.message || err?.message || fallback;
}
