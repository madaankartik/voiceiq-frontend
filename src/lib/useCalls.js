import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { getCalls, deleteCall } from '../services/api';
import { isProcessing } from './callUtils';

export function useCalls() {
  const [calls, setCalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const timer = useRef(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await getCalls();
      setCalls(data.calls || []);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load your calls.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Poll only while something is processing.
  const anyBusy = calls.some((c) => isProcessing(c.status));
  useEffect(() => {
    clearInterval(timer.current);
    if (anyBusy) timer.current = setInterval(() => load(true), 5000);
    return () => clearInterval(timer.current);
  }, [anyBusy, load]);

  const remove = useCallback(async (call) => {
    setDeleting(true);
    try {
      await deleteCall(call.id);
      setCalls((prev) => prev.filter((c) => c.id !== call.id));
      toast.success('Call deleted');
      return true;
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not delete the call');
      return false;
    } finally {
      setDeleting(false);
    }
  }, []);

  return { calls, loading, error, reload: load, remove, deleting };
}
