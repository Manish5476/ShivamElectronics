import AppErrorBoundary from './components/AppErrorBoundary';
import { useState, lazy, Suspense } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { SiteSettingsProvider } from './contexts/SiteSettingsContext';
import ElectronicsLayout from './components/ElectronicsLayout';
import EnquiryModal from './components/EnquiryModal';
import ElectronicsHome from './pages/ElectronicsHome';
import Products from './pages/Products';
import ProductDetail from './pages/ProductDetail';
import Categories from './pages/Categories';
import CategoryDetail from './pages/CategoryDetail';
import Brands from './pages/Brands';
import Offers from './pages/Offers';
import About from './pages/About';
import Contact from './pages/Contact';
import Gallery from './pages/Gallery';
import { Privacy, Terms } from './pages/StaticPages';
import NotFound from './pages/NotFound';
import MyTokens from './pages/MyTokens';
import { CartProvider } from './contexts/CartContext';
import { LanguageProvider } from './contexts/LanguageContext';
import CartDrawer from './components/CartDrawer';

// Admin pages
const VariantsManager = lazy(() => import('./pages/admin/VariantsManager'));
const RolesManager = lazy(() => import('./pages/admin/RolesManager'));
const CustomersManager = lazy(() => import('./pages/admin/CustomersManager'));
const AdminLogin = lazy(() => import('./pages/admin/Login'));
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const AnalyticsManager = lazy(() => import('./pages/admin/AnalyticsManager'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard'));
const ProductsManager = lazy(() => import('./pages/admin/ProductsManager'));
const CategoriesManager = lazy(() => import('./pages/admin/CategoriesManager'));
const BrandsManager = lazy(() => import('./pages/admin/BrandsManager'));
const EnquiriesManager = lazy(() => import('./pages/admin/EnquiriesManager'));
const BookingsManager = lazy(() => import('./pages/admin/BookingsManager'));
const InventoryManager = lazy(() => import('./pages/admin/InventoryManager'));
const CompanyManager = lazy(() => import('./pages/admin/CompanyManager'));
const DocumentsManager = lazy(() => import('./pages/admin/DocumentsManager'));
const SetupGuide = lazy(() => import('./pages/admin/SetupGuide'));
const AppearanceStudio = lazy(() => import('./pages/admin/AppearanceStudio'));
const MediaLibrary = lazy(() => import('./pages/admin/MediaLibrary'));
const UsersManager = lazy(() => import('./pages/admin/UsersManager'));
const ActivityLog = lazy(() => import('./pages/admin/ActivityLog'));
const SiteSettingsManager = lazy(() => import('./pages/admin/SiteSettingsManager'));
const OrdersManager = lazy(() => import('./pages/admin/OrdersManager'));
const HomepageBuilder = lazy(() => import('./pages/admin/HomepageBuilder'));
const HeroSlidesManager = lazy(() => import('./pages/admin/HeroSlidesManager'));

export default function App() {
  const [isEnquiryModalOpen, setIsEnquiryModalOpen] = useState(false);
  const [enquiryPrefill, setEnquiryPrefill] = useState<{ id: string; name: string; sku?: string } | undefined>();

  const openEnquiryModal = (product?: { id: string; name: string; sku?: string }) => {
    setEnquiryPrefill(product);
    setIsEnquiryModalOpen(true);
  };

  return (
    <AppErrorBoundary>
    <AuthProvider>
      <ThemeProvider>
        <LanguageProvider>
          <SiteSettingsProvider>
            <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
              <CartProvider>
              <Suspense fallback={<div role="status" className="min-h-dvh grid place-items-center">Loading page…</div>}>
              <Routes>
                {/* Admin Routes */}
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<Dashboard />} />
                  <Route path="dashboard" element={<Dashboard />} />
                  <Route path="analytics" element={<AnalyticsManager />} />
                  <Route path="orders" element={<OrdersManager />} />
                  <Route path="products" element={<ProductsManager />} />
                  <Route path="variants" element={<VariantsManager />} />
                  <Route path="roles" element={<RolesManager />} />
                  <Route path="customers" element={<CustomersManager />} />
                  <Route path="inventory" element={<InventoryManager />} />
                  <Route path="categories" element={<CategoriesManager />} />
                  <Route path="brands" element={<BrandsManager />} />
                  <Route path="enquiries" element={<EnquiriesManager />} />
                  <Route path="bookings" element={<BookingsManager />} />
                  <Route path="documents" element={<DocumentsManager />} />
                  <Route path="company" element={<CompanyManager />} />
                  <Route path="setup" element={<SetupGuide />} />
                  <Route path="appearance" element={<AppearanceStudio />} />
                  <Route path="media" element={<MediaLibrary />} />
                  <Route path="users" element={<UsersManager />} />
                  <Route path="activity" element={<ActivityLog />} />
                  <Route path="settings" element={<SiteSettingsManager />} />
                  <Route path="homepage" element={<HomepageBuilder />} />
                  <Route path="slides" element={<HeroSlidesManager />} />
                </Route>

                {/* Public Routes */}
                <Route path="*" element={
                  <ElectronicsLayout>
                    <Routes>
                      <Route path="/" element={<ElectronicsHome />} />
                      <Route path="/products" element={<Products />} />
                      <Route path="/products/:slug" element={<ProductDetail />} />
                      <Route path="/categories" element={<Categories />} />
                      <Route path="/categories/:slug" element={<CategoryDetail />} />
                      <Route path="/category/:slug" element={<CategoryDetail />} />
                      <Route path="/brands" element={<Brands />} />
                      <Route path="/offers" element={<Offers />} />
                      <Route path="/gallery" element={<Gallery />} />
                      <Route path="/about" element={<About />} />
                      <Route path="/contact" element={<Contact />} />
                      <Route path="/showroom" element={<Contact />} />
                      <Route path="/my-tokens" element={<MyTokens />} />
                      <Route path="/privacy" element={<Privacy />} />
                      <Route path="/terms" element={<Terms />} />
                      <Route path="*" element={<NotFound />} />
                    </Routes>
                  </ElectronicsLayout>
                } />
              </Routes>
              </Suspense>
              <CartDrawer />
              <EnquiryModal
                isOpen={isEnquiryModalOpen}
                onClose={() => setIsEnquiryModalOpen(false)}
                prefillProduct={enquiryPrefill}
              />
            </CartProvider>
          </HashRouter>
        </SiteSettingsProvider>
        </LanguageProvider>
      </ThemeProvider>
    </AuthProvider>
    </AppErrorBoundary>
  );
}
