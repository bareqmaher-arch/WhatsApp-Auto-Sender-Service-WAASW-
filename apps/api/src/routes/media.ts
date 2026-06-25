import { createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import { join, extname } from "node:path";
import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { prisma, MediaType } from "@waasw/db";

function mediaTypeFromMime(mime: string): MediaType {
  if (mime.startsWith("image/")) return "IMAGE";
  if (mime.startsWith("video/")) return "VIDEO";
  return "DOCUMENT";
}

export async function registerMedia(app: FastifyInstance, uploadDir: string) {
  const guard = { preHandler: [app.authenticate] };

  app.post("/media", guard, async (req, reply) => {
    const file = await req.file();
    if (!file) return reply.code(400).send({ error: "لا يوجد ملف" });

    const ext = extname(file.filename) || "";
    const stored = `${randomUUID()}${ext}`;
    const absPath = join(uploadDir, stored);
    await pipeline(file.file, createWriteStream(absPath));

    const type = mediaTypeFromMime(file.mimetype);
    const asset = await prisma.mediaAsset.create({
      data: {
        userId: req.userId,
        type,
        path: absPath,
        fileName: file.filename,
        mimeType: file.mimetype,
        sizeBytes: file.file.bytesRead ?? 0,
      },
    });
    return { id: asset.id, type: asset.type, fileName: asset.fileName, url: `/uploads/${stored}` };
  });
}
