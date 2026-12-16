import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/useAuth.js';
import { apiRequest } from '../services/api.js';
import {
  getDashboardSummary,
  getMaterials,
  getRestockRecommendations,
  getUsers,
  postAssistantChat,
  updateUserApproval,
} from '../api/services';

export function useGmDashboardData({
  includePos = false,
  selectedDate,
  statusFilter = 'all',
  searchQuery = '',
  simulateEmptyRestock = false,
  simulateFallbackRestock = false,
} = {}) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const demo = user?.isDemo === true || user?.auth_mode === 'demo';
  const account = user?.id || user?.username;

  const summaryQuery = useQuery({
    queryKey: ['dashboard-summary', selectedDate],
    queryFn: () => getDashboardSummary({ date: selectedDate }),
  });

  const posSummaryQuery = useQuery({
    queryKey: ['pos-dashboard-summary', account, demo],
    queryFn: ({ signal }) => apiRequest('/dashboard/summary', { liveOnly: !demo, signal }),
    select: (response) => {
      if (demo) return response.summary;
      const { sales, cash, date } = response.data;
      return {
        date,
        sales_today: sales.total,
        sales_cash: sales.cash,
        sales_qr: sales.qr,
        transaction_count: sales.transaction_count,
        cash_balance: cash.available,
        cash_withdrawn_today: cash.withdrawn_today,
      };
    },
    enabled: includePos,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });

  const recentSalesQuery = useQuery({
    queryKey: ['pos-dashboard-recent', account, demo],
    queryFn: async ({ signal }) => {
      const response = await apiRequest('/sales?status=succeeded&limit=6', { liveOnly: !demo, signal });
      if (!Array.isArray(response?.data)) throw new Error('Data transaksi POS tidak valid.');
      return response;
    },
    enabled: includePos,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });

  const materialsQuery = useQuery({
    queryKey: ['materials', statusFilter, searchQuery],
    queryFn: () =>
      getMaterials({
        status: statusFilter,
        search: searchQuery,
      }),
  });

  // Seluruh bahan tanpa filter — dipakai untuk melengkapi detail item restok
  // (sisa stok vs batas minimum). Berbagi cache dengan materialsQuery saat filter "Semua".
  const allMaterialsQuery = useQuery({
    queryKey: ['materials', 'all', ''],
    queryFn: () => getMaterials({ status: 'all', search: '' }),
  });

  const restockQuery = useQuery({
    queryKey: [
      'restock-recommendations',
      undefined,
      simulateEmptyRestock,
      simulateFallbackRestock,
    ],
    queryFn: () =>
      getRestockRecommendations({
        simulateEmpty: simulateEmptyRestock,
        simulateFallback: simulateFallbackRestock,
      }),
  });

  const usersQuery = useQuery({
    queryKey: ['users'],
    queryFn: getUsers,
  });

  const approvalMutation = useMutation({
    mutationFn: ({ userId, status }) => updateUserApproval(userId, status),
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(['users'], (current = []) =>
        current.map((u) => (u.id === updatedUser.id ? updatedUser : u))
      );
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });

  const chatMutation = useMutation({
    mutationFn: ({ text }) => postAssistantChat({ text }),
  });

  return {
    summaryQuery,
    posSummaryQuery,
    recentSalesQuery,
    materialsQuery,
    allMaterialsQuery,
    restockQuery,
    usersQuery,
    approvalMutation,
    chatMutation,
  };
}
