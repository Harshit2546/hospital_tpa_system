"use server";

import { checkDatabaseStatus, DatabaseStatus } from "@/lib/db/claims";

export async function getDatabaseStatusAction(): Promise<DatabaseStatus> {
  return await checkDatabaseStatus();
}
