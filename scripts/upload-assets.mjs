import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const root = process.cwd();
const bucket = "hyvox-assets";
const fallbackUrl = "https://vfntjbhoaudaqjixcxrs.supabase.co";

const manifest = [
  ["logo-full", "C:/Users/USER/Downloads/9219E8BD-530C-45B4-BF9B-AA63D875A5BE.png", "brand/hyvox-logo-full.png"],
  ["cube", "C:/Users/USER/Downloads/769B4EC2-2BA0-4E1F-AC66-DED2E99356D7.png", "brand/hyvox-cube.png"],
  ["banner", "C:/Users/USER/Downloads/B142BF32-6BB0-49E0-8FA6-69B2D7D1C6ED.png", "brand/hyvox-banner-em-breve.png"],
  ["logo-mark", "C:/Users/USER/Downloads/31F12E47-B2D1-4D89-8EF6-65BAAB8976E3.png", "brand/hyvox-logo-mark.png"],
  ["cash-chest", "C:/Users/USER/Downloads/E5733B1F-FCD3-4C48-8553-77E6A4E677B5.png", "store/bau-de-cash.png"],
  ["pets-mounts", "C:/Users/USER/Downloads/A19E8EDA-6BB2-4CD0-AB09-BCF0F2923412.png", "store/pets-e-montarias.png"],
  ["vip-ouro", "C:/Users/USER/Downloads/3934FC8C-3D39-46D2-B21B-FBF261BAECFD.png", "vips/vip-ouro.png"],
  ["vip-diamante", "C:/Users/USER/Downloads/213051C2-C673-43CD-A8CA-1173D0EF5E12.png", "vips/vip-diamante.png"],
  ["vip-prata", "C:/Users/USER/Downloads/702A9881-BBEB-4DB6-A3CD-1A72137BBCC6.png", "vips/vip-prata.png"],
];

async function loadEnvFile(fileName) {
  const fullPath = path.join(root, fileName);
  if (!existsSync(fullPath)) return;

  const content = await readFile(fullPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const index = line.indexOf("=");
    if (index === -1) continue;
    const key = line.slice(0, index).trim();
    const value = line.slice(index + 1).trim();
    if (!process.env[key]) process.env[key] = value;
  }
}

await loadEnvFile(".env.local");
await loadEnvFile(".env");

const supabaseUrl = process.env.VITE_SUPABASE_URL || fallbackUrl;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const mistypedServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KE;

if (!serviceRoleKey) {
  if (mistypedServiceRoleKey) {
    console.error("Encontrei SUPABASE_SERVICE_ROLE_KE, mas o nome correto termina com KEY.");
  }
  console.error("Defina SUPABASE_SERVICE_ROLE_KEY em .env ou .env.local para subir os assets.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

const { data: buckets, error: listBucketsError } = await supabase.storage.listBuckets();
if (listBucketsError) {
  console.error(`Falha ao listar buckets: ${listBucketsError.message}`);
  process.exit(1);
}

const bucketExists = buckets.some((item) => item.name === bucket);
if (!bucketExists) {
  const { error: createBucketError } = await supabase.storage.createBucket(bucket, {
    public: true,
    fileSizeLimit: 10485760,
    allowedMimeTypes: ["image/png", "image/jpeg", "image/webp"],
  });

  if (createBucketError) {
    console.error(`Falha ao criar bucket ${bucket}: ${createBucketError.message}`);
    process.exit(1);
  }

  console.log(`Bucket ${bucket} criado.`);
}

for (const [key, source, destination] of manifest) {
  if (!existsSync(source)) {
    console.warn(`Ignorando ${key}: arquivo não encontrado em ${source}`);
    continue;
  }

  const body = await readFile(source);
  const { error } = await supabase.storage.from(bucket).upload(destination, body, {
    contentType: "image/png",
    upsert: true,
  });

  if (error) {
    console.error(`Falha ao enviar ${key}: ${error.message}`);
    process.exitCode = 1;
    continue;
  }

  console.log(`${key}: ${supabaseUrl}/storage/v1/object/public/${bucket}/${destination}`);
}
