import useSWR, { SWRConfiguration } from 'swr';

const fetcher = async (url: string) => {
  const res = await fetch(url, { credentials: 'include' });
  if (!res.ok) {
    const error: any = new Error('An error occurred while fetching the data.');
    error.info = await res.json();
    error.status = res.status;
    throw error;
  }
  return res.json();
};

const defaultConfig: SWRConfiguration = {
  refreshInterval: 30000, // Refresh every 30 seconds
  revalidateOnFocus: true,
  revalidateOnReconnect: true,
  dedupingInterval: 2000,
  shouldRetryOnError: true,
  errorRetryCount: 3,
};

export function useDeals(params?: {
  stage?: string;
  status?: string;
  priority?: string;
  search?: string;
}) {
  const queryParams = new URLSearchParams();
  if (params?.stage) queryParams.set('stage', params.stage);
  if (params?.status) queryParams.set('status', params.status);
  if (params?.priority) queryParams.set('priority', params.priority);
  if (params?.search) queryParams.set('search', params.search);

  const queryString = queryParams.toString();
  const url = `/api/deals${queryString ? `?${queryString}` : ''}`;

  const { data, error, isLoading, mutate } = useSWR(url, fetcher, {
    ...defaultConfig,
    refreshInterval: 15000, // More frequent for deals
  });

  return {
    deals: data || [],
    isLoading,
    isError: error,
    mutate,
  };
}

export function useContacts(params?: {
  search?: string;
  organizationId?: string;
}) {
  const queryParams = new URLSearchParams();
  if (params?.search) queryParams.set('search', params.search);
  if (params?.organizationId) queryParams.set('organizationId', params.organizationId);

  const queryString = queryParams.toString();
  const url = `/api/contacts${queryString ? `?${queryString}` : ''}`;

  const { data, error, isLoading, mutate } = useSWR(url, fetcher, defaultConfig);

  return {
    contacts: data || [],
    isLoading,
    isError: error,
    mutate,
  };
}

export function useOrganizations(params?: { search?: string }) {
  const queryParams = new URLSearchParams();
  if (params?.search) queryParams.set('search', params.search);

  const queryString = queryParams.toString();
  const url = `/api/organizations${queryString ? `?${queryString}` : ''}`;

  const { data, error, isLoading, mutate } = useSWR(url, fetcher, defaultConfig);

  return {
    organizations: data || [],
    isLoading,
    isError: error,
    mutate,
  };
}

export function useDashboardMetrics() {
  const { data, error, isLoading, mutate } = useSWR(
    '/api/dashboard/metrics',
    fetcher,
    {
      ...defaultConfig,
      refreshInterval: 60000, // Every minute for dashboard
    }
  );

  return {
    metrics: data,
    isLoading,
    isError: error,
    mutate,
  };
}

export function useDashboardCharts() {
  const { data, error, isLoading, mutate } = useSWR(
    '/api/dashboard/charts',
    fetcher,
    {
      ...defaultConfig,
      refreshInterval: 60000,
    }
  );

  return {
    chartData: data,
    isLoading,
    isError: error,
    mutate,
  };
}

export function useFollowups(view: string = 'all') {
  const { data, error, isLoading, mutate } = useSWR(
    `/api/dashboard/followups?view=${view}`,
    fetcher,
    {
      ...defaultConfig,
      refreshInterval: 30000,
    }
  );

  return {
    followups: data || [],
    isLoading,
    isError: error,
    mutate,
  };
}

export function useNotifications(workspaceId?: string | null) {
  const url = workspaceId ? `/api/notifications?workspaceId=${workspaceId}` : null;
  const { data, error, isLoading, mutate } = useSWR(
    url,
    fetcher,
    {
      ...defaultConfig,
      refreshInterval: 30000, // Every 30 seconds for notifications
    }
  );

  return {
    notifications: data?.notifications || [],
    unreadCount: data?.unreadCount || 0,
    isLoading,
    isError: error,
    mutate,
  };
}

export function useGoals(workspaceId?: string | null) {
  const url = workspaceId ? `/api/goals?workspaceId=${workspaceId}` : null;
  const { data, error, isLoading, mutate } = useSWR(
    url,
    fetcher,
    {
      ...defaultConfig,
      refreshInterval: 60000,
    }
  );

  return {
    goalData: data,
    isLoading,
    isError: error,
    mutate,
  };
}

export function useDeal(id: string | null) {
  const { data, error, isLoading, mutate } = useSWR(
    id ? `/api/deals/${id}` : null,
    fetcher,
    {
      ...defaultConfig,
      refreshInterval: 10000, // Frequent for single deal view
    }
  );

  return {
    deal: data,
    isLoading,
    isError: error,
    mutate,
  };
}
