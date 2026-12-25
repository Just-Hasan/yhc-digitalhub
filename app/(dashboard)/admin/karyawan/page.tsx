import { redirect } from "next/navigation";

type AdminKaryawanSearchParams = Promise<{
  tab?: string;
  drive?: string;
  msg?: string;
}>;

/**
 * Halaman /admin/karyawan telah dikonsolidasi ke /karyawan agar tidak redundan.
 * Tetap dipertahankan sebagai redirect agar bookmark lama & tautan eksternal tetap berfungsi.
 */
export default async function AdminKaryawanRedirectPage({
  searchParams,
}: {
  searchParams: AdminKaryawanSearchParams;
}) {
  const params = await searchParams;
  if (params.tab === "drive") {
    const qs = new URLSearchParams({ tab: "drive" });
    if (params.drive) qs.set("drive", params.drive);
    if (params.msg) qs.set("msg", params.msg);
    redirect(`/admin/pengaturan?${qs.toString()}`);
  }
  redirect("/karyawan");
}
