const fallbackSupabaseUrl = "https://vfntjbhoaudaqjixcxrs.supabase.co";

export const supabaseProjectUrl =
  import.meta.env.VITE_SUPABASE_URL?.trim() || fallbackSupabaseUrl;

export const assetBucket = "hyvox-assets";

const storageBase = `${supabaseProjectUrl}/storage/v1/object/public/${assetBucket}`;

export const assetUrls = {
  logoFull: `${storageBase}/brand/hyvox-logo-full.png`,
  logoHero: "/assets/hyvox-logo-clean.png",
  cube: `${storageBase}/brand/hyvox-cube.png`,
  banner: `${storageBase}/brand/hyvox-banner-em-breve.png`,
  logoMark: `${storageBase}/brand/hyvox-logo-mark.png`,
  cashChest: `${storageBase}/store/bau-de-cash.png`,
  petsMounts: `${storageBase}/store/pets-e-montarias.png`,
  vipOuro: `${storageBase}/vips/vip-ouro.png`,
  vipDiamante: `${storageBase}/vips/vip-diamante.png`,
  vipPrata: `${storageBase}/vips/vip-prata.png`,
};

export const imageUploadManifest = [
  {
    key: "logo-full",
    source: "C:/Users/USER/Downloads/9219E8BD-530C-45B4-BF9B-AA63D875A5BE.png",
    path: "brand/hyvox-logo-full.png",
    publicUrl: assetUrls.logoFull,
  },
  {
    key: "cube",
    source: "C:/Users/USER/Downloads/769B4EC2-2BA0-4E1F-AC66-DED2E99356D7.png",
    path: "brand/hyvox-cube.png",
    publicUrl: assetUrls.cube,
  },
  {
    key: "banner",
    source: "C:/Users/USER/Downloads/B142BF32-6BB0-49E0-8FA6-69B2D7D1C6ED.png",
    path: "brand/hyvox-banner-em-breve.png",
    publicUrl: assetUrls.banner,
  },
  {
    key: "logo-mark",
    source: "C:/Users/USER/Downloads/31F12E47-B2D1-4D89-8EF6-65BAAB8976E3.png",
    path: "brand/hyvox-logo-mark.png",
    publicUrl: assetUrls.logoMark,
  },
  {
    key: "cash-chest",
    source: "C:/Users/USER/Downloads/E5733B1F-FCD3-4C48-8553-77E6A4E677B5.png",
    path: "store/bau-de-cash.png",
    publicUrl: assetUrls.cashChest,
  },
  {
    key: "pets-mounts",
    source: "C:/Users/USER/Downloads/A19E8EDA-6BB2-4CD0-AB09-BCF0F2923412.png",
    path: "store/pets-e-montarias.png",
    publicUrl: assetUrls.petsMounts,
  },
  {
    key: "vip-ouro",
    source: "C:/Users/USER/Downloads/3934FC8C-3D39-46D2-B21B-FBF261BAECFD.png",
    path: "vips/vip-ouro.png",
    publicUrl: assetUrls.vipOuro,
  },
  {
    key: "vip-diamante",
    source: "C:/Users/USER/Downloads/213051C2-C673-43CD-A8CA-1173D0EF5E12.png",
    path: "vips/vip-diamante.png",
    publicUrl: assetUrls.vipDiamante,
  },
  {
    key: "vip-prata",
    source: "C:/Users/USER/Downloads/702A9881-BBEB-4DB6-A3CD-1A72137BBCC6.png",
    path: "vips/vip-prata.png",
    publicUrl: assetUrls.vipPrata,
  },
] as const;
