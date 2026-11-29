import { ResourceProps } from "@refinedev/core";
import { HERO_SLIDES_RESOURCE } from "@/api/hero-slides.api";
import {
  LayoutDashboardIcon,
  PackageIcon,
  TagsIcon,
  UsersIcon,
  ShieldIcon,
  UserIcon,
  ClipboardListIcon,
  SettingsIcon,
  CreditCardIcon,
  StoreIcon,
  BadgePercentIcon,
  CrownIcon,
  ImagesIcon,
} from "lucide-react";

export const Resources: ResourceProps[] = [
  {
    name: "dashboard",
    list: "/",
    meta: {
      label: "Dashboard",
      icon: <LayoutDashboardIcon />,
    },
  },
  {
    name: "user-management",
    meta: {
      label: "Users",
      icon: <UsersIcon />,
    },
  },

  {
    name: "users",
    list: "/users",
    create: "/users/create",
    show: "/users/show/:id",
    edit: "/users/edit/:id",
    meta: {
      label: "All Users",
      icon: <UsersIcon />,
      parent: "user-management",
    },
  },
  {
    name: "admins",
    list: "/users/admins",
    meta: {
      label: "Admins",
      icon: <ShieldIcon />,
      parent: "user-management",
    },
  },
  {
    name: "customers",
    list: "/users/customers",
    meta: {
      label: "Customers",
      icon: <UserIcon />,
      parent: "user-management",
    },
  },
  {
    name: "Products",
    meta: {
      label: "Products",
      icon: <PackageIcon />,
    },
  },
  {
    name: "products",
    list: "/products",
    create: "/products/create",
    edit: "/products/edit/:id",
    show: "/products/show/:id",
    meta: {
      label: "All Products",
      icon: <PackageIcon />,
      parent: "Products",
    },
  },
  {
    name: "categories",
    list: "/categories",
    create: "/categories/create",
    edit: "/categories/edit/:id",
    show: "/categories/show/:id",
    meta: {
      label: "Categories",
      icon: <TagsIcon />,
      parent: "Products",
    },
  },
  {
    name: "orders",
    list: "/orders",
    show: "/orders/show/:id",
    meta: {
      label: "Orders",
      icon: <ClipboardListIcon />,
      parent: "Products",
    },
  },
  {
    name: "marketing",
    meta: {
      label: "Marketing",
      icon: <BadgePercentIcon />,
    },
  },
  {
    name: "coupons",
    list: "/coupons",
    create: "/coupons/create",
    edit: "/coupons/edit/:id",
    show: "/coupons/show/:id",
    meta: {
      label: "Coupons",
      icon: <BadgePercentIcon />,
      parent: "marketing",
    },
  },
  {
    name: HERO_SLIDES_RESOURCE,
    list: "/storefront/hero-slides",
    meta: {
      label: "Hero Slides",
      icon: <ImagesIcon />,
      parent: "marketing",
    },
  },
  {
    name: "settings",
    meta: {
      label: "Settings",
      icon: <SettingsIcon />,
    },
  },
  {
    name: "payments",
    list: "/settings/payments",
    meta: {
      label: "Payments",
      icon: <CreditCardIcon />,
      parent: "settings",
    },
  },
  {
    name: "store-settings",
    list: "/settings/store",
    meta: {
      label: "Store",
      icon: <StoreIcon />,
      parent: "settings",
    },
  },
  {
    name: "subscription-settings",
    list: "/settings/subscription",
    meta: {
      label: "Subscription",
      icon: <CrownIcon />,
      parent: "settings",
    },
  },
];
