import { prisma } from "@waasw/db";

export interface TargetSelection {
  contactIds?: string[];
  groupIds?: string[];
  audienceIds?: string[];
}

/**
 * Resolve a target selection (contacts + groups + audiences) into a deduped
 * list of WhatsApp JIDs, scoped to the user.
 */
export async function resolveTargetJids(
  userId: string,
  sel: TargetSelection,
): Promise<string[]> {
  const jids = new Set<string>();

  if (sel.contactIds?.length) {
    const contacts = await prisma.contact.findMany({
      where: { userId, id: { in: sel.contactIds } },
      select: { waJid: true },
    });
    contacts.forEach((c) => jids.add(c.waJid));
  }

  if (sel.groupIds?.length) {
    const groups = await prisma.waGroup.findMany({
      where: { userId, id: { in: sel.groupIds } },
      select: { waJid: true },
    });
    groups.forEach((g) => jids.add(g.waJid));
  }

  if (sel.audienceIds?.length) {
    const audiences = await prisma.audience.findMany({
      where: { userId, id: { in: sel.audienceIds } },
      include: { members: { include: { contact: true, group: true } } },
    });
    for (const a of audiences) {
      for (const m of a.members) {
        const jid = m.contact?.waJid ?? m.group?.waJid;
        if (jid) jids.add(jid);
      }
    }
  }

  return [...jids];
}
