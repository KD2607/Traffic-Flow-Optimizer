import { useState, useEffect } from "react";
import { useGetTrafficState, useUpdateTraffic, useSubmitManualTraffic, useResumeAutoTraffic } from "@workspace/api-client-react";
import type { TrafficState, ManualTrafficInput } from "@workspace/api-client-react";

export function useLiveTraffic() {
  const { data: initialData, isLoading: isInitialLoading, error: initialError } = useGetTrafficState();
  const [liveData, setLiveData] = useState<TrafficState | null>(null);
  const [sseError, setSseError] = useState<boolean>(false);

  const updateMutation = useUpdateTraffic();
  const manualMutation = useSubmitManualTraffic();
  const resumeMutation = useResumeAutoTraffic();

  useEffect(() => {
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
      setSseError(true);
    };

    return () => {
      eventSource.close();
    };
  }, []);

  const handleManualUpdate = async () => {
    try {
      const newData = await updateMutation.mutateAsync(undefined);
      setLiveData(newData);
    } catch (err) {
      console.error("Failed manual update:", err);
    }
  };

  const handleManualInput = async (input: ManualTrafficInput) => {
    try {
      const newData = await manualMutation.mutateAsync({ data: input });
      setLiveData(newData);
    } catch (err) {
      console.error("Failed manual input:", err);
    }
  };

  const handleResumeAuto = async () => {
    try {
      const newData = await resumeMutation.mutateAsync(undefined);
      setLiveData(newData);
    } catch (err) {
      console.error("Failed resume auto:", err);
    }
  };

  const currentData = liveData || initialData;

  return {
    data: currentData,
    isLoading: isInitialLoading && !currentData,
    isUpdating: updateMutation.isPending || manualMutation.isPending || resumeMutation.isPending,
    isSseConnected: !sseError,
    error: initialError,
    triggerUpdate: handleManualUpdate,
    submitManualInput: handleManualInput,
    resumeAuto: handleResumeAuto,
  };
}
