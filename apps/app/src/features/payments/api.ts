import {
  type BookingPaymentResponse,
  bookingPayment,
  myPayouts,
  payBooking,
  startOnboarding,
} from '@cuidacola/api-client';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, Platform } from 'react-native';

// Configures the client before any call goes out.
import '../profile/api';

export type BookingPayment = BookingPaymentResponse;

/** Pages of the payment provider are not ours: the whole window goes there, and comes back to us at the end. */
export function goTo(url: string) {
  if (Platform.OS === 'web') window.location.assign(url);
  else Linking.openURL(url);
}

/** `url` is where the owner pays; null when it was paid right away (the simulated gateway). */
export async function sendPayment(
  id: string,
): Promise<{ failure: string } | { url: string | null }> {
  try {
    const { data, response } = await payBooking({ path: { id } });
    if (!response) return { failure: 'offline' };
    if (response.ok && data) return { url: data.url };
    return { failure: response.status === 409 ? 'paymentClosed' : 'unknown' };
  } catch {
    return { failure: 'offline' };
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

/** Whether the sitter can be paid, read again each time the screen comes into view. */
export function usePayoutAccount() {
  const [state, setState] = useState<{
    simulated: boolean;
    status: 'not_started' | 'pending' | 'active';
  } | null>(null);
  useFocusEffect(
    useCallback(() => {
      myPayouts()
        .then(({ data }) => {
          if (data) setState(data);
        })
        .catch(() => {});
    }, []),
  );
  return state;
}

/** Sends the sitter to the provider's page to set up where they are paid. Returns a failure key, or nothing. */
export async function startPayoutSetup(): Promise<string | null> {
  try {
    const { data, response } = await startOnboarding();
    if (!response) return 'offline';
    if (!response.ok || !data?.url) return 'unknown';
    goTo(data.url);
    return null;
  } catch {
    return 'offline';
  }
}
