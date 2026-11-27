-- Update avatars bucket to be public
UPDATE storage.buckets SET public = true WHERE id = 'avatars';

-- Create a policy to allow public access to avatars
CREATE POLICY "Public Access" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'avatars');