"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Device } from "@/types/models";

interface DeviceCtx {
  device: Device;
  setDevice: React.Dispatch<React.SetStateAction<Device>>;
  refresh: () => Promise<void>;
}

const Ctx = createContext<DeviceCtx | null>(null);

export function DeviceProvider({
  initial,
  stale,
  children,
}: {
  initial: Device;
  stale?: boolean;
  children: React.ReactNode;
}) {
  const [device, setDevice] = useState<Device>(initial);

  const refresh = useCallback(async () => {
    try {
      const d = await api<Device>(`devices/${encodeURIComponent(initial.id)}/current_device`);
      if (d?.id) setDevice(d);
    } catch {
      /* keep what we have */
    }
  }, [initial.id]);

  useEffect(() => {
    if (stale) void refresh();
  }, [stale, refresh]);

  return <Ctx.Provider value={{ device, setDevice, refresh }}>{children}</Ctx.Provider>;
}

export function useDevice(): DeviceCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("useDevice must be used inside DeviceProvider");
  return v;
}

/** Display name used in titles: registration number, else code. */
export function vehicleLabel(d: Device): string {
  return d.registration_number || d.code || "";
}
