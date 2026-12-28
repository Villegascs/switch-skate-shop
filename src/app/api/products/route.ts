import { NextRequest, NextResponse } from "next/server";
import { deleteProductById, getProducts, upsertProduct } from "@/lib/store";
import { getSessionUser, isStrictAdminUser } from "@/lib/session";

export async function GET(req: NextRequest) {
  const includeAll = req.nextUrl.searchParams.get("all") === "1";
  if (includeAll) {
    const user = await getSessionUser();
    if (!isStrictAdminUser(user)) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }
  }
  const products = await getProducts(includeAll);
  return NextResponse.json({ products });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!isStrictAdminUser(user)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const body = await req.json();
  if (!body.name || body.price_eur === undefined || !body.category) {
    return NextResponse.json(
      { error: "Nombre, categoría y precio son obligatorios." },
      { status: 400 }
    );
  }

  const saved = await upsertProduct(body);
  return NextResponse.json({ product: saved });
}

export async function PUT(req: NextRequest) {
  const user = await getSessionUser();
  if (!isStrictAdminUser(user)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const body = await req.json();
  if (!body.id || !body.name) {
    return NextResponse.json({ error: "ID y nombre requeridos." }, { status: 400 });
  }

  const updated = await upsertProduct(body);
  return NextResponse.json({ product: updated });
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

  await deleteProductById(id);
  return NextResponse.json({ ok: true });
}
