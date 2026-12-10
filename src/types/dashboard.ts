
export interface DashboardStatistics {
  totalInvitations: number;
  draftInvitations: number;
  publishedInvitations: number;
  archivedInvitations: number;
}

export interface CategoryStatistics {
  category: string;
  count: number;
}

export interface MonthlyStatistics {
  month: string;
  count: number;
}

export interface RecentInvitation {
  id: string;
  title: string;
  host_name: string;
  category: string;
  status: string;
  event_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface DashboardOverview {
  statistics: DashboardStatistics;
  categories: CategoryStatistics[];
  monthlyActivity: MonthlyStatistics[];
  recentInvitations: RecentInvitation[];
}
