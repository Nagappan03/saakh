import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { analyze } from "@/lib/pipeline";
import { SAMPLES } from "@/lib/samples";
import type { Lang, Profile } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

async function pdfText(buf: Buffer): Promise<string> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const pdf = require("pdf-parse/lib/pdf-parse.js") as (b: Buffer) => Promise<{ text: string }>;
  return (await pdf(buf)).text;
}

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const lang = (form.get("lang") === "hi" ? "hi" : "en") as Lang;
    const sampleId = form.get("sample") as string | null;
    let profile: Profile;
    let kind: "csv" | "pdf-text";
    let content: string;
    if (sampleId) {
      const s = SAMPLES.find(x => x.id === sampleId);
      if (!s) return NextResponse.json({ error: "Unknown sample" }, { status: 400 });
      profile = s.profile;
      const usePdf = form.get("format") === "pdf";
      const file = path.join(process.cwd(), "public", "samples", `${s.id}.${usePdf ? "pdf" : "csv"}`);
      const buf = await fs.readFile(file);
      kind = usePdf ? "pdf-text" : "csv";
      content = usePdf ? await pdfText(buf) : buf.toString("utf8");
    } else {
      const file = form.get("file") as File | null;
      if (!file) return NextResponse.json({ error: "Attach a bank statement (CSV or PDF)" }, { status: 400 });
      if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "File is over 5 MB" }, { status: 400 });
      profile = JSON.parse(String(form.get("profile") ?? "{}"));
      const buf = Buffer.from(await file.arrayBuffer());
      const isPdf = file.name.toLowerCase().endsWith(".pdf") || file.type === "application/pdf";
      kind = isPdf ? "pdf-text" : "csv";
      content = isPdf ? await pdfText(buf) : buf.toString("utf8");
    }
    const report = await analyze({ kind, content, profile, lang });
    return NextResponse.json(report);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Something went wrong" }, { status: 422 });
  }
}
