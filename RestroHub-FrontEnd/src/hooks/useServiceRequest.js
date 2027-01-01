import { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';

// Call Waiter / Request Bill for the table in the URL. Shared by ServiceFAB and the tableside
// template; the logic is ServiceFAB's original, moved here unchanged.
const API_BASE_URL = 'http://localhost:8181/restroly';

export const useServiceRequest = () => {
  const { branchId } = useParams();
  const [searchParams] = useSearchParams();
  const tableNumber = parseInt(searchParams.get('table') || searchParams.get('tableId') || '0', 10);

  const [isLoading, setIsLoading] = useState(false);
  const [serviceEnabled, setServiceEnabled] = useState(false);
  const [restaurantId, setRestaurantId] = useState(null);

  // Check if service requests are enabled for this restaurant
  useEffect(() => {
    const checkServiceStatus = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/public/api/v1/restaurants/1`);
        if (res.ok) {
          const data = await res.json();
          if (data && data.content) {
            for (const restaurant of data.content) {
              setRestaurantId(restaurant.restId);
              setServiceEnabled(restaurant.serviceRequestEnabled === true);
              break;
            }
          } else if (data && data.restId) {
            setRestaurantId(data.restId);
            setServiceEnabled(data.serviceRequestEnabled === true);
          } else {
            setRestaurantId(1);
            setServiceEnabled(true);
          }
        } else {
          setRestaurantId(1);
          setServiceEnabled(true);
        }
      } catch (err) {
        console.warn('Could not check service request status:', err);
        setRestaurantId(1);
        setServiceEnabled(true);
      }
    };
    checkServiceStatus();
  }, [branchId]);

  // Resolves to { ok, message }; never throws. Ignored while a request is in flight.
  const sendRequest = async (requestType) => {
    if (isLoading) return null;

    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/public/api/v1/service-requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          restaurantId: restaurantId,
          branchId: parseInt(branchId, 10),
          tableNumber: tableNumber,
          requestType: requestType,
        }),
      });

      if (res.ok) {
        const label = requestType === 'CALL_WAITER' ? 'Waiter called' : 'Bill requested';
        return { ok: true, message: `${label}! Staff will be with you shortly.` };
      }
      const err = await res.json().catch(() => null);
      return { ok: false, message: err?.message || 'Unable to send request. Please try again.' };
    } catch {
      return { ok: false, message: 'Network error. Please try again.' };
    } finally {
      setIsLoading(false);
    }
  };

  return {
    tableNumber,
    available: tableNumber > 0 && serviceEnabled,
    isLoading,
    sendRequest,
  };
};
