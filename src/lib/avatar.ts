import { supabase } from "./supabase.ts";
import { validateImageFile } from "./imageValidation.ts";

export async function uploadAvatar(
  file: File,
  userId: string,
): Promise<string> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const path = `${userId}/${crypto.randomUUID()}`;
  const { error: uploadError } = await supabase.storage
    .from("avatars")
    .upload(path, file, { upsert: false });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from("avatars").getPublicUrl(path);
  const { error: updateError } = await supabase.auth.updateUser({
    data: { avatar_url: data.publicUrl },
  });
  if (updateError) throw updateError;

  return data.publicUrl;
}
