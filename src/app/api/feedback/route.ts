import { NextRequest } from "next/server";
import { adminConfigured, adminDb } from "@/lib/firebase/admin";
import { uid } from "@/lib/utils";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  if (!adminConfigured) {
    return Response.json({ error: "Server storage is not configured." }, { status: 500 });
  }

  try {
    const body = (await req.json()) as {
      message?: string;
      email?: string;
      uid?: string | null;
    };
    const message = body.message?.trim() ?? "";
    if (!message || message.length > 4000) {
      return Response.json(
        { error: "Please enter feedback between 1 and 4000 characters." },
        { status: 400 }
      );
    }

    const id = uid("fb");
    await adminDb.collection("feedback").doc(id).set({
      id,
      message,
      email: body.email?.trim().slice(0, 200) || "",
      uid: body.uid ?? null,
      status: "open",
      createdAt: new Date().toISOString(),
    });

    return Response.json({ success: true, id });
  } catch (error) {
    console.error("[api/feedback]", error);
    return Response.json({ error: "Could not save feedback." }, { status: 500 });
  }
}
