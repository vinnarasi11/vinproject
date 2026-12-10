import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { MEDIA_BUCKET } from "./invitation-storage";

let nextOrphanSweep = 0;

export async function drainInvitationMediaCleanup() {
  try {
    const supabase = createAdminClient();
    if (Date.now() >= nextOrphanSweep) {
      nextOrphanSweep = Date.now() + 5 * 60_000;
      const { error: sweepError } = await supabase.rpc("queue_abandoned_invitation_uploads");
      if (sweepError) console.error("Abandoned invitation upload sweep deferred.", sweepError);
    }
    const { data: batch, error } = await supabase.from("invitation_media_cleanup")
      .select("storage_path").eq("bucket_name", MEDIA_BUCKET).limit(100);
    if (error) throw error;
    if (!batch.length) return;
    const paths = batch.map(({ storage_path }) => storage_path);
    const { error: storageError } = await supabase.storage.from(MEDIA_BUCKET).remove(paths);
    if (storageError) throw storageError;
    const { error: deleteError } = await supabase.rpc("complete_invitation_media_cleanup", { p_paths: paths });
    if (deleteError) throw deleteError;
  } catch (error) {
    console.error("Invitation media cleanup deferred.", error);
  }
}
