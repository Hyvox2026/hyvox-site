import type { FormEvent } from "react";
import { useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import {
  AlertTriangle,
  ArrowRight,
  AtSign,
  BadgeCheck,
  Check,
  ChevronRight,
  ClipboardList,
  Coins,
  Copy,
  Crown,
  Eye,
  EyeOff,
  ExternalLink,
  Filter,
  Gamepad2,
  Gem,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Mail,
  Map as MapIcon,
  Menu,
  MessageCircle,
  Minus,
  Package,
  Plus,
  RefreshCw,
  Search,
  Send,
  Server,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  UserPlus,
  UserRound,
  UsersRound,
  WandSparkles,
  X,
  Zap,
} from "lucide-react";
import { assetUrls } from "./data/assets";
import { fallbackCategories, fallbackProducts } from "./data/fallback";
import { isSupabaseConfigured, supabase } from "./lib/supabase";
import type {
  CartItem,
  OrderStatus,
  Product,
  ProductCategory,
  StaffApplication,
  StaffApplicationStatus,
  StaffMember,
  StaffOrder,
} from "./types";

type View = "store" | "portal" | "staff-member";
type DataSource = "fallback" | "supabase";
type Toast = { tone: "success" | "warning" | "danger"; message: string } | null;
type PortalTab = "orders" | "catalog" | "staff";
type CategoryFormState = {
  id: string | null;
  name: string;
  slug: string;
  description: string;
  icon: string;
  accent: string;
  sortOrder: string;
};
type ProductFormState = {
  id: string | null;
  categoryId: string;
  name: string;
  slug: string;
  subtitle: string;
  description: string;
  price: string;
  compareAt: string;
  imageUrl: string;
  badge: string;
  active: boolean;
  featured: boolean;
  sortOrder: string;
  perks: string;
  metadata: string;
};
type StaffFormState = {
  id: string | null;
  displayName: string;
  slug: string;
  email: string;
  avatarUrl: string;
  shortBio: string;
  bio: string;
  discordTag: string;
  serverRole: string;
  role: StaffMember["role"];
  active: boolean;
  publicProfile: boolean;
  sortOrder: string;
};
type ApplicationFormState = {
  playerName: string;
  email: string;
  discordTag: string;
  desiredRole: string;
  experience: string;
};

const demoOrdersKey = "hyvox-demo-orders";
const demoCategoriesKey = "hyvox-demo-categories";
const demoProductsKey = "hyvox-demo-products";
const demoStaffSessionKey = "hyvox-demo-staff-auth";
const demoStaffProfilesKey = "hyvox-demo-staff-profiles";
const demoStaffApplicationsKey = "hyvox-demo-staff-applications";
const serverIp = "sp-18.raze.host:25613";
const discordInviteUrl = "https://discord.gg/QHfAMtMqdZ";
const staffDemoCredentials = {
  email: "sofia@hyvox.com",
  password: "Hyvox@2026",
};
const demoStaffMember: StaffMember = {
  id: "demo-staff-sofia",
  user_id: "demo-user-sofia",
  email: staffDemoCredentials.email,
  display_name: "Sofia",
  role: "owner",
  active: true,
  slug: "sofia",
  avatar_url: assetUrls.cube,
  short_bio: "Dona da Hyvox e responsavel por entregas, eventos e experiencia da comunidade.",
  bio: "Sofia cuida da visao do servidor Hyvox, organiza a loja, acompanha entregas e mantem o ritmo da comunidade para que cada jogador tenha uma progressao clara, segura e divertida.",
  discord_tag: "sofia.hyvox",
  server_role: "Dona do servidor",
  sort_order: 1,
  public_profile: true,
};
const fallbackStaffProfiles: StaffMember[] = [demoStaffMember];
const fallbackStaffApplications: StaffApplication[] = [];

const orderStatusLabels: Record<OrderStatus, string> = {
  pending: "Pendente",
  paid: "Pago",
  in_delivery: "Em entrega",
  delivered: "Entregue",
  cancelled: "Cancelado",
  refunded: "Reembolsado",
};

const paymentLabels: Record<string, string> = {
  pix: "PIX",
  card: "Cartão",
  ticket: "Boleto",
  manual: "Combinar com a staff",
};

const applicationStatusLabels: Record<StaffApplicationStatus, string> = {
  new: "Nova",
  reviewing: "Em analise",
  approved: "Aprovada",
  rejected: "Recusada",
  archived: "Arquivada",
};

const staffRoleLabels: Record<StaffMember["role"], string> = {
  owner: "Owner",
  admin: "Admin",
  support: "Suporte",
};

const categoryIconMap = {
  Crown,
  Coins,
  Map: MapIcon,
  Sparkles,
  WandSparkles,
  Package,
};

function formatCurrency(valueInCents: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(valueInCents / 100);
}

function shortId(id: string) {
  return id.slice(0, 8).toUpperCase();
}

function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

function centsToInput(valueInCents: number | null | undefined) {
  if (!valueInCents) return "";
  return String(valueInCents / 100).replace(".", ",");
}

function inputToCents(value: string) {
  const normalized = value.replace(/[^\d,.-]/g, "").replace(",", ".");
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? Math.max(0, Math.round(parsed * 100)) : 0;
}

function categorySlugFor(product: Product, categories: ProductCategory[]) {
  return (
    product.product_categories?.slug ??
    categories.find((category) => category.id === product.category_id)?.slug ??
    "extras"
  );
}

function categoryNameFor(product: Product, categories: ProductCategory[]) {
  return (
    product.product_categories?.name ??
    categories.find((category) => category.id === product.category_id)?.name ??
    "Loja"
  );
}

function readDemoOrders(): StaffOrder[] {
  try {
    return JSON.parse(localStorage.getItem(demoOrdersKey) ?? "[]") as StaffOrder[];
  } catch {
    return [];
  }
}

function writeDemoOrders(orders: StaffOrder[]) {
  localStorage.setItem(demoOrdersKey, JSON.stringify(orders.slice(0, 80)));
}

function writeDemoOrder(order: StaffOrder) {
  const next = [order, ...readDemoOrders()].slice(0, 50);
  localStorage.setItem(demoOrdersKey, JSON.stringify(next));
}

function readStoredArray<T>(key: string, fallback: T[]) {
  try {
    const stored = localStorage.getItem(key);
    if (!stored) return fallback;
    const parsed = JSON.parse(stored) as T[];
    return Array.isArray(parsed) && parsed.length ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function hydrateProducts(products: Product[], categories: ProductCategory[]) {
  return products.map((product) => ({
    ...product,
    product_categories:
      categories.find((category) => category.id === product.category_id) ??
      product.product_categories ??
      null,
    product_perks: [...(product.product_perks ?? [])].sort(
      (left, right) => left.sort_order - right.sort_order,
    ),
  }));
}

function readDemoCatalog() {
  const categories = readStoredArray<ProductCategory>(demoCategoriesKey, fallbackCategories).sort(
    (left, right) => left.sort_order - right.sort_order,
  );
  const products = hydrateProducts(
    readStoredArray<Product>(demoProductsKey, fallbackProducts),
    categories,
  ).sort((left, right) => left.sort_order - right.sort_order);
  return { categories, products };
}

function writeDemoCatalog(categories: ProductCategory[], products: Product[]) {
  localStorage.setItem(demoCategoriesKey, JSON.stringify(categories));
  localStorage.setItem(demoProductsKey, JSON.stringify(products));
}

function emptyCategoryForm(nextSortOrder: number): CategoryFormState {
  return {
    id: null,
    name: "",
    slug: "",
    description: "",
    icon: "Package",
    accent: "#9f62ff",
    sortOrder: String(nextSortOrder),
  };
}

function categoryToForm(category: ProductCategory): CategoryFormState {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description ?? "",
    icon: category.icon ?? "Package",
    accent: category.accent ?? "#9f62ff",
    sortOrder: String(category.sort_order),
  };
}

function emptyProductForm(categoryId: string, nextSortOrder: number): ProductFormState {
  return {
    id: null,
    categoryId,
    name: "",
    slug: "",
    subtitle: "",
    description: "",
    price: "",
    compareAt: "",
    imageUrl: "",
    badge: "",
    active: true,
    featured: false,
    sortOrder: String(nextSortOrder),
    perks: "",
    metadata: "{}",
  };
}

function productToForm(product: Product): ProductFormState {
  return {
    id: product.id,
    categoryId: product.category_id,
    name: product.name,
    slug: product.slug,
    subtitle: product.subtitle ?? "",
    description: product.description ?? "",
    price: centsToInput(product.price_cents),
    compareAt: centsToInput(product.compare_at_cents),
    imageUrl: product.image_url ?? "",
    badge: product.badge ?? "",
    active: product.active,
    featured: product.featured,
    sortOrder: String(product.sort_order),
    perks: (product.product_perks ?? []).map((perk) => perk.label).join("\n"),
    metadata: JSON.stringify(product.metadata ?? {}, null, 2),
  };
}

function normalizeStaffMember(member: StaffMember): StaffMember {
  return {
    ...member,
    slug: member.slug || slugify(member.display_name),
    avatar_url: member.avatar_url || assetUrls.cube,
    short_bio: member.short_bio || "Membro da equipe Hyvox.",
    bio: member.bio || member.short_bio || "Membro da equipe Hyvox.",
    discord_tag: member.discord_tag || "discord-nao-informado",
    server_role: member.server_role || staffRoleLabels[member.role],
    sort_order: member.sort_order ?? 100,
    public_profile: member.public_profile ?? true,
  };
}

function readDemoStaffProfiles() {
  return readStoredArray<StaffMember>(demoStaffProfilesKey, fallbackStaffProfiles)
    .map(normalizeStaffMember)
    .sort((left, right) => (left.sort_order ?? 100) - (right.sort_order ?? 100));
}

function writeDemoStaffProfiles(members: StaffMember[]) {
  localStorage.setItem(demoStaffProfilesKey, JSON.stringify(members.map(normalizeStaffMember)));
}

function readDemoStaffApplications() {
  return readStoredArray<StaffApplication>(demoStaffApplicationsKey, fallbackStaffApplications).sort(
    (left, right) => new Date(right.created_at).getTime() - new Date(left.created_at).getTime(),
  );
}

function writeDemoStaffApplications(applications: StaffApplication[]) {
  localStorage.setItem(demoStaffApplicationsKey, JSON.stringify(applications.slice(0, 120)));
}

function emptyStaffForm(nextSortOrder: number): StaffFormState {
  return {
    id: null,
    displayName: "",
    slug: "",
    email: "",
    avatarUrl: assetUrls.cube,
    shortBio: "",
    bio: "",
    discordTag: "",
    serverRole: "",
    role: "support",
    active: true,
    publicProfile: true,
    sortOrder: String(nextSortOrder),
  };
}

function staffToForm(member: StaffMember): StaffFormState {
  const normalized = normalizeStaffMember(member);
  return {
    id: normalized.id,
    displayName: normalized.display_name,
    slug: normalized.slug ?? "",
    email: normalized.email ?? "",
    avatarUrl: normalized.avatar_url ?? assetUrls.cube,
    shortBio: normalized.short_bio ?? "",
    bio: normalized.bio ?? "",
    discordTag: normalized.discord_tag ?? "",
    serverRole: normalized.server_role ?? "",
    role: normalized.role,
    active: normalized.active,
    publicProfile: normalized.public_profile ?? true,
    sortOrder: String(normalized.sort_order ?? 100),
  };
}

function emptyApplicationForm(): ApplicationFormState {
  return {
    playerName: "",
    email: "",
    discordTag: "",
    desiredRole: "Ajudante",
    experience: "",
  };
}

function staffProfileUrl(slug: string | null | undefined) {
  return `#staff-${slug || "sofia"}`;
}

function viewFromHash(hash: string): View {
  if (hash === "#portal") return "portal";
  if (hash.startsWith("#staff-")) return "staff-member";
  return "store";
}

function staffSlugFromHash(hash: string) {
  return hash.startsWith("#staff-") ? hash.replace("#staff-", "") : "sofia";
}

function CategoryIcon({ name }: { name: string | null }) {
  const Icon = categoryIconMap[(name ?? "Package") as keyof typeof categoryIconMap] ?? Package;
  return <Icon size={18} strokeWidth={1.8} />;
}

function App() {
  const [view, setView] = useState<View>(() => viewFromHash(window.location.hash));
  const [selectedStaffSlug, setSelectedStaffSlug] = useState(() =>
    staffSlugFromHash(window.location.hash),
  );
  const [categories, setCategories] = useState<ProductCategory[]>(fallbackCategories);
  const [products, setProducts] = useState<Product[]>(fallbackProducts);
  const [staffProfiles, setStaffProfiles] = useState<StaffMember[]>(() => readDemoStaffProfiles());
  const [staffApplications, setStaffApplications] = useState<StaffApplication[]>(() =>
    readDemoStaffApplications(),
  );
  const [dataSource, setDataSource] = useState<DataSource>("fallback");
  const [isLoadingStore, setIsLoadingStore] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("todos");
  const [searchTerm, setSearchTerm] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isApplicationOpen, setIsApplicationOpen] = useState(false);
  const [toast, setToast] = useState<Toast>(null);

  useEffect(() => {
    loadStore();
  }, []);

  useEffect(() => {
    const syncHash = () => {
      setView(viewFromHash(window.location.hash));
      setSelectedStaffSlug(staffSlugFromHash(window.location.hash));
    };

    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);

  useEffect(() => {
    const nextHash =
      view === "portal"
        ? "#portal"
        : view === "staff-member"
          ? staffProfileUrl(selectedStaffSlug)
          : "#loja";
    window.history.replaceState(null, "", nextHash);
  }, [selectedStaffSlug, view]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  async function loadStore() {
    if (!supabase) {
      const demoCatalog = readDemoCatalog();
      setCategories(demoCatalog.categories);
      setProducts(demoCatalog.products);
      setStaffProfiles(readDemoStaffProfiles());
      setStaffApplications(readDemoStaffApplications());
      setDataSource("fallback");
      return;
    }

    setIsLoadingStore(true);
    try {
      const [categoryResult, productResult] = await Promise.all([
        supabase
          .from("product_categories")
          .select("*")
          .order("sort_order", { ascending: true }),
        supabase
          .from("products")
          .select("*, product_categories(*), product_perks(*)")
          .eq("active", true)
          .order("sort_order", { ascending: true }),
      ]);

      if (categoryResult.error) throw categoryResult.error;
      if (productResult.error) throw productResult.error;

      const nextCategories = (categoryResult.data ?? []) as ProductCategory[];
      const nextProducts = ((productResult.data ?? []) as Product[]).map((product) => ({
        ...product,
        product_perks: [...(product.product_perks ?? [])].sort(
          (left, right) => left.sort_order - right.sort_order,
        ),
      }));

      if (!nextCategories.length || !nextProducts.length) {
        throw new Error("Supabase sem produtos publicados.");
      }

      setCategories(nextCategories);
      setProducts(nextProducts);
      setDataSource("supabase");

      const staffResult = await supabase
        .from("staff_members")
        .select("*")
        .eq("active", true)
        .eq("public_profile", true)
        .order("sort_order", { ascending: true });

      if (staffResult.error) {
        console.info("Hyvox staff is using fallback data.", staffResult.error.message);
        setStaffProfiles(readDemoStaffProfiles());
      } else {
        const nextStaff = ((staffResult.data ?? []) as StaffMember[]).map(normalizeStaffMember);
        setStaffProfiles(nextStaff.length ? nextStaff : readDemoStaffProfiles());
      }
    } catch (error) {
      const fallbackReason =
        error instanceof Error
          ? error.message
          : error && typeof error === "object" && "message" in error
            ? String(error.message)
            : "Motivo nao informado.";
      console.info("Hyvox storefront is using fallback data.", fallbackReason);
      const demoCatalog = readDemoCatalog();
      setCategories(demoCatalog.categories);
      setProducts(demoCatalog.products);
      setStaffProfiles(readDemoStaffProfiles());
      setStaffApplications(readDemoStaffApplications());
      setDataSource("fallback");
    } finally {
      setIsLoadingStore(false);
    }
  }

  async function copyServerIp() {
    await navigator.clipboard.writeText(serverIp);
    setToast({ tone: "success", message: `IP copiado: ${serverIp}` });
  }

  function openDiscord() {
    window.open(discordInviteUrl, "_blank", "noopener,noreferrer");
  }

  function openStaffProfile(member: StaffMember) {
    setSelectedStaffSlug(member.slug || slugify(member.display_name));
    setView("staff-member");
  }

  async function submitStaffApplication(form: ApplicationFormState) {
    const payload = {
      player_name: form.playerName.trim(),
      email: form.email.trim() || null,
      discord_tag: form.discordTag.trim(),
      desired_role: form.desiredRole.trim(),
      experience: form.experience.trim(),
      status: "new" as StaffApplicationStatus,
      notes: null,
    };

    if (!payload.player_name || !payload.discord_tag || !payload.desired_role || !payload.experience) {
      setToast({ tone: "warning", message: "Preencha nome, Discord, funcao e experiencia." });
      return false;
    }

    if (supabase) {
      const { error } = await supabase.from("staff_applications").insert(payload);

      if (!error) {
        setToast({ tone: "success", message: "Candidatura enviada para a staff Hyvox." });
        return true;
      }

      console.info("Hyvox application is using fallback data.", error?.message);
    }

    const localApplication: StaffApplication = {
      id: crypto.randomUUID(),
      ...payload,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    const nextApplications = [localApplication, ...staffApplications];
    setStaffApplications(nextApplications);
    writeDemoStaffApplications(nextApplications);
    setToast({ tone: "success", message: "Candidatura registrada em modo demo." });
    return true;
  }

  function addToCart(product: Product, quantity = 1, openCart = true) {
    setCart((current) => {
      const existing = current.find((item) => item.product.id === product.id);
      if (existing) {
        return current.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: Math.min(item.quantity + quantity, 20) }
            : item,
        );
      }
      return [...current, { product, quantity }];
    });
    if (openCart) setIsCartOpen(true);
    setToast({ tone: "success", message: `${product.name} entrou no carrinho.` });
  }

  function updateCartQuantity(productId: string, quantity: number) {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }

    setCart((current) =>
      current
        .map((item) =>
          item.product.id === productId ? { ...item, quantity: Math.max(1, quantity) } : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  function removeFromCart(productId: string) {
    setCart((current) => current.filter((item) => item.product.id !== productId));
  }

  const cartTotal = useMemo(
    () => cart.reduce((total, item) => total + item.product.price_cents * item.quantity, 0),
    [cart],
  );

  const filteredProducts = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();
    return products.filter((product) => {
      const categorySlug = categorySlugFor(product, categories);
      const categoryMatches = selectedCategory === "todos" || selectedCategory === categorySlug;
      const searchMatches =
        !search ||
        product.name.toLowerCase().includes(search) ||
        (product.description ?? "").toLowerCase().includes(search) ||
        categoryNameFor(product, categories).toLowerCase().includes(search);
      return categoryMatches && searchMatches;
    });
  }, [categories, products, searchTerm, selectedCategory]);

  const featuredProducts = useMemo(
    () => products.filter((product) => product.featured).slice(0, 3),
    [products],
  );

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const selectedStaff =
    staffProfiles.find((member) => (member.slug || slugify(member.display_name)) === selectedStaffSlug) ??
    staffProfiles[0] ??
    demoStaffMember;

  function openStoreSection(sectionId: string) {
    setView("store");
    window.setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  }

  return (
    <div className="app-shell">
      <MagicBackground />
      <Header
        cartCount={cartCount}
        currentView={view}
        onCopyIp={copyServerIp}
        onDiscordOpen={openDiscord}
        onCartOpen={() => setIsCartOpen(true)}
        onNavigate={setView}
        onStoreSection={openStoreSection}
      />

      {view === "store" ? (
        <Storefront
          categories={categories}
          dataSource={dataSource}
          featuredProducts={featuredProducts}
          filteredProducts={filteredProducts}
          isLoading={isLoadingStore}
          searchTerm={searchTerm}
          selectedCategory={selectedCategory}
          staffProfiles={staffProfiles}
          onAddToCart={addToCart}
          onApplyOpen={() => setIsApplicationOpen(true)}
          onCategoryChange={setSelectedCategory}
          onCheckoutProduct={(product) => {
            addToCart(product, 1, false);
            setIsCheckoutOpen(true);
          }}
          onCopyIp={copyServerIp}
          onDiscordOpen={openDiscord}
          onSearchChange={setSearchTerm}
          onStaffSelect={openStaffProfile}
        />
      ) : view === "portal" ? (
        <StaffPortal
          categories={categories}
          products={products}
          staffApplications={staffApplications}
          staffProfiles={staffProfiles}
          setToast={setToast}
          onCatalogChanged={(nextCategories, nextProducts) => {
            setCategories(nextCategories);
            setProducts(nextProducts);
          }}
          onStaffApplicationsChanged={setStaffApplications}
          onStaffProfilesChanged={setStaffProfiles}
        />
      ) : (
        <StaffProfilePage
          member={selectedStaff}
          onApplyOpen={() => setIsApplicationOpen(true)}
          onBack={() => setView("store")}
          onCopyIp={copyServerIp}
          onDiscordOpen={openDiscord}
        />
      )}

      {view !== "portal" ? <SiteFooter onCopyIp={copyServerIp} onDiscordOpen={openDiscord} /> : null}

      <CartDrawer
        cart={cart}
        isOpen={isCartOpen}
        total={cartTotal}
        onCheckout={() => {
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
        }}
        onClose={() => setIsCartOpen(false)}
        onRemove={removeFromCart}
        onUpdateQuantity={updateCartQuantity}
      />

      <CheckoutDialog
        cart={cart}
        isOpen={isCheckoutOpen}
        total={cartTotal}
        onClose={() => setIsCheckoutOpen(false)}
        onOrderCreated={(orderId) => {
          setCart([]);
          setIsCheckoutOpen(false);
          setToast({
            tone: "success",
            message: `Pedido ${shortId(orderId)} registrado. A staff consegue acompanhar pelo portal.`,
          });
        }}
        setToast={setToast}
      />

      {toast ? <ToastBanner toast={toast} onClose={() => setToast(null)} /> : null}

      <StaffApplicationModal
        isOpen={isApplicationOpen}
        onClose={() => setIsApplicationOpen(false)}
        onSubmit={submitStaffApplication}
      />
    </div>
  );
}

function MagicBackground() {
  const particles = useMemo(
    () =>
      Array.from({ length: 34 }, (_, index) => {
        const colors = ["#e3aa40", "#9f62ff", "#74e7aa", "#ff7c8d", "#6bc7ff"];
        return {
          id: index,
          color: colors[index % colors.length],
          size: 2 + ((index * 7) % 6),
          left: (index * 23) % 100,
          duration: 13 + ((index * 5) % 18),
          delay: -((index * 11) % 24),
        };
      }),
    [],
  );

  return (
    <div className="magic-particles" aria-hidden="true">
      {particles.map((particle) => (
        <span
          className="magic-particle"
          key={particle.id}
          style={{
            background: particle.color,
            boxShadow: `0 0 ${particle.size * 3}px ${particle.color}`,
            height: particle.size,
            left: `${particle.left}%`,
            width: particle.size,
            animationDuration: `${particle.duration}s`,
            animationDelay: `${particle.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

function Header({
  cartCount,
  currentView,
  onCartOpen,
  onCopyIp,
  onDiscordOpen,
  onNavigate,
  onStoreSection,
}: {
  cartCount: number;
  currentView: View;
  onCartOpen: () => void;
  onCopyIp: () => void;
  onDiscordOpen: () => void;
  onNavigate: (view: View) => void;
  onStoreSection: (sectionId: string) => void;
}) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const navItems = [
    { label: "VIPs", section: "vips" },
    { label: "Cash", section: "cash" },
    { label: "Terrenos", section: "chunks" },
    { label: "Pets", section: "pets" },
    { label: "Staff", section: "staff" },
  ];

  return (
    <header className="site-header">
      <button className="brand-button" type="button" onClick={() => onStoreSection("top")}>
        <span className="brand-mark brand-mark-image">
          <img src={assetUrls.cube} alt="" onError={(event) => (event.currentTarget.hidden = true)} />
        </span>
        <span>
          Hyvox
          <small>Hytale server shop</small>
        </span>
      </button>

      <nav className={`site-nav ${isMobileOpen ? "is-open" : ""}`}>
        {navItems.map((item) => (
          <button
            key={item.section}
            type="button"
            onClick={() => {
              setIsMobileOpen(false);
              onStoreSection(item.section);
            }}
          >
            {item.label}
          </button>
        ))}
        <button
          className={currentView === "portal" ? "is-active" : ""}
          type="button"
          onClick={() => {
            setIsMobileOpen(false);
            onNavigate("portal");
          }}
        >
          Portal
        </button>
      </nav>

      <div className="header-actions">
        <button className="source-pill header-link" type="button" onClick={onDiscordOpen}>
          <MessageCircle size={14} />
          Discord
        </button>
        <button className="source-pill header-link" type="button" onClick={onCopyIp}>
          <Server size={14} />
          IP
        </button>
        <button className="icon-button" type="button" onClick={onCartOpen} aria-label="Abrir carrinho">
          <ShoppingBag size={20} />
          {cartCount ? <span className="cart-badge">{cartCount}</span> : null}
        </button>
        <button
          className="icon-button mobile-toggle"
          type="button"
          onClick={() => setIsMobileOpen((current) => !current)}
          aria-label="Abrir menu"
        >
          {isMobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
    </header>
  );
}

function Storefront({
  categories,
  dataSource,
  featuredProducts,
  filteredProducts,
  isLoading,
  searchTerm,
  selectedCategory,
  staffProfiles,
  onAddToCart,
  onApplyOpen,
  onCategoryChange,
  onCheckoutProduct,
  onCopyIp,
  onDiscordOpen,
  onSearchChange,
  onStaffSelect,
}: {
  categories: ProductCategory[];
  dataSource: DataSource;
  featuredProducts: Product[];
  filteredProducts: Product[];
  isLoading: boolean;
  searchTerm: string;
  selectedCategory: string;
  staffProfiles: StaffMember[];
  onAddToCart: (product: Product) => void;
  onApplyOpen: () => void;
  onCategoryChange: (slug: string) => void;
  onCheckoutProduct: (product: Product) => void;
  onCopyIp: () => void;
  onDiscordOpen: () => void;
  onSearchChange: (value: string) => void;
  onStaffSelect: (member: StaffMember) => void;
}) {
  const groupedProducts = useMemo(() => {
    return categories.map((category) => ({
      category,
      products: filteredProducts.filter((product) => categorySlugFor(product, categories) === category.slug),
    }));
  }, [categories, filteredProducts]);

  return (
    <main id="top">
      <section className="hero-section">
        <div className="hero-media" aria-hidden="true">
          <HeroAdventureScene />
        </div>
        <div className="hero-content">
          <span className="eyebrow">
            <Sparkles size={20} />
            Loja oficial Hyvox
          </span>
          <h2>Sua próxima aventura começa aqui</h2>
          <p>
            VIPs, cash, terrenos, pets e vantagens para uma comunidade de Hytale com clima de
            exploração, economia e staff presente.
          </p>
          <div className="hero-actions">
            <button className="primary-button" type="button" onClick={() => document.getElementById("vips")?.scrollIntoView({ behavior: "smooth" })}>
              Ver VIPs
              <ArrowRight size={18} />
            </button>
            <button className="secondary-button" type="button" onClick={onDiscordOpen}>
              <MessageCircle size={17} />
              Discord
            </button>
            <button className="secondary-button" type="button" onClick={onCopyIp}>
              <Copy size={17} />
              Copiar IP
            </button>
          </div>
        </div>
        <div className="hero-logo-showcase" aria-hidden="true">
          <img src={assetUrls.logoHero} alt="" onError={(event) => (event.currentTarget.hidden = true)} />
        </div>
        <div className="hero-status" aria-label="Status do servidor">
          <div>
            <span>Servidor</span>
            <strong>Em breve</strong>
          </div>
          <div>
            <span>Entrega</span>
            <strong>Manual segura</strong>
          </div>
          <div>
            <span>Banco</span>
            <strong>{dataSource === "supabase" ? "Online" : "Preparado"}</strong>
          </div>
        </div>
      </section>

      <section className="featured-band" aria-label="VIPs em destaque">
        {featuredProducts.map((product) => (
          <button key={product.id} className="featured-tile" type="button" onClick={() => onCheckoutProduct(product)}>
            <span>{product.badge ?? "Destaque"}</span>
            <strong>{product.name}</strong>
            <small>{formatCurrency(product.price_cents)}</small>
            <ChevronRight size={18} />
          </button>
        ))}
      </section>

      <section className="store-toolbar" id="loja">
        <div>
          <span className="eyebrow">
            <Filter size={15} />
            Catálogo
          </span>
          <h2>Escolha sua vantagem</h2>
        </div>
        <label className="search-box">
          <Search size={18} />
          <input
            value={searchTerm}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Buscar produto"
          />
        </label>
      </section>

      <section className="category-tabs" aria-label="Categorias da loja">
        <button
          className={selectedCategory === "todos" ? "is-active" : ""}
          type="button"
          onClick={() => onCategoryChange("todos")}
        >
          <Package size={17} />
          Todos
        </button>
        {categories.map((category) => (
          <button
            key={category.id}
            className={selectedCategory === category.slug ? "is-active" : ""}
            type="button"
            onClick={() => onCategoryChange(category.slug)}
          >
            <CategoryIcon name={category.icon} />
            {category.name}
          </button>
        ))}
      </section>

      {isLoading ? (
        <div className="loading-strip">
          <RefreshCw size={18} className="spin" />
          Carregando catálogo
        </div>
      ) : null}

      <div className="catalog-shell">
        {groupedProducts.map(({ category, products }) =>
          products.length ? (
            <section className="catalog-section" id={category.slug} key={category.id}>
              <div className="section-heading">
                <span style={{ color: category.accent ?? undefined }}>
                  <CategoryIcon name={category.icon} />
                  {category.name}
                </span>
                <h3>{category.description}</h3>
              </div>
              <div className="product-grid">
                {products.map((product) => (
                  <ProductCard
                    key={product.id}
                    categories={categories}
                    product={product}
                    onAddToCart={onAddToCart}
                    onCheckoutProduct={onCheckoutProduct}
                  />
                ))}
              </div>
            </section>
          ) : null,
        )}
      </div>

      <section className="world-band">
        <div>
          <span className="eyebrow">
            <Gamepad2 size={15} />
            Mundo Hyvox
          </span>
          <h2>Um servidor pensado para plantar, minerar, explorar e sobreviver.</h2>
        </div>
        <div className="world-grid">
          {[
            ["Plante", "Economia viva com farms, rotas e produção."],
            ["Mine", "Recursos raros, kits e objetivos de progressão."],
            ["Explore", "Dungeons, eventos e recompensas de temporada."],
            ["Sobreviva", "Claims, staff ativa e regras claras."],
          ].map(([title, text]) => (
            <article key={title}>
              <strong>{title}</strong>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <StaffPreviewSection
        members={staffProfiles}
        onApplyOpen={onApplyOpen}
        onStaffSelect={onStaffSelect}
      />
    </main>
  );
}

function StaffPreviewSection({
  members,
  onApplyOpen,
  onStaffSelect,
}: {
  members: StaffMember[];
  onApplyOpen: () => void;
  onStaffSelect: (member: StaffMember) => void;
}) {
  const visibleMembers = members.filter((member) => member.active && member.public_profile !== false);

  return (
    <section className="staff-band" id="staff">
      <div className="section-heading">
        <span>
          <UsersRound size={18} />
          Staff Hyvox
        </span>
        <h3>Equipe presente para cuidar da comunidade, entregas e eventos do servidor.</h3>
      </div>

      <div className="staff-grid">
        {visibleMembers.map((member) => {
          const normalized = normalizeStaffMember(member);
          return (
            <button
              className="staff-card"
              key={normalized.id}
              type="button"
              onClick={() => onStaffSelect(normalized)}
            >
              <img src={normalized.avatar_url ?? assetUrls.cube} alt={normalized.display_name} />
              <span>{normalized.server_role}</span>
              <strong>{normalized.display_name}</strong>
              <small>{normalized.short_bio}</small>
            </button>
          );
        })}

        <article className="staff-card staff-card-open">
          <div className="staff-open-icon">
            <UserPlus size={34} />
          </div>
          <span>Proxima vaga</span>
          <strong>Talvez seja sua</strong>
          <small>Quando uma vaga abrir, a staff pode avaliar quem se candidatar por aqui.</small>
          <button className="primary-button compact" type="button" onClick={onApplyOpen}>
            Candidatar
            <Send size={16} />
          </button>
        </article>
      </div>
    </section>
  );
}

function StaffProfilePage({
  member,
  onApplyOpen,
  onBack,
  onCopyIp,
  onDiscordOpen,
}: {
  member: StaffMember;
  onApplyOpen: () => void;
  onBack: () => void;
  onCopyIp: () => void;
  onDiscordOpen: () => void;
}) {
  const normalized = normalizeStaffMember(member);

  return (
    <main className="staff-profile-page">
      <section className="staff-profile-hero">
        <button className="secondary-button compact" type="button" onClick={onBack}>
          Voltar para loja
        </button>
        <div className="staff-profile-layout">
          <div className="staff-profile-portrait">
            <img src={normalized.avatar_url ?? assetUrls.cube} alt={normalized.display_name} />
          </div>
          <div className="staff-profile-copy">
            <span className="eyebrow">
              <BadgeCheck size={16} />
              {normalized.server_role}
            </span>
            <h1>{normalized.display_name}</h1>
            <p>{normalized.bio}</p>
            <div className="staff-contact-grid">
              <article>
                <span>Funcao</span>
                <strong>{normalized.server_role}</strong>
              </article>
              <article>
                <span>Discord</span>
                <strong>{normalized.discord_tag}</strong>
              </article>
              <article>
                <span>Acesso</span>
                <strong>{staffRoleLabels[normalized.role]}</strong>
              </article>
            </div>
            <div className="hero-actions">
              <button className="primary-button" type="button" onClick={onDiscordOpen}>
                Entrar no Discord
                <ExternalLink size={17} />
              </button>
              <button className="secondary-button" type="button" onClick={onCopyIp}>
                <Copy size={17} />
                Copiar IP
              </button>
              <button className="secondary-button" type="button" onClick={onApplyOpen}>
                <UserPlus size={17} />
                Quero entrar para staff
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function SiteFooter({
  onCopyIp,
  onDiscordOpen,
}: {
  onCopyIp: () => void;
  onDiscordOpen: () => void;
}) {
  return (
    <footer className="site-footer">
      <div>
        <span className="eyebrow">
          <Sparkles size={15} />
          Hyvox
        </span>
        <strong>Loja oficial do servidor Hyvox</strong>
        <small>Assinatura digital por Viana Interprice.</small>
      </div>
      <div className="footer-actions">
        <button className="secondary-button compact" type="button" onClick={onDiscordOpen}>
          <MessageCircle size={16} />
          Discord
        </button>
        <button className="secondary-button compact" type="button" onClick={onCopyIp}>
          <Copy size={16} />
          {serverIp}
        </button>
      </div>
    </footer>
  );
}

function StaffApplicationModal({
  isOpen,
  onClose,
  onSubmit,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (form: ApplicationFormState) => Promise<boolean>;
}) {
  const [form, setForm] = useState<ApplicationFormState>(() => emptyApplicationForm());
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    const submitted = await onSubmit(form);
    setIsSubmitting(false);
    if (submitted) {
      setForm(emptyApplicationForm());
      onClose();
    }
  }

  return (
    <div className="dialog-layer">
      <button className="dialog-backdrop" type="button" onClick={onClose} aria-label="Fechar formulario" />
      <form className="checkout-dialog application-dialog" onSubmit={handleSubmit}>
        <div className="panel-header">
          <div>
            <span className="eyebrow">
              <UserPlus size={15} />
              Candidatura
            </span>
            <h2>Entrar para a staff</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>
        <div className="checkout-grid">
          <label>
            Nome ou nick
            <input
              required
              value={form.playerName}
              onChange={(event) => setForm((current) => ({ ...current, playerName: event.target.value }))}
              placeholder="Seu nick"
            />
          </label>
          <label>
            Discord
            <input
              required
              value={form.discordTag}
              onChange={(event) => setForm((current) => ({ ...current, discordTag: event.target.value }))}
              placeholder="usuario#0000 ou @usuario"
            />
          </label>
          <label>
            E-mail
            <input
              type="email"
              value={form.email}
              onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
              placeholder="opcional"
            />
          </label>
          <label>
            Funcao desejada
            <input
              required
              value={form.desiredRole}
              onChange={(event) => setForm((current) => ({ ...current, desiredRole: event.target.value }))}
              placeholder="Ajudante, builder, suporte..."
            />
          </label>
          <label className="wide">
            Experiencia
            <textarea
              required
              value={form.experience}
              onChange={(event) => setForm((current) => ({ ...current, experience: event.target.value }))}
              placeholder="Conte por que voce quer ajudar a Hyvox."
            />
          </label>
        </div>
        <button className="primary-button full" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Enviando" : "Enviar candidatura"}
        </button>
      </form>
    </div>
  );
}

function HeroAdventureScene() {
  return (
    <div className="hero-adventure-scene">
      <span className="adventure-moon" />
      <span className="adventure-aurora adventure-aurora-left" />
      <span className="adventure-aurora adventure-aurora-right" />
      <span className="adventure-mountain adventure-mountain-back" />
      <span className="adventure-mountain adventure-mountain-mid" />
      <span className="adventure-mountain adventure-mountain-front" />
      <span className="adventure-forest" />
      <span className="adventure-ruin">
        <span />
        <span />
        <span />
      </span>
      <span className="adventure-path" />
      <span className="adventure-crystal adventure-crystal-one" />
      <span className="adventure-crystal adventure-crystal-two" />
      <span className="adventure-crystal adventure-crystal-three" />
      <span className="adventure-glow" />
    </div>
  );
}

function ProductCard({
  categories,
  product,
  onAddToCart,
  onCheckoutProduct,
}: {
  categories: ProductCategory[];
  product: Product;
  onAddToCart: (product: Product) => void;
  onCheckoutProduct: (product: Product) => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const perks = product.product_perks ?? [];
  const categorySlug = categorySlugFor(product, categories);
  const usesCustomArtwork = ["cash", "chunks", "extras"].includes(categorySlug);

  return (
    <article className={`product-card tier-${categorySlug}`}>
      <div className="product-image">
        {usesCustomArtwork ? (
          <ProductArtwork categorySlug={categorySlug} product={product} />
        ) : product.image_url && !imageFailed ? (
          <img src={product.image_url} alt={product.name} onError={() => setImageFailed(true)} />
        ) : (
          <div className="product-image-fallback">
            <Gem size={46} />
          </div>
        )}
        {product.badge ? <span className="product-badge">{product.badge}</span> : null}
      </div>
      <div className="product-body">
        <div className="product-kicker">{categoryNameFor(product, categories)}</div>
        <h4>{product.name}</h4>
        {product.subtitle ? <p className="product-subtitle">{product.subtitle}</p> : null}
        <p className="product-description">{product.description}</p>
        <ul className="perk-list">
          {perks.slice(0, 5).map((perk) => (
            <li key={perk.id}>
              <Check size={15} />
              <span>{perk.label}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="product-footer">
        <div className="price-stack">
          {product.compare_at_cents ? <s>{formatCurrency(product.compare_at_cents)}</s> : null}
          <strong>{formatCurrency(product.price_cents)}</strong>
        </div>
        <div className="product-actions">
          <button className="icon-button" type="button" onClick={() => onAddToCart(product)} aria-label={`Adicionar ${product.name}`}>
            <Plus size={20} />
          </button>
          <button className="primary-button compact" type="button" onClick={() => onCheckoutProduct(product)}>
            Comprar
          </button>
        </div>
      </div>
    </article>
  );
}

function ProductArtwork({
  categorySlug,
  product,
}: {
  categorySlug: string;
  product: Product;
}) {
  const firstNumber = product.name.match(/\d+/)?.[0] ?? "";

  if (categorySlug === "cash") {
    const cashAmount = Number(product.metadata.cash ?? firstNumber);
    const displayCash = cashAmount >= 700 ? "700+" : String(cashAmount || firstNumber);
    return (
      <div className={`product-art product-art-cash product-art-${product.slug}`}>
        <span className="art-glow art-glow-main" />
        <span className="art-glow art-glow-soft" />
        <div className="cash-orbit">
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="cash-chest" aria-hidden="true">
          <div className="cash-chest-lid" />
          <div className="cash-chest-body" />
          <Gem className="cash-gem" size={30} />
        </div>
        <div className="cash-coins" aria-hidden="true">
          <Coins size={26} />
          <Coins size={20} />
          <Coins size={18} />
        </div>
        <div className="art-title">
          <strong>{displayCash}</strong>
          <span>Cash</span>
        </div>
      </div>
    );
  }

  if (categorySlug === "chunks") {
    const chunkAmount = Number(product.metadata.chunks ?? firstNumber);
    const activeCells = chunkAmount >= 8 ? [0, 1, 2, 3, 4, 5, 6, 7] : [3, 4];
    return (
      <div className={`product-art product-art-chunks product-art-${product.slug}`}>
        <span className="art-glow art-glow-main" />
        <div className="claim-board" aria-hidden="true">
          {Array.from({ length: 9 }, (_, index) => (
            <span className={activeCells.includes(index) ? "is-active" : ""} key={index} />
          ))}
        </div>
        <div className="claim-tower" aria-hidden="true">
          <ShieldCheck size={42} />
        </div>
        <MapIcon className="claim-map-icon" size={42} />
        <div className="art-title">
          <strong>{chunkAmount || firstNumber}</strong>
          <span>Chunks protegidos</span>
        </div>
      </div>
    );
  }

  if (product.slug.includes("voar")) {
    return (
      <div className="product-art product-art-flight">
        <span className="art-glow art-glow-main" />
        <div className="flight-rune" aria-hidden="true">
          <WandSparkles size={40} />
        </div>
        <div className="flight-wings" aria-hidden="true">
          <span />
          <span />
        </div>
        <Zap className="flight-zap" size={34} />
        <div className="art-title">
          <strong>/voar</strong>
          <span>30 dias</span>
        </div>
      </div>
    );
  }

  return (
    <div className="product-art product-art-season">
      <span className="art-glow art-glow-main" />
      <div className="season-pass" aria-hidden="true">
        <Crown size={34} />
        <span>PASSE</span>
      </div>
      <div className="season-runes" aria-hidden="true">
        <Sparkles size={18} />
        <Gem size={22} />
        <Sparkles size={16} />
      </div>
      <div className="art-title">
        <strong>Temporada</strong>
        <span>Eventos Hyvox</span>
      </div>
    </div>
  );
}

function CartDrawer({
  cart,
  isOpen,
  total,
  onCheckout,
  onClose,
  onRemove,
  onUpdateQuantity,
}: {
  cart: CartItem[];
  isOpen: boolean;
  total: number;
  onCheckout: () => void;
  onClose: () => void;
  onRemove: (productId: string) => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
}) {
  return (
    <aside className={`cart-drawer ${isOpen ? "is-open" : ""}`} aria-hidden={!isOpen}>
      <button className="cart-backdrop" type="button" onClick={onClose} aria-label="Fechar carrinho" />
      <div className="cart-panel">
        <div className="panel-header">
          <div>
            <span className="eyebrow">
              <ShoppingBag size={15} />
              Carrinho
            </span>
            <h2>Sua compra</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Fechar">
            <X size={20} />
          </button>
        </div>

        {cart.length ? (
          <div className="cart-items">
            {cart.map((item) => (
              <article className="cart-item" key={item.product.id}>
                <div>
                  <strong>{item.product.name}</strong>
                  <span>{formatCurrency(item.product.price_cents)}</span>
                </div>
                <div className="quantity-control">
                  <button
                    type="button"
                    onClick={() => onUpdateQuantity(item.product.id, item.quantity - 1)}
                    aria-label="Diminuir quantidade"
                  >
                    <Minus size={15} />
                  </button>
                  <span>{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => onUpdateQuantity(item.product.id, item.quantity + 1)}
                    aria-label="Aumentar quantidade"
                  >
                    <Plus size={15} />
                  </button>
                  <button
                    className="danger-icon"
                    type="button"
                    onClick={() => onRemove(item.product.id)}
                    aria-label="Remover item"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <ShoppingBag size={36} />
            <strong>Carrinho vazio</strong>
            <p>Escolha um VIP, cash ou extra para iniciar o pedido.</p>
          </div>
        )}

        <div className="cart-summary">
          <span>Total</span>
          <strong>{formatCurrency(total)}</strong>
        </div>
        <button className="primary-button full" type="button" disabled={!cart.length} onClick={onCheckout}>
          Finalizar pedido
          <ArrowRight size={18} />
        </button>
      </div>
    </aside>
  );
}

function CheckoutDialog({
  cart,
  isOpen,
  total,
  onClose,
  onOrderCreated,
  setToast,
}: {
  cart: CartItem[];
  isOpen: boolean;
  total: number;
  onClose: () => void;
  onOrderCreated: (orderId: string) => void;
  setToast: (toast: Toast) => void;
}) {
  const [form, setForm] = useState({
    nick: "",
    email: "",
    discord: "",
    paymentMethod: "pix",
    notes: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!cart.length) return;

    setIsSubmitting(true);
    const orderId = crypto.randomUUID();
    const now = new Date().toISOString();
    const order: StaffOrder = {
      id: orderId,
      created_at: now,
      updated_at: now,
      customer_nick: form.nick.trim(),
      customer_email: form.email.trim(),
      discord_username: form.discord.trim() || null,
      payment_method: form.paymentMethod,
      status: "pending",
      total_cents: total,
      notes: form.notes.trim() || null,
      order_items: cart.map((item) => ({
        id: crypto.randomUUID(),
        order_id: orderId,
        product_id: item.product.id,
        product_name: item.product.name,
        quantity: item.quantity,
        unit_price_cents: item.product.price_cents,
        total_cents: item.product.price_cents * item.quantity,
        payload: item.product.metadata,
      })),
    };

    try {
      if (!supabase) {
        throw new Error("Supabase client não configurado.");
      }

      const orderResult = await supabase.from("orders").insert({
        id: order.id,
        customer_nick: order.customer_nick,
        customer_email: order.customer_email,
        discord_username: order.discord_username,
        payment_method: order.payment_method,
        status: order.status,
        total_cents: order.total_cents,
        notes: order.notes,
      });

      if (orderResult.error) throw orderResult.error;

      const itemsResult = await supabase.from("order_items").insert(
        (order.order_items ?? []).map((item) => ({
          id: item.id,
          order_id: item.order_id,
          product_id: item.product_id,
          product_name: item.product_name,
          quantity: item.quantity,
          unit_price_cents: item.unit_price_cents,
          total_cents: item.total_cents,
          payload: item.payload,
        })),
      );

      if (itemsResult.error) throw itemsResult.error;
    } catch (error) {
      console.info("Order stored locally until Supabase is available.", error);
      writeDemoOrder(order);
      setToast({
        tone: "warning",
        message: "O banco ainda não aceitou o pedido; salvei uma cópia local de demonstração.",
      });
    } finally {
      setIsSubmitting(false);
    }

    onOrderCreated(orderId);
  }

  return (
    <div className="dialog-layer" role="dialog" aria-modal="true">
      <button className="dialog-backdrop" type="button" onClick={onClose} aria-label="Fechar checkout" />
      <form className="checkout-dialog" onSubmit={submitOrder}>
        <div className="panel-header">
          <div>
            <span className="eyebrow">
              <ShieldCheck size={15} />
              Checkout
            </span>
            <h2>Dados do pedido</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Fechar">
            <X size={20} />
          </button>
        </div>

        <div className="checkout-grid">
          <label>
            Nick no Hyvox
            <input
              required
              value={form.nick}
              onChange={(event) => setForm((current) => ({ ...current, nick: event.target.value }))}
              placeholder="Seu nick exato"
            />
          </label>
          <label>
            E-mail
            <input
              required
              type="text"
              inputMode="email"
              value={form.email}
              onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
              placeholder="seu@email.com"
            />
          </label>
          <label>
            Discord
            <input
              value={form.discord}
              onChange={(event) => setForm((current) => ({ ...current, discord: event.target.value }))}
              placeholder="@usuario"
            />
          </label>
          <label>
            Pagamento
            <select
              value={form.paymentMethod}
              onChange={(event) =>
                setForm((current) => ({ ...current, paymentMethod: event.target.value }))
              }
            >
              <option value="pix">PIX</option>
              <option value="card">Cartão</option>
              <option value="ticket">Boleto</option>
              <option value="manual">Combinar com a staff</option>
            </select>
          </label>
          <label className="wide">
            Observações
            <textarea
              value={form.notes}
              onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
              placeholder="Servidor, horário ou detalhe importante"
            />
          </label>
        </div>

        <div className="checkout-items">
          {cart.map((item) => (
            <div key={item.product.id}>
              <span>
                {item.quantity}x {item.product.name}
              </span>
              <strong>{formatCurrency(item.quantity * item.product.price_cents)}</strong>
            </div>
          ))}
        </div>

        <div className="cart-summary">
          <span>Total</span>
          <strong>{formatCurrency(total)}</strong>
        </div>
        <button className="primary-button full" type="submit" disabled={isSubmitting || !cart.length}>
          {isSubmitting ? "Registrando" : "Registrar pedido"}
          <ArrowRight size={18} />
        </button>
      </form>
    </div>
  );
}

function StaffPortal({
  categories,
  products,
  staffApplications,
  staffProfiles,
  setToast,
  onCatalogChanged,
  onStaffApplicationsChanged,
  onStaffProfilesChanged,
}: {
  categories: ProductCategory[];
  products: Product[];
  staffApplications: StaffApplication[];
  staffProfiles: StaffMember[];
  setToast: (toast: Toast) => void;
  onCatalogChanged: (categories: ProductCategory[], products: Product[]) => void;
  onStaffApplicationsChanged: (applications: StaffApplication[]) => void;
  onStaffProfilesChanged: (members: StaffMember[]) => void;
}) {
  const [session, setSession] = useState<Session | null>(null);
  const [staff, setStaff] = useState<StaffMember | null>(() =>
    !supabase && localStorage.getItem(demoStaffSessionKey) === "true" ? demoStaffMember : null,
  );
  const [isDemoStaff, setIsDemoStaff] = useState(
    () => !supabase && localStorage.getItem(demoStaffSessionKey) === "true",
  );
  const [hasUnlockedPortal, setHasUnlockedPortal] = useState(
    () => !supabase && localStorage.getItem(demoStaffSessionKey) === "true",
  );
  const [orders, setOrders] = useState<StaffOrder[]>(() => readDemoOrders());
  const [portalCategories, setPortalCategories] = useState<ProductCategory[]>(categories);
  const [portalProducts, setPortalProducts] = useState<Product[]>(products);
  const [portalStaffProfiles, setPortalStaffProfiles] = useState<StaffMember[]>(staffProfiles);
  const [portalApplications, setPortalApplications] = useState<StaffApplication[]>(staffApplications);
  const [categoryForm, setCategoryForm] = useState<CategoryFormState>(() =>
    emptyCategoryForm(categories.length + 1),
  );
  const [productForm, setProductForm] = useState<ProductFormState>(() =>
    emptyProductForm(categories[0]?.id ?? "", products.length + 1),
  );
  const [staffForm, setStaffForm] = useState<StaffFormState>(() =>
    emptyStaffForm(staffProfiles.length + 1),
  );
  const [portalTab, setPortalTab] = useState<PortalTab>("orders");
  const [email, setEmail] = useState(staffDemoCredentials.email);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState("");
  const [formError, setFormError] = useState("");
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isLoadingPortal, setIsLoadingPortal] = useState(false);
  const [isSavingCategory, setIsSavingCategory] = useState(false);
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const [isSavingStaff, setIsSavingStaff] = useState(false);

  useEffect(() => {
    const nextCategories = categories.length ? categories : fallbackCategories;
    const nextProducts = hydrateProducts(products.length ? products : fallbackProducts, nextCategories);
    setPortalCategories(nextCategories);
    setPortalProducts(nextProducts);

    if (!categoryForm.id && !categoryForm.name) {
      setCategoryForm(emptyCategoryForm(nextCategories.length + 1));
    }
    if (!productForm.id && !productForm.name) {
      setProductForm(emptyProductForm(nextCategories[0]?.id ?? "", nextProducts.length + 1));
    }
  }, [categories, products]);

  useEffect(() => {
    const nextStaff = staffProfiles.length ? staffProfiles.map(normalizeStaffMember) : readDemoStaffProfiles();
    setPortalStaffProfiles(nextStaff);
    if (!staffForm.id && !staffForm.displayName) {
      setStaffForm(emptyStaffForm(nextStaff.length + 1));
    }
  }, [staffProfiles]);

  useEffect(() => {
    setPortalApplications(staffApplications);
  }, [staffApplications]);

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession && localStorage.getItem(demoStaffSessionKey) !== "true") {
        setHasUnlockedPortal(false);
        setStaff(null);
        setOrders(readDemoOrders());
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session && hasUnlockedPortal && !isDemoStaff && !staff) {
      loadPortal(session);
    }
  }, [session, hasUnlockedPortal, isDemoStaff, staff]);

  function replaceCatalog(nextCategories: ProductCategory[], nextProducts: Product[]) {
    const sortedCategories = [...nextCategories].sort((left, right) => left.sort_order - right.sort_order);
    const hydratedProducts = hydrateProducts(nextProducts, sortedCategories).sort(
      (left, right) => left.sort_order - right.sort_order,
    );
    setPortalCategories(sortedCategories);
    setPortalProducts(hydratedProducts);
    onCatalogChanged(sortedCategories, hydratedProducts);

    if (isDemoStaff || !supabase) {
      writeDemoCatalog(sortedCategories, hydratedProducts);
    }
  }

  function replaceStaffProfiles(nextMembers: StaffMember[]) {
    const sortedMembers = nextMembers
      .map(normalizeStaffMember)
      .sort((left, right) => (left.sort_order ?? 100) - (right.sort_order ?? 100));
    setPortalStaffProfiles(sortedMembers);
    onStaffProfilesChanged(sortedMembers);

    if (isDemoStaff || !supabase) {
      writeDemoStaffProfiles(sortedMembers);
    }
  }

  function replaceStaffApplications(nextApplications: StaffApplication[]) {
    const sortedApplications = [...nextApplications].sort(
      (left, right) => new Date(right.created_at).getTime() - new Date(left.created_at).getTime(),
    );
    setPortalApplications(sortedApplications);
    onStaffApplicationsChanged(sortedApplications);

    if (isDemoStaff || !supabase) {
      writeDemoStaffApplications(sortedApplications);
    }
  }

  async function loadPortal(nextSession = session) {
    if (!nextSession || !supabase) return;

    setIsLoadingPortal(true);
    setAuthError("");
    try {
      const memberResult = await supabase
        .from("staff_members")
        .select("*")
        .eq("user_id", nextSession.user.id)
        .eq("active", true)
        .maybeSingle();

      if (memberResult.error) throw memberResult.error;

      const nextStaff = memberResult.data as StaffMember | null;
      setStaff(nextStaff);

      if (!nextStaff) {
        setOrders(readDemoOrders());
        setAuthError("Usuario autenticado, mas ainda nao vinculado a staff.");
        return;
      }

      const [ordersResult, categoriesResult, productsResult, staffResult, applicationsResult] = await Promise.all([
        supabase
          .from("orders")
          .select("*, order_items(*)")
          .order("created_at", { ascending: false })
          .limit(80),
        supabase.from("product_categories").select("*").order("sort_order", { ascending: true }),
        supabase
          .from("products")
          .select("*, product_categories(*), product_perks(*)")
          .order("sort_order", { ascending: true }),
        supabase.from("staff_members").select("*").order("sort_order", { ascending: true }),
        supabase
          .from("staff_applications")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(120),
      ]);

      if (ordersResult.error) throw ordersResult.error;
      if (categoriesResult.error) throw categoriesResult.error;
      if (productsResult.error) throw productsResult.error;
      if (staffResult.error) throw staffResult.error;
      if (applicationsResult.error) throw applicationsResult.error;

      setOrders((ordersResult.data ?? []) as StaffOrder[]);
      replaceCatalog(
        (categoriesResult.data ?? []) as ProductCategory[],
        ((productsResult.data ?? []) as Product[]).map((product) => ({
          ...product,
          product_perks: [...(product.product_perks ?? [])].sort(
            (left, right) => left.sort_order - right.sort_order,
          ),
        })),
      );
      replaceStaffProfiles((staffResult.data ?? []) as StaffMember[]);
      replaceStaffApplications((applicationsResult.data ?? []) as StaffApplication[]);
    } catch (error) {
      console.info("Portal fallback mode.", error);
      const demoCatalog = readDemoCatalog();
      setOrders(readDemoOrders());
      replaceCatalog(demoCatalog.categories, demoCatalog.products);
      replaceStaffProfiles(readDemoStaffProfiles());
      replaceStaffApplications(readDemoStaffApplications());
      setAuthError("Nao consegui carregar as tabelas do portal. O schema pode nao estar aplicado.");
    } finally {
      setIsLoadingPortal(false);
    }
  }

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSigningIn(true);
    setAuthError("");

    const normalizedEmail = email.trim().toLowerCase();
    const canUseDemoAccess =
      normalizedEmail === staffDemoCredentials.email && password === staffDemoCredentials.password;

    if (supabase) {
      localStorage.removeItem(demoStaffSessionKey);
      setIsDemoStaff(false);

      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (!error) {
        setSession(data.session);
        setHasUnlockedPortal(true);
        if (data.session) {
          await loadPortal(data.session);
        }
        setIsSigningIn(false);
        setToast({ tone: "success", message: "Sofia entrou no portal com Supabase." });
        return;
      }

      if (!canUseDemoAccess) {
        setAuthError("Login nao encontrado no Supabase. Confira e-mail e senha.");
        setIsSigningIn(false);
        return;
      }
    }

    if (canUseDemoAccess) {
      localStorage.setItem(demoStaffSessionKey, "true");
      setIsDemoStaff(true);
      setHasUnlockedPortal(true);
      setStaff(demoStaffMember);
      setSession(null);
      setOrders(readDemoOrders());
      const demoCatalog = readDemoCatalog();
      replaceCatalog(demoCatalog.categories, demoCatalog.products);
      replaceStaffProfiles(readDemoStaffProfiles());
      replaceStaffApplications(readDemoStaffApplications());
      setPortalTab("catalog");
      setIsSigningIn(false);
      setToast({ tone: "success", message: "Sofia entrou no portal em modo demo." });
      return;
    }

    setAuthError("Supabase ainda nao esta pronto. Use o acesso demo da Sofia para testar.");
    setIsSigningIn(false);
  }

  async function signOut() {
    localStorage.removeItem(demoStaffSessionKey);
    setIsDemoStaff(false);
    setHasUnlockedPortal(false);
    if (supabase && session) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setStaff(null);
    setPassword("");
  }

  async function updateOrderStatus(orderId: string, status: OrderStatus) {
    if (!supabase || !staff || isDemoStaff) {
      const nextOrders = orders.map((order) =>
        order.id === orderId ? { ...order, status, updated_at: new Date().toISOString() } : order,
      );
      setOrders(nextOrders);
      writeDemoOrders(nextOrders);
      setToast({ tone: "success", message: `Pedido ${shortId(orderId)} atualizado no modo demo.` });
      return;
    }

    const { error } = await supabase
      .from("orders")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", orderId);

    if (error) {
      setToast({ tone: "danger", message: error.message });
      return;
    }

    setOrders((current) =>
      current.map((order) => (order.id === orderId ? { ...order, status } : order)),
    );
    setToast({ tone: "success", message: `Pedido ${shortId(orderId)} atualizado.` });
  }

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const slug = slugify(categoryForm.slug || categoryForm.name);

    if (!categoryForm.name.trim() || !slug) {
      setFormError("Informe nome e slug da categoria.");
      return;
    }

    setIsSavingCategory(true);
    const payload = {
      slug,
      name: categoryForm.name.trim(),
      description: categoryForm.description.trim() || null,
      icon: categoryForm.icon.trim() || "Package",
      accent: categoryForm.accent.trim() || null,
      sort_order: Number(categoryForm.sortOrder) || portalCategories.length + 1,
    };

    try {
      if (supabase && staff && !isDemoStaff) {
        const result = categoryForm.id
          ? await supabase.from("product_categories").update(payload).eq("id", categoryForm.id)
          : await supabase.from("product_categories").insert(payload);
        if (result.error) throw result.error;
        await loadPortal();
      } else {
        const nextCategory: ProductCategory = {
          id: categoryForm.id ?? crypto.randomUUID(),
          ...payload,
        };
        const nextCategories = categoryForm.id
          ? portalCategories.map((category) =>
              category.id === categoryForm.id ? nextCategory : category,
            )
          : [...portalCategories, nextCategory];
        replaceCatalog(nextCategories, portalProducts);
      }

      setCategoryForm(emptyCategoryForm(portalCategories.length + 2));
      setToast({ tone: "success", message: "Categoria salva." });
    } catch (error) {
      setToast({
        tone: "danger",
        message: error instanceof Error ? error.message : "Nao consegui salvar a categoria.",
      });
    } finally {
      setIsSavingCategory(false);
    }
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const slug = slugify(productForm.slug || productForm.name);
    const category = portalCategories.find((item) => item.id === productForm.categoryId);

    if (!category || !productForm.name.trim() || !slug) {
      setFormError("Informe categoria, nome e slug do produto.");
      return;
    }

    let metadata: Record<string, unknown> = {};
    try {
      metadata = productForm.metadata.trim() ? JSON.parse(productForm.metadata) : {};
    } catch {
      setFormError("O campo metadata precisa ser um JSON valido.");
      return;
    }

    const perks = productForm.perks
      .split("\n")
      .map((perk) => perk.trim())
      .filter(Boolean);

    setIsSavingProduct(true);
    const payload = {
      category_id: category.id,
      slug,
      name: productForm.name.trim(),
      subtitle: productForm.subtitle.trim() || null,
      description: productForm.description.trim() || null,
      price_cents: inputToCents(productForm.price),
      compare_at_cents: productForm.compareAt.trim() ? inputToCents(productForm.compareAt) : null,
      image_url: productForm.imageUrl.trim() || null,
      badge: productForm.badge.trim() || null,
      active: productForm.active,
      featured: productForm.featured,
      metadata,
      sort_order: Number(productForm.sortOrder) || portalProducts.length + 1,
    };

    try {
      if (supabase && staff && !isDemoStaff) {
        let productId = productForm.id;
        if (productId) {
          const updateResult = await supabase.from("products").update(payload).eq("id", productId);
          if (updateResult.error) throw updateResult.error;
        } else {
          const insertResult = await supabase.from("products").insert(payload).select("id").single();
          if (insertResult.error) throw insertResult.error;
          productId = insertResult.data.id as string;
        }

        const deletePerks = await supabase.from("product_perks").delete().eq("product_id", productId);
        if (deletePerks.error) throw deletePerks.error;

        if (perks.length) {
          const perkResult = await supabase.from("product_perks").insert(
            perks.map((label, index) => ({
              product_id: productId,
              label,
              icon: "Check",
              sort_order: index + 1,
            })),
          );
          if (perkResult.error) throw perkResult.error;
        }

        await loadPortal();
      } else {
        const productId = productForm.id ?? crypto.randomUUID();
        const nextProduct: Product = {
          id: productId,
          ...payload,
          created_at: new Date().toISOString(),
          product_categories: category,
          product_perks: perks.map((label, index) => ({
            id: `${productId}-perk-${index + 1}`,
            product_id: productId,
            label,
            icon: "Check",
            sort_order: index + 1,
          })),
        };
        const nextProducts = productForm.id
          ? portalProducts.map((product) => (product.id === productForm.id ? nextProduct : product))
          : [...portalProducts, nextProduct];
        replaceCatalog(portalCategories, nextProducts);
      }

      setProductForm(emptyProductForm(portalCategories[0]?.id ?? "", portalProducts.length + 2));
      setToast({ tone: "success", message: "Produto salvo." });
    } catch (error) {
      setToast({
        tone: "danger",
        message: error instanceof Error ? error.message : "Nao consegui salvar o produto.",
      });
    } finally {
      setIsSavingProduct(false);
    }
  }

  async function toggleProductActive(product: Product) {
    if (supabase && staff && !isDemoStaff) {
      const { error } = await supabase
        .from("products")
        .update({ active: !product.active })
        .eq("id", product.id);
      if (error) {
        setToast({ tone: "danger", message: error.message });
        return;
      }
      await loadPortal();
      return;
    }

    const nextProducts = portalProducts.map((item) =>
      item.id === product.id ? { ...item, active: !item.active } : item,
    );
    replaceCatalog(portalCategories, nextProducts);
    setToast({ tone: "success", message: product.active ? "Produto pausado." : "Produto ativado." });
  }

  async function saveStaffMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const displayName = staffForm.displayName.trim();
    const slug = slugify(staffForm.slug || displayName);
    if (!displayName || !slug || !staffForm.serverRole.trim()) {
      setFormError("Preencha nome, slug e funcao dentro do servidor.");
      return;
    }

    setIsSavingStaff(true);
    try {
      const payload = {
        display_name: displayName,
        slug,
        email: staffForm.email.trim() || null,
        avatar_url: staffForm.avatarUrl.trim() || assetUrls.cube,
        short_bio: staffForm.shortBio.trim() || null,
        bio: staffForm.bio.trim() || staffForm.shortBio.trim() || null,
        discord_tag: staffForm.discordTag.trim() || null,
        server_role: staffForm.serverRole.trim(),
        role: staffForm.role,
        active: staffForm.active,
        public_profile: staffForm.publicProfile,
        sort_order: Number(staffForm.sortOrder) || 100,
      };

      if (supabase && staff && !isDemoStaff) {
        const result = staffForm.id
          ? await supabase.from("staff_members").update(payload).eq("id", staffForm.id)
          : await supabase.from("staff_members").insert(payload);

        if (result.error) throw result.error;
        await loadPortal();
      } else {
        const nextMember: StaffMember = normalizeStaffMember({
          id: staffForm.id ?? crypto.randomUUID(),
          user_id: null,
          created_at: new Date().toISOString(),
          ...payload,
        });
        const nextMembers = staffForm.id
          ? portalStaffProfiles.map((member) => (member.id === staffForm.id ? nextMember : member))
          : [...portalStaffProfiles, nextMember];
        replaceStaffProfiles(nextMembers);
      }

      setStaffForm(emptyStaffForm(portalStaffProfiles.length + 2));
      setToast({ tone: "success", message: "Membro da staff salvo." });
    } catch (error) {
      setToast({
        tone: "danger",
        message: error instanceof Error ? error.message : "Nao consegui salvar o membro.",
      });
    } finally {
      setIsSavingStaff(false);
    }
  }

  async function deleteStaffMember(member: StaffMember) {
    if (member.id === staff?.id) {
      setToast({ tone: "warning", message: "A Sofia logada nao pode remover o proprio acesso." });
      return;
    }

    if (supabase && staff && !isDemoStaff) {
      const { error } = await supabase.from("staff_members").delete().eq("id", member.id);
      if (error) {
        setToast({ tone: "danger", message: error.message });
        return;
      }
      await loadPortal();
      return;
    }

    replaceStaffProfiles(portalStaffProfiles.filter((item) => item.id !== member.id));
    setToast({ tone: "success", message: "Membro removido." });
  }

  async function updateApplicationStatus(application: StaffApplication, status: StaffApplicationStatus) {
    if (supabase && staff && !isDemoStaff) {
      const { error } = await supabase.from("staff_applications").update({ status }).eq("id", application.id);
      if (error) {
        setToast({ tone: "danger", message: error.message });
        return;
      }
      await loadPortal();
      return;
    }

    replaceStaffApplications(
      portalApplications.map((item) =>
        item.id === application.id ? { ...item, status, updated_at: new Date().toISOString() } : item,
      ),
    );
    setToast({ tone: "success", message: "Candidatura atualizada." });
  }

  const metrics = useMemo(() => {
    const paidStatuses: OrderStatus[] = ["paid", "in_delivery", "delivered"];
    return {
      revenue: orders
        .filter((order) => paidStatuses.includes(order.status))
        .reduce((total, order) => total + order.total_cents, 0),
      pending: orders.filter((order) => order.status === "pending").length,
      activeProducts: portalProducts.filter((product) => product.active).length,
      categories: portalCategories.length,
    };
  }, [orders, portalCategories.length, portalProducts]);

  const isAuthenticated = Boolean(isDemoStaff || (hasUnlockedPortal && staff));

  if (!isAuthenticated) {
    return (
      <main className="portal-login-page">
        <div className="portal-login-backdrop" aria-hidden="true">
          <HeroAdventureScene />
        </div>
        <form className="staff-login-card" onSubmit={signIn}>
          <div className="staff-login-heading">
            <div>
              <span className="eyebrow">
                <LockKeyhole size={15} />
                Hyvox staff
              </span>
              <h1>Portal interno</h1>
              <p>Acesso para a Sofia controlar pedidos, entregas e catalogo da loja.</p>
            </div>
            <img src={assetUrls.logoHero} alt="Hyvox" onError={(event) => (event.currentTarget.hidden = true)} />
          </div>

          <div className="staff-login-body">
            <label>
              E-mail
              <input
                type="text"
                inputMode="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="sofia@hyvox.com"
              />
            </label>
            <label>
              Senha
              <div className="password-input">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Digite sua senha"
                />
                <button type="button" onClick={() => setShowPassword((current) => !current)}>
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  Ver
                </button>
              </div>
            </label>
            {authError ? <p className="form-error">{authError}</p> : null}
            <button className="primary-button full login-submit" type="submit" disabled={isSigningIn}>
              {isSigningIn ? "Entrando" : "Entrar no portal"}
            </button>
            <button
              className="secondary-button full login-return"
              type="button"
              onClick={() => {
                window.location.hash = "#loja";
              }}
            >
              Voltar para loja
            </button>
          </div>
        </form>
      </main>
    );
  }

  return (
    <main className="portal-page portal-dashboard">
      <section className="portal-header">
        <div>
          <span className="eyebrow">
            <LayoutDashboard size={15} />
            Operacao
          </span>
          <h1>Portal da staff</h1>
          <p>
            {staff ? `${staff.display_name} - ${staff.role}` : "Acesso aguardando vinculo de staff"}
            {isDemoStaff ? " - modo demo" : ""}
          </p>
        </div>
        <div className="portal-actions">
          <button className="secondary-button" type="button" onClick={() => loadPortal()}>
            <RefreshCw size={17} className={isLoadingPortal ? "spin" : ""} />
            Atualizar
          </button>
          <button className="icon-button" type="button" onClick={signOut} aria-label="Sair">
            <LogOut size={20} />
          </button>
        </div>
      </section>

      {authError ? (
        <div className="warning-strip">
          <AlertTriangle size={18} />
          {authError}
        </div>
      ) : null}
      {formError ? (
        <div className="warning-strip">
          <AlertTriangle size={18} />
          {formError}
        </div>
      ) : null}

      <section className="metric-grid">
        <article>
          <span>Faturamento confirmado</span>
          <strong>{formatCurrency(metrics.revenue)}</strong>
        </article>
        <article>
          <span>Pedidos pendentes</span>
          <strong>{metrics.pending}</strong>
        </article>
        <article>
          <span>Produtos ativos</span>
          <strong>{metrics.activeProducts}</strong>
        </article>
        <article>
          <span>Categorias</span>
          <strong>{metrics.categories}</strong>
        </article>
      </section>

      <nav className="portal-tabs" aria-label="Areas do portal">
        <button
          className={portalTab === "orders" ? "is-active" : ""}
          type="button"
          onClick={() => setPortalTab("orders")}
        >
          <ClipboardList size={18} />
          Pedidos
        </button>
        <button
          className={portalTab === "catalog" ? "is-active" : ""}
          type="button"
          onClick={() => setPortalTab("catalog")}
        >
          <Package size={18} />
          Catalogo
        </button>
        <button
          className={portalTab === "staff" ? "is-active" : ""}
          type="button"
          onClick={() => setPortalTab("staff")}
        >
          <UsersRound size={18} />
          Staff
        </button>
      </nav>

      {portalTab === "orders" ? (
        <section className="orders-panel">
          <div className="section-heading">
            <span>
              <ClipboardList size={18} />
              Pedidos recentes
            </span>
            <h3>Controle de pagamento e entrega</h3>
          </div>

          {orders.length ? (
            <div className="orders-table">
              {orders.map((order) => (
                <article className="order-row" key={order.id}>
                  <div className="order-main">
                    <strong>#{shortId(order.id)}</strong>
                    <span>{order.customer_nick}</span>
                    <small>{order.customer_email}</small>
                  </div>
                  <div>
                    <span className={`status-pill status-${order.status}`}>
                      {orderStatusLabels[order.status]}
                    </span>
                  </div>
                  <div className="order-products">
                    {(order.order_items ?? []).map((item) => (
                      <span key={item.id}>
                        {item.quantity}x {item.product_name}
                      </span>
                    ))}
                  </div>
                  <div className="order-meta">
                    <strong>{formatCurrency(order.total_cents)}</strong>
                    <small>{paymentLabels[order.payment_method] ?? order.payment_method}</small>
                  </div>
                  <select
                    value={order.status}
                    onChange={(event) => updateOrderStatus(order.id, event.target.value as OrderStatus)}
                  >
                    {Object.entries(orderStatusLabels).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <ClipboardList size={36} />
              <strong>Nenhum pedido ainda</strong>
              <p>Os pedidos registrados no checkout aparecem aqui.</p>
            </div>
          )}
        </section>
      ) : portalTab === "catalog" ? (
        <section className="catalog-manager">
          <div className="manager-grid">
            <form className="manager-panel category-editor" onSubmit={saveCategory}>
              <div className="section-heading">
                <span>
                  <Settings size={18} />
                  Categoria
                </span>
                <h3>{categoryForm.id ? "Editando categoria" : "Criar categoria"}</h3>
              </div>
              <div className="form-grid compact">
                <label>
                  Nome
                  <input
                    value={categoryForm.name}
                    onChange={(event) =>
                      setCategoryForm((current) => ({
                        ...current,
                        name: event.target.value,
                        slug: current.slug || slugify(event.target.value),
                      }))
                    }
                    placeholder="Boosts"
                  />
                </label>
                <label>
                  Slug
                  <input
                    value={categoryForm.slug}
                    onChange={(event) =>
                      setCategoryForm((current) => ({ ...current, slug: slugify(event.target.value) }))
                    }
                    placeholder="boosts"
                  />
                </label>
                <label>
                  Icone
                  <select
                    value={categoryForm.icon}
                    onChange={(event) =>
                      setCategoryForm((current) => ({ ...current, icon: event.target.value }))
                    }
                  >
                    {Object.keys(categoryIconMap).map((icon) => (
                      <option key={icon} value={icon}>
                        {icon}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Cor
                  <input
                    type="color"
                    value={categoryForm.accent}
                    onChange={(event) =>
                      setCategoryForm((current) => ({ ...current, accent: event.target.value }))
                    }
                  />
                </label>
                <label>
                  Ordem
                  <input
                    type="number"
                    min="1"
                    value={categoryForm.sortOrder}
                    onChange={(event) =>
                      setCategoryForm((current) => ({ ...current, sortOrder: event.target.value }))
                    }
                  />
                </label>
                <label className="wide">
                  Descricao
                  <textarea
                    value={categoryForm.description}
                    onChange={(event) =>
                      setCategoryForm((current) => ({ ...current, description: event.target.value }))
                    }
                    placeholder="Itens especiais para evoluir no servidor."
                  />
                </label>
              </div>
              <div className="manager-actions">
                <button className="primary-button compact" type="submit" disabled={isSavingCategory}>
                  {isSavingCategory ? "Salvando" : "Salvar categoria"}
                </button>
                <button
                  className="secondary-button compact"
                  type="button"
                  onClick={() => setCategoryForm(emptyCategoryForm(portalCategories.length + 1))}
                >
                  Limpar
                </button>
              </div>
            </form>

            <form className="manager-panel product-editor" onSubmit={saveProduct}>
              <div className="section-heading">
                <span>
                  <Package size={18} />
                  Produto
                </span>
                <h3>{productForm.id ? "Editando produto" : "Criar produto"}</h3>
              </div>
              <div className="form-grid">
                <label>
                  Categoria
                  <select
                    value={productForm.categoryId}
                    onChange={(event) =>
                      setProductForm((current) => ({ ...current, categoryId: event.target.value }))
                    }
                  >
                    {portalCategories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Nome
                  <input
                    value={productForm.name}
                    onChange={(event) =>
                      setProductForm((current) => ({
                        ...current,
                        name: event.target.value,
                        slug: current.slug || slugify(event.target.value),
                      }))
                    }
                    placeholder="VIP Esmeralda"
                  />
                </label>
                <label>
                  Slug
                  <input
                    value={productForm.slug}
                    onChange={(event) =>
                      setProductForm((current) => ({ ...current, slug: slugify(event.target.value) }))
                    }
                    placeholder="vip-esmeralda"
                  />
                </label>
                <label>
                  Subtitulo
                  <input
                    value={productForm.subtitle}
                    onChange={(event) =>
                      setProductForm((current) => ({ ...current, subtitle: event.target.value }))
                    }
                    placeholder="Pacote especial"
                  />
                </label>
                <label>
                  Preco
                  <input
                    value={productForm.price}
                    onChange={(event) =>
                      setProductForm((current) => ({ ...current, price: event.target.value }))
                    }
                    placeholder="29,90"
                  />
                </label>
                <label>
                  De
                  <input
                    value={productForm.compareAt}
                    onChange={(event) =>
                      setProductForm((current) => ({ ...current, compareAt: event.target.value }))
                    }
                    placeholder="39,90"
                  />
                </label>
                <label>
                  Badge
                  <input
                    value={productForm.badge}
                    onChange={(event) =>
                      setProductForm((current) => ({ ...current, badge: event.target.value }))
                    }
                    placeholder="Novo"
                  />
                </label>
                <label>
                  Ordem
                  <input
                    type="number"
                    min="1"
                    value={productForm.sortOrder}
                    onChange={(event) =>
                      setProductForm((current) => ({ ...current, sortOrder: event.target.value }))
                    }
                  />
                </label>
                <label className="wide">
                  Imagem
                  <input
                    value={productForm.imageUrl}
                    onChange={(event) =>
                      setProductForm((current) => ({ ...current, imageUrl: event.target.value }))
                    }
                    placeholder="https://.../imagem.png"
                  />
                </label>
                <label className="wide">
                  Descricao
                  <textarea
                    value={productForm.description}
                    onChange={(event) =>
                      setProductForm((current) => ({ ...current, description: event.target.value }))
                    }
                    placeholder="Explique o que o jogador recebe."
                  />
                </label>
                <label className="wide">
                  Beneficios
                  <textarea
                    value={productForm.perks}
                    onChange={(event) =>
                      setProductForm((current) => ({ ...current, perks: event.target.value }))
                    }
                    placeholder={"100 Cash\n5 chunks\nTag exclusiva"}
                  />
                </label>
                <label className="wide">
                  Metadata JSON
                  <textarea
                    value={productForm.metadata}
                    onChange={(event) =>
                      setProductForm((current) => ({ ...current, metadata: event.target.value }))
                    }
                    placeholder='{"cash":100}'
                  />
                </label>
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={productForm.active}
                    onChange={(event) =>
                      setProductForm((current) => ({ ...current, active: event.target.checked }))
                    }
                  />
                  Ativo na loja
                </label>
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={productForm.featured}
                    onChange={(event) =>
                      setProductForm((current) => ({ ...current, featured: event.target.checked }))
                    }
                  />
                  Destaque
                </label>
              </div>
              <div className="manager-actions">
                <button className="primary-button compact" type="submit" disabled={isSavingProduct}>
                  {isSavingProduct ? "Salvando" : "Salvar produto"}
                </button>
                <button
                  className="secondary-button compact"
                  type="button"
                  onClick={() =>
                    setProductForm(emptyProductForm(portalCategories[0]?.id ?? "", portalProducts.length + 1))
                  }
                >
                  Limpar
                </button>
              </div>
            </form>
          </div>

          <div className="catalog-admin-lists">
            <div className="manager-panel">
              <div className="section-heading">
                <span>
                  <Settings size={18} />
                  Categorias
                </span>
                <h3>{portalCategories.length} cadastradas</h3>
              </div>
              <div className="admin-list">
                {portalCategories.map((category) => (
                  <article key={category.id}>
                    <span style={{ background: category.accent ?? undefined }} />
                    <div>
                      <strong>{category.name}</strong>
                      <small>{category.slug}</small>
                    </div>
                    <button type="button" onClick={() => setCategoryForm(categoryToForm(category))}>
                      Editar
                    </button>
                  </article>
                ))}
              </div>
            </div>

            <div className="manager-panel">
              <div className="section-heading">
                <span>
                  <Package size={18} />
                  Produtos
                </span>
                <h3>{portalProducts.length} cadastrados</h3>
              </div>
              <div className="admin-product-list">
                {portalProducts.map((product) => (
                  <article key={product.id}>
                    <div>
                      <strong>{product.name}</strong>
                      <small>
                        {categoryNameFor(product, portalCategories)} - {formatCurrency(product.price_cents)}
                      </small>
                    </div>
                    <span className={`status-pill ${product.active ? "status-delivered" : "status-cancelled"}`}>
                      {product.active ? "Ativo" : "Pausado"}
                    </span>
                    <button type="button" onClick={() => setProductForm(productToForm(product))}>
                      Editar
                    </button>
                    <button type="button" onClick={() => toggleProductActive(product)}>
                      {product.active ? "Pausar" : "Ativar"}
                    </button>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="staff-manager">
          <div className="manager-grid">
            <form className="manager-panel staff-editor" onSubmit={saveStaffMember}>
              <div className="section-heading">
                <span>
                  <UsersRound size={18} />
                  Membro
                </span>
                <h3>{staffForm.id ? "Editando membro" : "Adicionar membro"}</h3>
              </div>
              <div className="form-grid">
                <label>
                  Nome
                  <input
                    value={staffForm.displayName}
                    onChange={(event) =>
                      setStaffForm((current) => ({
                        ...current,
                        displayName: event.target.value,
                        slug: current.slug || slugify(event.target.value),
                      }))
                    }
                    placeholder="Sofia"
                  />
                </label>
                <label>
                  Slug
                  <input
                    value={staffForm.slug}
                    onChange={(event) =>
                      setStaffForm((current) => ({ ...current, slug: slugify(event.target.value) }))
                    }
                    placeholder="sofia"
                  />
                </label>
                <label>
                  Funcao no servidor
                  <input
                    value={staffForm.serverRole}
                    onChange={(event) =>
                      setStaffForm((current) => ({ ...current, serverRole: event.target.value }))
                    }
                    placeholder="Dona do servidor"
                  />
                </label>
                <label>
                  Nivel interno
                  <select
                    value={staffForm.role}
                    onChange={(event) =>
                      setStaffForm((current) => ({
                        ...current,
                        role: event.target.value as StaffMember["role"],
                      }))
                    }
                  >
                    {Object.entries(staffRoleLabels).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Discord
                  <input
                    value={staffForm.discordTag}
                    onChange={(event) =>
                      setStaffForm((current) => ({ ...current, discordTag: event.target.value }))
                    }
                    placeholder="@usuario"
                  />
                </label>
                <label>
                  E-mail
                  <input
                    value={staffForm.email}
                    onChange={(event) =>
                      setStaffForm((current) => ({ ...current, email: event.target.value }))
                    }
                    placeholder="email@hyvox.com"
                  />
                </label>
                <label className="wide">
                  Foto / avatar
                  <input
                    value={staffForm.avatarUrl}
                    onChange={(event) =>
                      setStaffForm((current) => ({ ...current, avatarUrl: event.target.value }))
                    }
                    placeholder="https://.../avatar.png"
                  />
                </label>
                <label className="wide">
                  Resumo do card
                  <textarea
                    value={staffForm.shortBio}
                    onChange={(event) =>
                      setStaffForm((current) => ({ ...current, shortBio: event.target.value }))
                    }
                    placeholder="Resumo rapido para o ecommerce."
                  />
                </label>
                <label className="wide">
                  Descricao completa
                  <textarea
                    value={staffForm.bio}
                    onChange={(event) =>
                      setStaffForm((current) => ({ ...current, bio: event.target.value }))
                    }
                    placeholder="Texto completo para a pagina propria do membro."
                  />
                </label>
                <label>
                  Ordem
                  <input
                    type="number"
                    min="1"
                    value={staffForm.sortOrder}
                    onChange={(event) =>
                      setStaffForm((current) => ({ ...current, sortOrder: event.target.value }))
                    }
                  />
                </label>
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={staffForm.active}
                    onChange={(event) =>
                      setStaffForm((current) => ({ ...current, active: event.target.checked }))
                    }
                  />
                  Ativo
                </label>
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={staffForm.publicProfile}
                    onChange={(event) =>
                      setStaffForm((current) => ({ ...current, publicProfile: event.target.checked }))
                    }
                  />
                  Mostrar no site
                </label>
              </div>
              <div className="manager-actions">
                <button className="primary-button compact" type="submit" disabled={isSavingStaff}>
                  {isSavingStaff ? "Salvando" : "Salvar membro"}
                </button>
                <button
                  className="secondary-button compact"
                  type="button"
                  onClick={() => setStaffForm(emptyStaffForm(portalStaffProfiles.length + 1))}
                >
                  Limpar
                </button>
              </div>
            </form>

            <div className="manager-panel">
              <div className="section-heading">
                <span>
                  <UserPlus size={18} />
                  Candidaturas
                </span>
                <h3>{portalApplications.length} recebidas</h3>
              </div>
              <div className="application-list">
                {portalApplications.length ? (
                  portalApplications.map((application) => (
                    <article key={application.id}>
                      <div>
                        <strong>{application.player_name}</strong>
                        <small>
                          {application.desired_role} - {application.discord_tag}
                        </small>
                        <p>{application.experience}</p>
                      </div>
                      <select
                        value={application.status}
                        onChange={(event) =>
                          updateApplicationStatus(
                            application,
                            event.target.value as StaffApplicationStatus,
                          )
                        }
                      >
                        {Object.entries(applicationStatusLabels).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </article>
                  ))
                ) : (
                  <div className="empty-state compact-empty">
                    <UserPlus size={34} />
                    <strong>Nenhuma candidatura</strong>
                    <p>Quando alguem se candidatar, aparece aqui.</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="manager-panel">
            <div className="section-heading">
              <span>
                <UsersRound size={18} />
                Staff cadastrada
              </span>
              <h3>{portalStaffProfiles.length} membros</h3>
            </div>
            <div className="staff-admin-list">
              {portalStaffProfiles.map((member) => {
                const normalized = normalizeStaffMember(member);
                return (
                  <article key={normalized.id}>
                    <img src={normalized.avatar_url ?? assetUrls.cube} alt={normalized.display_name} />
                    <div>
                      <strong>{normalized.display_name}</strong>
                      <small>
                        {normalized.server_role} - {normalized.discord_tag}
                      </small>
                    </div>
                    <span className={`status-pill ${normalized.active ? "status-delivered" : "status-cancelled"}`}>
                      {normalized.active ? "Ativo" : "Inativo"}
                    </span>
                    <button type="button" onClick={() => setStaffForm(staffToForm(normalized))}>
                      Editar
                    </button>
                    <button type="button" onClick={() => deleteStaffMember(normalized)}>
                      Remover
                    </button>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}

function ToastBanner({ toast, onClose }: { toast: NonNullable<Toast>; onClose: () => void }) {
  return (
    <div className={`toast toast-${toast.tone}`}>
      <span>{toast.message}</span>
      <button className="icon-button" type="button" onClick={onClose} aria-label="Fechar aviso">
        <X size={17} />
      </button>
    </div>
  );
}

export default App;
