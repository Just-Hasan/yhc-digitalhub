"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { HardDrive, Hash } from "lucide-react";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/shared/atoms";
import {
  GoogleDriveSettingsCard,
  type DriveIntegrationInfo,
  type PendingDriveMigrationInfo,
} from "@/features/google-drive";
import {
  CounterSettingsPanel,
  type CounterLogItem,
  type CounterRowItem,
} from "./counter-settings-panel";

export interface AdminPengaturanTabsProps {
  initialTab: "counter" | "drive";
  tahunAktif: number;
  counters: CounterRowItem[];
  logs: CounterLogItem[];
  driveIntegration: DriveIntegrationInfo | null;
  pendingMigration?: PendingDriveMigrationInfo | null;
  driveNotice?: {
    status: "connected" | "switched" | "error";
    msg?: string;
    prevEmail?: string;
    prevRootId?: string;
  };
}

export function AdminPengaturanTabs({
  initialTab,
  tahunAktif,
  counters,
  logs,
  driveIntegration,
  pendingMigration = null,
  driveNotice,
}: AdminPengaturanTabsProps) {
  useEffect(() => {
    if (!driveNotice) return;
    if (driveNotice.status === "connected") {
      toast.success("Google Drive berhasil dihubungkan!");
    } else if (driveNotice.status === "switched") {
      toast.success(
        "Akun Google Drive baru terhubung! Lanjutkan Tahap 3 untuk menyalin arsip dari folder lama.",
      );
    } else {
      toast.error(driveNotice.msg || "Gagal menghubungkan Google Drive.");
    }
  }, [driveNotice]);

  return (
    <Tabs defaultValue={initialTab} className="space-y-4">
      <TabsList>
        <TabsTrigger value="counter" className="gap-2">
          <Hash className="size-4" />
          Penomoran Surat (3 Kategori)
        </TabsTrigger>
        <TabsTrigger value="drive" className="gap-2">
          <HardDrive className="size-4" />
          Google Drive &amp; Migrasi
        </TabsTrigger>
      </TabsList>

      <TabsContent value="counter">
        <CounterSettingsPanel
          tahunAktif={tahunAktif}
          counters={counters}
          logs={logs}
        />
      </TabsContent>

      <TabsContent value="drive">
        <GoogleDriveSettingsCard
          integration={driveIntegration}
          pendingMigration={pendingMigration}
          initialPrevRootId={
            pendingMigration?.rootFolderId || driveNotice?.prevRootId || ""
          }
          initialPrevEmail={
            pendingMigration?.googleEmail || driveNotice?.prevEmail || ""
          }
        />
      </TabsContent>
    </Tabs>
  );
}
