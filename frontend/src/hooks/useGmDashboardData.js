import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
  selectedDate,
  statusFilter = 'all',
  searchQuery = '',
  simulateEmptyRestock = false,
  simulateFallbackRestock = false,
} = {}) {
  const queryClient = useQueryClient();

  const summaryQuery = useQuery({
    queryKey: ['dashboard-summary', selectedDate],
    queryFn: () => getDashboardSummary({ date: selectedDate }),
  });

  const posSummaryQuery = useQuery({
    queryKey: ['pos-dashboard-summary'],
    queryFn: () => apiRequest('/dashboard/summary'),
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
      selectedDate,
      simulateEmptyRestock,
      simulateFallbackRestock,
    ],
    queryFn: () =>
      getRestockRecommendations({
        date: selectedDate,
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
    materialsQuery,
    allMaterialsQuery,
    restockQuery,
    usersQuery,
    approvalMutation,
    chatMutation,
  };
}
