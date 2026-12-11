import { type BookingPaymentResponse, bookingPayment, payBooking } from '@cuidacola/api-client';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

// Configures the client before any call goes out.
import '../profile/api';

export type BookingPayment = BookingPaymentResponse;

export async function sendPayment(id: string) {
  try {
    const { response } = await payBooking({ path: { id } });
    if (!response) return 'offline';
    return response.ok ? null : response.status === 409 ? 'paymentClosed' : 'unknown';
  } catch {
    return 'offline';
  }
}

/** Where the money of a booking stands, read again each time the screen comes into view. */
export function useBookingPayment(id: string) {
  const [state, setState] = useState<BookingPayment | null>(null);
  const reload = useCallback(async () => {
    try {
      const { data } = await bookingPayment({ path: { id } });
      if (data) setState(data);
    } catch {
      // A failed reload keeps what is on screen.
    }
  }, [id]);
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );
  return { state, reload };
}
