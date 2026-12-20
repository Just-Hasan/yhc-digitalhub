"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  kumpulkanSubFolderPublicIds,
  type KnowledgeBaseFolderItem,
  type KnowledgeBaseItem,
} from "../types";

export interface UseKbMutationsParams {
  folders: KnowledgeBaseFolderItem[];
  setFolders: Dispatch<SetStateAction<KnowledgeBaseFolderItem[]>>;
  setItems: Dispatch<SetStateAction<KnowledgeBaseItem[]>>;
  currentFolderPublicId: string | null;
  setCurrentFolderPublicId: Dispatch<SetStateAction<string | null>>;
  setSelectedDocIds: Dispatch<SetStateAction<Set<string>>>;
  clearSelection: () => void;
  invalidateSearchCache: () => void;
}

/**
 * Custom hook untuk seluruh mutasi CRUD folder & dokumen Knowledge Base
 * (buat, ubah warna, ubah nama, hapus cascade, hapus dokumen, pindah massal).
 */
export function useKbMutations({
  folders,
  setFolders,
  setItems,
  currentFolderPublicId,
  setCurrentFolderPublicId,
  setSelectedDocIds,
  clearSelection,
  invalidateSearchCache,
}: UseKbMutationsParams) {
  const router = useRouter();
  const [savingFolder, setSavingFolder] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [deletingFolder, setDeletingFolder] = useState(false);
  const [deletingDoc, setDeletingDoc] = useState(false);
  const [batchMoving, setBatchMoving] = useState(false);

  async function buatFolder(params: {
    nama: string;
    warna: string;
    unitKerjaId: number;
    parentPublicId: string | null;
  }): Promise<boolean> {
    if (!params.nama.trim()) {
      toast.error("Nama folder wajib diisi.");
      return false;
    }
    setSavingFolder(true);
    try {
      const res = await fetch("/api/knowledge-base/folders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: params.nama.trim(),
          warna: params.warna,
          unitKerjaId: params.unitKerjaId,
          parentPublicId: params.parentPublicId,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        folder?: KnowledgeBaseFolderItem;
        error?: string;
      };
      if (!res.ok || !json.folder) {
        toast.error(json.error ?? "Gagal membuat folder di Google Drive.");
        return false;
      }
      setFolders((prev) =>
        [...prev, json.folder!].sort((a, b) => a.nama.localeCompare(b.nama)),
      );
      invalidateSearchCache();
      toast.success(`Folder "${json.folder.nama}" berhasil dibuat.`);
      router.refresh();
      return true;
    } catch {
      toast.error("Koneksi terputus saat membuat folder.");
      return false;
    } finally {
      setSavingFolder(false);
    }
  }

  async function ubahWarnaFolder(
    folder: KnowledgeBaseFolderItem,
    warnaBaru: string,
  ): Promise<void> {
    const prevWarna = folder.warna;
    setFolders((prev) =>
      prev.map((f) =>
        f.publicId === folder.publicId ? { ...f, warna: warnaBaru } : f,
      ),
    );
    try {
      const res = await fetch(`/api/knowledge-base/folders/${folder.publicId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ warna: warnaBaru }),
      });
      if (!res.ok) {
        setFolders((prev) =>
          prev.map((f) =>
            f.publicId === folder.publicId ? { ...f, warna: prevWarna } : f,
          ),
        );
        toast.error("Gagal mengubah warna folder.");
        return;
      }
      toast.success(`Warna folder "${folder.nama}" diperbarui.`);
    } catch {
      setFolders((prev) =>
        prev.map((f) =>
          f.publicId === folder.publicId ? { ...f, warna: prevWarna } : f,
        ),
      );
      toast.error("Koneksi terputus saat mengubah warna folder.");
    }
  }

  async function ubahNamaFolder(
    folder: KnowledgeBaseFolderItem,
    namaBaru: string,
  ): Promise<boolean> {
    if (!namaBaru.trim()) return false;
    setRenaming(true);
    try {
      const res = await fetch(`/api/knowledge-base/folders/${folder.publicId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nama: namaBaru.trim() }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        nama?: string;
        error?: string;
      };
      if (!res.ok) {
        toast.error(json.error ?? "Gagal mengubah nama folder.");
        return false;
      }
      const nextName = json.nama ?? namaBaru.trim();
      setFolders((prev) =>
        prev.map((f) =>
          f.publicId === folder.publicId ? { ...f, nama: nextName } : f,
        ),
      );
      invalidateSearchCache();
      toast.success("Nama folder berhasil diperbarui.");
      router.refresh();
      return true;
    } catch {
      toast.error("Koneksi terputus saat mengubah nama folder.");
      return false;
    } finally {
      setRenaming(false);
    }
  }

  async function hapusFolderCascade(
    folder: KnowledgeBaseFolderItem,
  ): Promise<boolean> {
    setDeletingFolder(true);
    try {
      const res = await fetch(`/api/knowledge-base/folders/${folder.publicId}`, {
        method: "DELETE",
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        toast.error(json.error ?? "Gagal menghapus folder.");
        return false;
      }
      const deletedPubs = kumpulkanSubFolderPublicIds(folder.publicId, folders);
      setFolders((prev) => prev.filter((f) => !deletedPubs.has(f.publicId)));
      setItems((prev) =>
        prev.filter(
          (d) => d.folderPublicId == null || !deletedPubs.has(d.folderPublicId),
        ),
      );
      if (
        currentFolderPublicId != null &&
        deletedPubs.has(currentFolderPublicId)
      ) {
        setCurrentFolderPublicId(folder.parentPublicId);
      }
      invalidateSearchCache();
      clearSelection();
      toast.success(`Folder "${folder.nama}" beserta isinya berhasil dihapus.`);
      router.refresh();
      return true;
    } catch {
      toast.error("Koneksi terputus saat menghapus folder.");
      return false;
    } finally {
      setDeletingFolder(false);
    }
  }

  async function pindahItemMassal(
    folderPublicIds: string[],
    dokumenPublicIds: string[],
    targetFolderPublicId: string | null,
    targetLabel: string,
  ): Promise<boolean> {
    if (folderPublicIds.length === 0 && dokumenPublicIds.length === 0) {
      return false;
    }
    setBatchMoving(true);
    try {
      const res = await fetch("/api/knowledge-base/batch-move", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          folderPublicIds,
          dokumenPublicIds,
          targetFolderPublicId,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        movedFolderPublicIds?: string[];
        movedDokumenPublicIds?: string[];
        errors?: string[];
        error?: string;
      };
      if (!res.ok) {
        toast.error(json.error ?? "Gagal memindahkan item.");
        return false;
      }

      const movedF = new Set(json.movedFolderPublicIds ?? []);
      const movedD = new Set(json.movedDokumenPublicIds ?? []);
      if (movedF.size > 0) {
        setFolders((prev) =>
          prev.map((f) =>
            movedF.has(f.publicId)
              ? { ...f, parentPublicId: targetFolderPublicId }
              : f,
          ),
        );
      }
      if (movedD.size > 0) {
        setItems((prev) =>
          prev.map((d) =>
            movedD.has(d.publicId)
              ? { ...d, folderPublicId: targetFolderPublicId }
              : d,
          ),
        );
      }

      const totalMoved = movedF.size + movedD.size;
      if (totalMoved > 0) {
        invalidateSearchCache();
        toast.success(
          `${totalMoved} item berhasil dipindahkan ke "${targetLabel}" (tersinkron Google Drive).`,
        );
      }
      if (json.errors && json.errors.length > 0) toast.warning(json.errors[0]);

      clearSelection();
      router.refresh();
      return totalMoved > 0;
    } catch {
      toast.error("Koneksi terputus saat memindahkan item.");
      return false;
    } finally {
      setBatchMoving(false);
    }
  }

  async function hapusDokumen(doc: KnowledgeBaseItem): Promise<boolean> {
    setDeletingDoc(true);
    try {
      const res = await fetch(`/api/knowledge-base/${doc.publicId}`, {
        method: "DELETE",
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        toast.error(json.error ?? "Gagal menghapus dokumen.");
        return false;
      }
      setItems((prev) => prev.filter((x) => x.publicId !== doc.publicId));
      setSelectedDocIds((prev) => {
        const next = new Set(prev);
        next.delete(doc.publicId);
        return next;
      });
      invalidateSearchCache();
      toast.success("Dokumen berhasil dihapus.");
      router.refresh();
      return true;
    } catch {
      toast.error("Koneksi terputus saat menghapus dokumen.");
      return false;
    } finally {
      setDeletingDoc(false);
    }
  }

  return {
    savingFolder,
    renaming,
    deletingFolder,
    deletingDoc,
    batchMoving,
    buatFolder,
    ubahWarnaFolder,
    ubahNamaFolder,
    hapusFolderCascade,
    pindahItemMassal,
    hapusDokumen,
  };
}
