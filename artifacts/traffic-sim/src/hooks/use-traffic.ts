import { useState, useEffect } from "react";
import { useGetTrafficState, useUpdateTraffic } from "@workspace/api-client-react";
import type { TrafficState } from "@workspace/api-client-react";

export function useLiveTraffic() {
  const { data: initialData, isLoading: isInitialLoading, error: initialError } = useGetTrafficState();
  const [liveData, setLiveData] = useState<TrafficState | null>(null);
  const [sseError, setSseError] = useState<boolean>(false);
  
  const updateMutation = useUpdateTraffic();

  useEffect(() => {
    // Connect to SSE stream
    const eventSource = new EventSource("/api/traffic/stream");

    eventSource.onmessage = (event) => {
      try {
        const parsedData = JSON.parse(event.data) as TrafficState;
        setLiveData(parsedData);
        setSseError(false);
      } catch (err) {
        console.error("Failed to parse SSE data:", err);
      }
    };

    eventSource.onerror = () => {
      console.error("SSE connection error");
      setSseError(true);
      // EventSource automatically tries to reconnect, but we mark error state
    };

    return () => {
      eventSource.close();
    };
  }, []);

  const handleManualUpdate = async () => {
    try {
      const newData = await updateMutation.mutateAsync(undefined);
      // Immediately reflect manual update
      setLiveData(newData);
    } catch (err) {
      console.error("Failed manual update:", err);
    }
  };

  // Live data takes precedence over initial query once available
  const currentData = liveData || initialData;

  return {
    data: currentData,
    isLoading: isInitialLoading && !currentData,
    isUpdating: updateMutation.isPending,
    isSseConnected: !sseError,
    error: initialError,
    triggerUpdate: handleManualUpdate
  };
}
