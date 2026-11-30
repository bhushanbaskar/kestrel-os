import type { ReactNode } from "react";
import { RetroMonitorShell } from "@/components/RetroMonitorShell";
import { RoboAgent } from "@/components/RoboAgent";

interface WorkstationFrameProps {
  title: string;
  devicePath: string;
  statusLabel: string;
  statusTone?: "inode" | "amber";
  rightSlot?: ReactNode;
  children: ReactNode;
  footerNote?: string;
}

export function WorkstationFrame({
  title,
  devicePath,
  statusLabel,
  rightSlot,
  children,
  footerNote = "KESTREL-92 WORKSTATION // SYSTEM ONLINE",
}: WorkstationFrameProps) {
  return (
    <RetroMonitorShell
      windowTitle={`kestrel@hda0:~${devicePath === "/dev/hda0" ? "" : devicePath.replace("/dev/hda0", "")}`}
      mode="healthy"
      headerTitle={title}
      devicePath={devicePath}
      statusLabel={statusLabel}
      rightSlot={rightSlot}
      footerLeft={<span>{footerNote}</span>}
    >
      {children}
      <RoboAgent mode="healthy" />
    </RetroMonitorShell>
  );
}
