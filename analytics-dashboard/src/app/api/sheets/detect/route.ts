import { NextResponse } from "next/server";
import { detectDomain } from "@/lib/interpreter/domain-detector";

export const maxDuration = 30;

export async function POST(request: Request) {
  let body: { headers: string[]; sampleRows: string[][] };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Body JSON inválido" }, { status: 400 });
  }

  const { headers, sampleRows } = body;
  if (!Array.isArray(headers) || !Array.isArray(sampleRows)) {
    return NextResponse.json(
      { error: "Se requieren headers (string[]) y sampleRows (string[][])" },
      { status: 400 }
    );
  }

  try {
    const schema = await detectDomain({ headers, sampleRows });
    return NextResponse.json(schema);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al detectar dominio";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
