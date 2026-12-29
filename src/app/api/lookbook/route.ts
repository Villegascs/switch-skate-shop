import { NextRequest, NextResponse } from "next/server";
import {
  deleteLookbookItem,
  getLookbookItems,
  upsertLookbookItem,
} from "@/lib/store";
import { getSessionUser, isStrictAdminUser } from "@/lib/session";

export async function GET() {
  const items = await getLookbookItems();
  return NextResponse.json({ lookbook: items });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!isStrictAdminUser(user)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const body = await req.json();
  if (!body.badge || !body.title || !body.image_url) {
    return NextResponse.json(
      { error: "Etiqueta, título e imagen son obligatorios." },
      { status: 400 }
    );
  }

  const saved = await upsertLookbookItem(body);
  return NextResponse.json({ item: saved });
}

export async function PUT(req: NextRequest) {
  const user = await getSessionUser();
  if (!isStrictAdminUser(user)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const body = await req.json();
  if (!body.id || !body.badge || !body.title || !body.image_url) {
    return NextResponse.json(
      { error: "ID, etiqueta, título e imagen requeridos." },
      { status: 400 }
    );
  }

  const updated = await upsertLookbookItem(body);
  return NextResponse.json({ item: updated });
}

export async function DELETE(req: NextRequest) {
  const user = await getSessionUser();
  if (!isStrictAdminUser(user)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID requerido" }, { status: 400 });
  }

  await deleteLookbookItem(id);
  return NextResponse.json({ ok: true });
}
