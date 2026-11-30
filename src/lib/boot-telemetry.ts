export interface BootTelemetry {
  bootCount: number;
  previousFaultPath: string | null;
}

const COUNT_KEY = "kestrel_bios_boot_count";
const LAST_PATH_KEY = "kestrel_bios_last_fault";

const SERVER_SNAPSHOT: BootTelemetry = {
  bootCount: 1,
  previousFaultPath: null,
};

let clientSnapshot: BootTelemetry = SERVER_SNAPSHOT;
const listeners = new Set<() => void>();

export function subscribeBootTelemetry(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getBootTelemetrySnapshot(): BootTelemetry {
  return clientSnapshot;
}

export function getBootTelemetryServerSnapshot(): BootTelemetry {
  return SERVER_SNAPSHOT;
}

export function recordFaultBoot(pathname: string): void {
  if (typeof window === "undefined") return;
  try {
    const prevRaw = window.localStorage.getItem(COUNT_KEY);
    const prevCount = prevRaw ? Number.parseInt(prevRaw, 10) : 0;
    const nextCount =
      Number.isFinite(prevCount) && prevCount > 0 ? prevCount + 1 : 1;
    const prevPath = window.localStorage.getItem(LAST_PATH_KEY);

    window.localStorage.setItem(COUNT_KEY, String(nextCount));
    window.localStorage.setItem(LAST_PATH_KEY, pathname);

    clientSnapshot = {
      bootCount: nextCount,
      previousFaultPath: prevPath && prevPath !== pathname ? prevPath : null,
    };
  } catch {
    clientSnapshot = {
      bootCount: 1,
      previousFaultPath: null,
    };
  }

  for (const listener of listeners) {
    listener();
  }
}

