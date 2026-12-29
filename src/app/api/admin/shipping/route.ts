import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, isStrictAdminUser } from "@/lib/session";
import {
  deleteShippingMethod,
  deleteShippingZone,
  getShippingMethods,
  getShippingZones,
  upsertShippingMethod,
  upsertShippingZone,
} from "@/lib/store";
import { ShippingMethod, ShippingZone } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  if (!isStrictAdminUser(user)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const [zones, methods] = await Promise.all([
    getShippingZones(),
    getShippingMethods(),
  ]);

  return NextResponse.json({ zones, methods });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!isStrictAdminUser(user)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const body = await req.json();
  const { entity, payload } = body as {
    entity: "zone" | "method";
    payload: Record<string, unknown>;
  };

  if (entity === "zone") {
    const zoneInput = payload as Partial<ShippingZone> & {
      name?: string;
      code?: string;
    };
    if (!zoneInput.name?.trim() || !zoneInput.code?.trim()) {
      return NextResponse.json(
        { error: "Nombre y código de zona requeridos." },
        { status: 400 }
      );
    }
    const zone = await upsertShippingZone({
      ...zoneInput,
      name: zoneInput.name,
      code: zoneInput.code,
    });
    return NextResponse.json({ zone });
  }

  if (entity === "method") {
    const methodInput = payload as Partial<ShippingMethod> & {
      name?: string;
      code?: string;
      type?: ShippingMethod["type"];
    };
    if (!methodInput.name?.trim() || !methodInput.code?.trim() || !methodInput.type) {
      return NextResponse.json(
        { error: "Nombre, código y tipo de método requeridos." },
        { status: 400 }
      );
    }
    const method = await upsertShippingMethod({
      ...methodInput,
      name: methodInput.name,
      code: methodInput.code,
      type: methodInput.type,
    });
    return NextResponse.json({ method });
  }

  return NextResponse.json({ error: "Entidad no válida." }, { status: 400 });
}

export async function PUT(req: NextRequest) {
  return POST(req);
}

export async function DELETE(req: NextRequest) {
  const user = await getSessionUser();
  if (!isStrictAdminUser(user)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const entity = req.nextUrl.searchParams.get("entity");
  const id = req.nextUrl.searchParams.get("id");

  if (!entity || !id) {
    return NextResponse.json(
      { error: "Parámetros entity e id requeridos." },
      { status: 400 }
    );
  }

  if (entity === "zone") {
    await deleteShippingZone(id);
    return NextResponse.json({ ok: true });
  }
  if (entity === "method") {
    await deleteShippingMethod(id);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Entidad no válida." }, { status: 400 });
}
