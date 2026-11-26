import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySession } from "@/lib/session";
import { upstream } from "@/lib/upstream";
import { DeviceProvider } from "@/components/DeviceProvider";
import { AppNav } from "@/components/AppNav";
import { InstallPrompt } from "@/components/InstallPrompt";
import { PushProvider } from "@/components/PushProvider";
import type { Device } from "@/types/models";

export const dynamic = "force-dynamic";

async function loadDevice(deviceId: string): Promise<Device | "signed-out" | null> {
  try {
    const res = await upstream(`/devices/${encodeURIComponent(deviceId)}/current_device`);
    if (res.status === 401 || res.status === 403) return "signed-out";
    if (!res.ok) return null;
    const d = (await res.json()) as Device | null;
    return d?.id ? d : null;
  } catch {
    return null;
  }
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const jar = await cookies();
  const session = await verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!session) redirect("/login");

  const device = await loadDevice(session.deviceId);
  if (device === "signed-out") redirect("/api/auth/logout");

  // If the API is briefly unreachable, keep the user in with a minimal device;
  // the client provider retries.
  const initial: Device = device ?? { id: session.deviceId, vehicle_type: session.vehicleType };

  return (
    <DeviceProvider initial={initial} stale={device === null}>
      <PushProvider>
      <div className="flex min-h-dvh flex-col md:flex-row">
        <AppNav />
        <div className="relative flex min-w-0 flex-1 flex-col pb-[calc(64px+env(safe-area-inset-bottom))] md:pb-0">
          {children}
        </div>
      </div>
      <InstallPrompt />
      </PushProvider>
    </DeviceProvider>
  );
}
