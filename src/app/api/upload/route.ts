import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
} from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/session";

const BUCKET_NAME = "product-images";

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && (!user || user.role !== "admin")) {
    return NextResponse.json(
      { error: "Inicia sesión como Administrador para subir imágenes." },
      { status: 403 }
    );
  }

  const formData = await req.formData();
  const file = formData.get("file") as File | null;

  if (!file) {
    return NextResponse.json(
      { error: "No se seleccionó ningún archivo." },
      { status: 400 }
    );
  }

  if (file.size > 4.5 * 1024 * 1024) {
    return NextResponse.json(
      { error: "La imagen debe pesar menos de 4.5 MB." },
      { status: 400 }
    );
  }

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  const ext = (file.name.split(".").pop() || "jpg")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  const safeName = `${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}.${ext}`;

  // 1. Producción: Subir a Supabase Storage (bucket público "product-images")
  const supabase =
    createSupabaseAdminClient() ?? (await createSupabaseServerClient());

  if (supabase) {
    const storagePath = `products/${safeName}`;
    const { error: uploadErr } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(storagePath, buffer, {
        contentType: file.type || "image/jpeg",
        upsert: true,
      });

    if (!uploadErr) {
      const { data: pub } = supabase.storage
        .from(BUCKET_NAME)
        .getPublicUrl(storagePath);
      return NextResponse.json({
        url: pub.publicUrl,
        storage: "supabase",
      });
    }
    console.error("Supabase Storage upload error:", uploadErr);
  }

  // 2. Desarrollo local: Guardar en public/uploads/
  if (!process.env.VERCEL) {
    try {
      const uploadsDir = path.join(process.cwd(), "public", "uploads");
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }
      fs.writeFileSync(path.join(uploadsDir, safeName), buffer);
      return NextResponse.json({
        url: `/uploads/${safeName}`,
        storage: "local",
      });
    } catch {
      // fallback to base64 data URI below
    }
  }

  // 3. Fallback inline Data URI
  const mime = file.type || "image/jpeg";
  const dataUrl = `data:${mime};base64,${buffer.toString("base64")}`;
  return NextResponse.json({
    url: dataUrl,
    storage: "inline_demo",
  });
}
