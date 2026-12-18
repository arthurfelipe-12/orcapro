import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ codigo: string }> }
) {
  const { codigo } = await params;

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const { data } = await supabase
    .from("links_publicos")
    .select("url")
    .eq("codigo", codigo)
    .maybeSingle();

  if (!data?.url) {
    return new NextResponse("Link não encontrado.", { status: 404 });
  }

  return NextResponse.redirect(data.url);
}
