/* ============================================================================
 * FOREVERMEMOIRS — Google Drive vault helper (src/lib/drive.ts)
 * ----------------------------------------------------------------------------
 * LifeCharts 2.0 automatic redemption: when a recipient redeems a
 * LifeCharts gift, the site creates their private vault folder in Google
 * Drive, organizes it the way the fulfillment flow prescribes, shares it
 * with the recipient, and the welcome email follows from Postmark.
 *
 * Vault layout (from the LifeCharts 2.0 Fulfillment Flow, Step 3):
 *   LifeCharts — [Family Name] — [Start Year]/
 *     01 Videos / 02 Photos / 03 Special Moments / 04 Year-End Film
 * Sharing is always with named people only (Editor access) — never
 * "anyone with the link".
 *
 * REQUIRED ENV (Vercel):
 *   GOOGLE_SERVICE_ACCOUNT_KEY — the service-account key JSON (the whole
 *     JSON file contents, as one environment variable). The service
 *     account must have access to the parent folder below.
 *   LIFECHARTS_VAULT_PARENT_FOLDER_ID — the Drive folder that holds one
 *     vault folder per family. Intended value: the ForeverMemoirs Drive
 *     folder (business-owned storage, per the fulfillment flow's storage
 *     plan — never Joe's personal Drive).
 *
 * If either variable is missing, vaultConfigured() is false and
 * createLifeChartsVault() throws before touching Drive — the caller must
 * fail the redemption cleanly and leave the certificate unredeemed.
 * ========================================================================== */

import { google } from "googleapis";

const DRIVE_FOLDER_MIME = "application/vnd.google-apps.folder";
const VAULT_SUBFOLDERS = [
  "01 Videos",
  "02 Photos",
  "03 Special Moments",
  "04 Year-End Film",
];

export function vaultConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_SERVICE_ACCOUNT_KEY?.trim() &&
      process.env.LIFECHARTS_VAULT_PARENT_FOLDER_ID?.trim()
  );
}

function parentFolderId(): string {
  const id = process.env.LIFECHARTS_VAULT_PARENT_FOLDER_ID?.trim();
  if (!id) {
    throw new Error("LIFECHARTS_VAULT_PARENT_FOLDER_ID is not configured");
  }
  return id;
}

function driveClient() {
  const keyJson = process.env.GOOGLE_SERVICE_ACCOUNT_KEY?.trim();
  if (!keyJson) {
    throw new Error("GOOGLE_SERVICE_ACCOUNT_KEY is not configured");
  }
  let credentials: Record<string, unknown>;
  try {
    credentials = JSON.parse(keyJson) as Record<string, unknown>;
  } catch {
    throw new Error("GOOGLE_SERVICE_ACCOUNT_KEY is not valid JSON");
  }
  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: ["https://www.googleapis.com/auth/drive"],
  });
  return google.drive({ version: "v3", auth });
}

function escapeDriveQuery(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

async function findFolderByName(
  drive: ReturnType<typeof driveClient>,
  parentId: string,
  name: string
): Promise<{ id: string; webViewLink?: string | null } | null> {
  const res = await drive.files.list({
    q:
      `name = '${escapeDriveQuery(name)}' and ` +
      `'${parentId}' in parents and ` +
      `mimeType = '${DRIVE_FOLDER_MIME}' and trashed = false`,
    fields: "files(id, name, webViewLink)",
    supportsAllDrives: true,
    includeItemsFromAllDrives: true,
  });
  const found = res.data.files?.[0];
  if (!found?.id) return null;
  return { id: found.id, webViewLink: found.webViewLink ?? null };
}

async function createFolder(
  drive: ReturnType<typeof driveClient>,
  parentId: string,
  name: string
): Promise<{ id: string; webViewLink?: string | null }> {
  const res = await drive.files.create({
    requestBody: {
      name,
      mimeType: DRIVE_FOLDER_MIME,
      parents: [parentId],
    },
    fields: "id, webViewLink",
    supportsAllDrives: true,
  });
  const id = res.data.id;
  if (!id) {
    throw new Error(`Drive did not return an id for folder "${name}"`);
  }
  return { id, webViewLink: res.data.webViewLink ?? null };
}

export interface LifeChartsVault {
  folderId: string;
  folderUrl: string;
  folderName: string;
  startYear: number;
}

/**
 * Create (or reuse, if a previous attempt already made it) one private
 * vault folder for a family, with the four standard subfolders, shared
 * with the recipient as Editor. Retries are safe: an existing folder with
 * the same name under the parent is reused instead of duplicated.
 *
 * Throws on missing config or any Drive failure. The caller must treat a
 * throw as "redemption did not happen" — the certificate stays issued and
 * nothing is marked redeemed.
 */
export async function createLifeChartsVault(input: {
  familyName: string;
  recipientEmail: string;
  startDate: Date;
}): Promise<LifeChartsVault> {
  const familyName = input.familyName.trim();
  const recipientEmail = input.recipientEmail.trim();
  if (!familyName || !recipientEmail) {
    throw new Error("Family name and recipient email are required");
  }
  const startYear = input.startDate.getFullYear();
  const folderName = `LifeCharts — ${familyName} — ${startYear}`;

  const drive = driveClient();
  const parentId = parentFolderId();

  // Reuse a folder from an earlier partial attempt instead of duplicating.
  let vault = await findFolderByName(drive, parentId, folderName);
  if (!vault) {
    vault = await createFolder(drive, parentId, folderName);
  }

  // The four standard subfolders — create any that are missing.
  for (const sub of VAULT_SUBFOLDERS) {
    const existing = await findFolderByName(drive, vault.id, sub);
    if (!existing) {
      await createFolder(drive, vault.id, sub);
    }
  }

  // Share with the recipient only, as Editor, so they can upload footage.
  // No Drive notification email — the welcome email carries the link.
  await drive.permissions.create({
    fileId: vault.id,
    requestBody: {
      type: "user",
      role: "writer",
      emailAddress: recipientEmail,
    },
    sendNotificationEmail: false,
    supportsAllDrives: true,
  });

  return {
    folderId: vault.id,
    folderUrl:
      vault.webViewLink ?? `https://drive.google.com/drive/folders/${vault.id}`,
    folderName,
    startYear,
  };
}
