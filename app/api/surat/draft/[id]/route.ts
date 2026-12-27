import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { bolehBuatSurat, getCurrentUser } from "@/lib/akses";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi Anda telah berakhir." },
      { status: 401 },
    );
  }
  if (!bolehBuatSurat(user)) {
    return NextResponse.json(
      { ok: false, error: "Anda tidak memiliki izin menghapus draft surat." },
      { status: 403 },
    );
  }

  const { id: rawId } = await params;
  const draftId = Number(rawId);
  if (!Number.isInteger(draftId) || draftId <= 0) {
    return NextResponse.json(
      { ok: false, error: "ID draft tidak valid." },
      { status: 400 },
    );
  }

  await prisma.suratDraft.deleteMany({
    where: { id: draftId, pembuatId: user.id },
  });

  revalidatePath("/surat");

  return NextResponse.json({ ok: true });
}
