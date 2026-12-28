"use client";

import type React from "react";
import ReusableSidebar from "@/components/Sidebar/ReusableSidebar";
import { NavGroup } from "@/components/Sidebar/AppSidebar";
import { DropdownGroup } from "@/components/Sidebar/UserDropdown";
import {
  User,
  FileText,
  Users,
  ClipboardList,
  HelpCircle,
  Tags,
  LayoutGrid,
  LayoutDashboard,
  CreditCard,
  Wallet,
  Wallet2,
  Landmark,
  Percent,
  Flag,
  UserX,
  Megaphone,
  Radar,
  History,
  TrendingUp,
  UserSearch,
  MailCheck,
  School,
  Globe,
  Bell,
  MessagesSquare,
} from "lucide-react";
import authService from "@/service/auth.service";
import Image from "next/image";
import { toast } from "sonner";

const navGroups: NavGroup[] = [
  {
    label: "Dashboard",
    items: [
      {
        label: "Overview",
        href: "/dashboard",
        icon: LayoutDashboard,
      },
      {
        label: "Exams Management",
        href: "/exam",
        icon: FileText,
      },
      {
        label: "Exam Types",
        href: "/exam-types",
        icon: LayoutGrid,
      },
      {
        label: "Exam Tags",
        href: "/exam-tags",
        icon: Tags,
      },
      {
        label: "Student Directory",
        href: "/students",
        icon: Users,
      },
      {
        label: "Exam Submissions",
        href: "/submissions",
        icon: ClipboardList,
      },
      {
        label: "Student Doubts",
        href: "/doubts",
        icon: HelpCircle,
      },
      {
        label: "Subscription Cost",
        href: "/subscription-cost",
        icon: CreditCard,
      },
      {
        label: "Payment Settings",
        href: "/payment-settings",
        icon: Landmark,
      },
      {
        label: "Promo Codes",
        href: "/promo-codes",
        icon: Percent,
      },
      {
        label: "Classes",
        href: "/classes",
        icon: School,
      },
      {
        label: "Teacher Payouts",
        href: "/payouts",
        icon: Wallet,
      },
      {
        label: "Forum",
        href: "/forum",
        icon: MessagesSquare,
      },
      {
        label: "Forum Reports",
        href: "/forum-reports",
        icon: Flag,
      },
      {
        label: "Blocked Users",
        href: "/blocked-users",
        icon: UserX,
      },
      {
        label: "Notices",
        href: "/notices",
        icon: Megaphone,
      },
      {
        label: "Notifications",
        href: "/notifications",
        icon: Bell,
      },
      {
        label: "Notice Sources",
        href: "/notice-sources",
        icon: Radar,
      },
      {
        label: "Notice Fetch Logs",
        href: "/notice-fetch-logs",
        icon: History,
      },
    ],
  },
  {
    label: "Marketing",
    items: [
      {
        label: "Overview",
        href: "/marketing",
        icon: TrendingUp,
      },
      {
        label: "Web & social insights",
        href: "/marketing/insights",
        icon: Globe,
      },
      {
        label: "Students",
        href: "/marketing/students",
        icon: UserSearch,
      },
      {
        label: "Email automation",
        href: "/marketing/automation",
        icon: MailCheck,
      },
      {
        label: "Email templates",
        href: "/marketing/templates",
        icon: FileText,
      },
    ],
  },
];

const dropdownGroups: DropdownGroup[] = [
  {
    items: [
      {
        icon: User,
        label: "Profile",
        href: "#",
      },
    ],
  },
];

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ReusableSidebar
      navGroups={navGroups}
      title="ExamsNepal"
      subtitle="Admin Dashboard"
      currentHref="/dashboard"
      logo={<Image src="/logo.svg" alt="Logo" width={32} height={32} />}
      dropdownGroups={dropdownGroups}
      onLogout={async () => {
        try {
          await authService.logout();
          toast.success("Logged out successfully");
          window.location.href = "/";
        } catch (error) {
          toast.error("Logout failed: an unexpected error occurred");
          console.error("Logout failed:", error);
        }
      }}
    >
      {children}
    </ReusableSidebar>
  );
}
