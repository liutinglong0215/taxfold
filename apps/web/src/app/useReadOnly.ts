import { useQuery } from '@tanstack/react-query';
import { license } from '../lib/api';

export function useReadOnly() {
  const { data } = useQuery({ queryKey: ['license'], queryFn: license.status, retry: false, staleTime: 60_000 });
  return !!data && !data.valid;
}
