-- Keep the resumes bucket private and restrict object access to its owner.
-- The app stores object names as: <auth-user-uuid>/<timestamp>_<safe-filename>

-- Row level security is already on for storage.objects. Supabase owns that table and refuses changes to it.

-- Replace the policy names from the initial schema migration so this can be
-- safely applied to projects where that migration was partially applied.
DROP POLICY IF EXISTS "User Upload Resume" ON storage.objects;
DROP POLICY IF EXISTS "User Read Own Resume" ON storage.objects;
DROP POLICY IF EXISTS "User Delete Own Resume" ON storage.objects;

CREATE POLICY "User Upload Resume" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'resumes'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "User Read Own Resume" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'resumes'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- The existing resume-delete action uses Storage remove(), which requires
-- DELETE access on the same owner-scoped object path.
CREATE POLICY "User Delete Own Resume" ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'resumes'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
