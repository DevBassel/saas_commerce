import { Refine, Authenticated } from "@refinedev/core";
import { DevtoolsPanel, DevtoolsProvider } from "@refinedev/devtools";
import { RefineKbar, RefineKbarProvider } from "@refinedev/kbar";
import type { ReactNode } from "react";

import { BrowserRouter, Route, Routes, Outlet } from "react-router";
import routerProvider, {
  NavigateToResource,
  CatchAllNavigate,
  DocumentTitleHandler,
} from "@refinedev/react-router";

import { dataProvider } from "./providers/data";
import { authProvider } from "./providers/auth";
import { Login } from "./pages/login";
import { VerifyEmail } from "./pages/verify-email";
import { ForgotPassword } from "./pages/forgot-password";
import { ResetPassword } from "./pages/reset-password";
import { Dashboard } from "./pages/dashboard";
import {
  ProductsList,
  ProductsCreate,
  ProductsEdit,
  ProductsShow,
} from "./pages/products";
import {
  CategoriesList,
  CategoriesCreate,
  CategoriesEdit,
  CategoriesShow,
} from "./pages/categories";
import {
  CouponsList,
  CouponsCreate,
  CouponsEdit,
  CouponsShow,
} from "./pages/coupons";
import { OrdersList, OrdersShow } from "./pages/orders";
import { HeroSlidesPage } from "./pages/hero-slides";
import { StripePayments } from "./pages/settings/payments";
import { StoreSettings } from "./pages/settings/store";
import { SubscriptionSettings } from "./pages/settings/subscription";
import {
  UsersList,
  UsersAdminsList,
  UsersCustomersList,
  UsersCreate,
  UsersShow,
  UsersEdit,
} from "./pages/users";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { RouteErrorBoundary } from "./components/RouteErrorBoundary";
import { TenantParamSync } from "./components/TenantParamSync";
import { ErrorComponent } from "./components/refine-ui/layout/error-component";
import { Layout } from "./components/refine-ui/layout/layout";
import { UnsavedChangesDialog } from "./components/refine-ui/unsaved-changes-dialog";
import { useNotificationProvider } from "./components/refine-ui/notification/use-notification-provider";
import { Toaster } from "./components/refine-ui/notification/toaster";
import { ThemeProvider } from "./components/refine-ui/theme/theme-provider";

import "./App.css";
import { Resources } from "./lib/Resources";

// Refine Devtools are a development aid. `import.meta.env.DEV` is inlined as
// `false` for production builds, so this branch (and the `@refinedev/devtools`
// import, which is side-effect free) is tree-shaken out of the shipped bundle.
const Devtools = ({ children }: { children: ReactNode }) => {
  if (!import.meta.env.DEV) return <>{children}</>;
  return (
    <DevtoolsProvider>
      {children}
      <DevtoolsPanel />
    </DevtoolsProvider>
  );
};

function App() {
  return (
    <BrowserRouter>
      <TenantParamSync />
      <ErrorBoundary>
        <RefineKbarProvider>
          <ThemeProvider>
            <Devtools>
              <Refine
                dataProvider={dataProvider}
                notificationProvider={useNotificationProvider()}
                routerProvider={routerProvider}
                authProvider={authProvider}
                resources={Resources}
                options={{
                  syncWithLocation: true,
                  warnWhenUnsavedChanges: true,
                  projectId: "c3q32r-1ar9O2-uUBjky",
                  title: { text: "Store Owner" },
                }}
              >
                <RouteErrorBoundary>
                  <Routes>
                  <Route
                    element={
                      <Authenticated
                        key="authenticated-inner"
                        fallback={<CatchAllNavigate to="/login" />}
                      >
                        <Layout>
                          <Outlet />
                        </Layout>
                      </Authenticated>
                    }
                  >
                    <Route index element={<Dashboard />} />

                    <Route path="products">
                      <Route index element={<ProductsList />} />
                      <Route path="create" element={<ProductsCreate />} />
                      <Route path="edit/:id" element={<ProductsEdit />} />
                      <Route path="show/:id" element={<ProductsShow />} />
                    </Route>

                    <Route path="categories">
                      <Route index element={<CategoriesList />} />
                      <Route path="create" element={<CategoriesCreate />} />
                      <Route path="edit/:id" element={<CategoriesEdit />} />
                      <Route path="show/:id" element={<CategoriesShow />} />
                    </Route>

                    <Route path="coupons">
                      <Route index element={<CouponsList />} />
                      <Route path="create" element={<CouponsCreate />} />
                      <Route path="edit/:id" element={<CouponsEdit />} />
                      <Route path="show/:id" element={<CouponsShow />} />
                    </Route>

                    <Route path="orders">
                      <Route index element={<OrdersList />} />
                      <Route path="show/:id" element={<OrdersShow />} />
                    </Route>

                    <Route path="storefront/hero-slides" element={<HeroSlidesPage />} />

                    <Route path="users">
                      <Route index element={<UsersList />} />
                      <Route path="admins" element={<UsersAdminsList />} />
                      <Route
                        path="customers"
                        element={<UsersCustomersList />}
                      />
                      <Route path="create" element={<UsersCreate />} />
                      <Route path="edit/:id" element={<UsersEdit />} />
                      <Route path="show/:id" element={<UsersShow />} />
                    </Route>

                    <Route path="settings">
                      <Route path="payments" element={<StripePayments />} />
                      <Route path="store" element={<StoreSettings />} />
                      <Route
                        path="subscription"
                        element={<SubscriptionSettings />}
                      />
                    </Route>

                    <Route path="*" element={<ErrorComponent />} />
                  </Route>
                  <Route
                    element={
                      <Authenticated
                        key="authenticated-outer"
                        fallback={<Outlet />}
                      >
                        <NavigateToResource resource="dashboard" />
                      </Authenticated>
                    }
                  >
                    <Route path="/login" element={<Login />} />
                    <Route path="/verify-email" element={<VerifyEmail />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />
                    <Route path="/reset-password" element={<ResetPassword />} />
                  </Route>
                </Routes>
                </RouteErrorBoundary>

                <Toaster />
                <RefineKbar />
                <UnsavedChangesDialog />
                <DocumentTitleHandler />
              </Refine>
            </Devtools>
          </ThemeProvider>
        </RefineKbarProvider>
      </ErrorBoundary>
    </BrowserRouter>
  );
}

export default App;
